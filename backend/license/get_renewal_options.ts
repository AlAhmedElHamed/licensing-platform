import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";

interface GetRenewalOptionsRequest {
  id: number;
}

interface RenewalOption {
  type: 'extend' | 'upgrade' | 'subscription';
  planId?: number;
  planName?: string;
  extensionDays?: number;
  billingCycle?: 'monthly' | 'yearly';
  price?: number;
  description: string;
  recommended?: boolean;
}

interface GetRenewalOptionsResponse {
  license: {
    id: number;
    licenseKey: string;
    customerEmail: string;
    customerName?: string;
    status: string;
    expiresAt?: Date;
    currentPlanName: string;
    daysUntilExpiration?: number;
  };
  options: RenewalOption[];
}

// Gets available renewal options for a license
export const getRenewalOptions = api<GetRenewalOptionsRequest, GetRenewalOptionsResponse>(
  { expose: true, method: "GET", path: "/licenses/:id/renewal-options" },
  async (request) => {
    if (!request.id) {
      throw APIError.invalidArgument("License ID is required");
    }

    // Get license with current plan info
    const license = await licenseDB.queryRow<any>`
      SELECT 
        l.*,
        lp.name as current_plan_name,
        lp.duration_days as current_duration_days,
        lp.price_monthly as current_price_monthly,
        lp.price_yearly as current_price_yearly
      FROM licenses l
      JOIN license_plans lp ON l.plan_id = lp.id
      WHERE l.id = ${request.id}
    `;

    if (!license) {
      throw APIError.notFound("License not found");
    }

    // Calculate days until expiration
    let daysUntilExpiration: number | undefined;
    if (license.expires_at) {
      const now = new Date();
      const expiresAt = new Date(license.expires_at);
      daysUntilExpiration = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    }

    // Get all available plans for upgrades
    const availablePlans = await licenseDB.queryAll<any>`
      SELECT * FROM license_plans 
      WHERE is_active = true 
      ORDER BY 
        CASE WHEN price_monthly IS NOT NULL THEN CAST(price_monthly AS DECIMAL) ELSE 0 END,
        CASE WHEN price_yearly IS NOT NULL THEN CAST(price_yearly AS DECIMAL) ELSE 0 END
    `;

    const options: RenewalOption[] = [];

    // Check if subscription already exists
    const hasActiveSubscription = await licenseDB.queryRow`
      SELECT id FROM subscriptions WHERE license_id = ${request.id} AND status = 'active'
    `;

    // Option 1: Simple extension (same plan)
    if (license.current_duration_days && !hasActiveSubscription) {
      options.push({
        type: 'extend',
        extensionDays: license.current_duration_days,
        description: `Extend current plan (${license.current_plan_name}) by ${license.current_duration_days} days`,
        price: license.current_price_monthly ? parseFloat(license.current_price_monthly) : undefined
      });

      // Additional extension options
      const extensionOptions = [30, 90, 180, 365];
      extensionOptions.forEach(days => {
        if (days !== license.current_duration_days) {
          const price = license.current_price_monthly 
            ? (parseFloat(license.current_price_monthly) * days / 30)
            : undefined;
          
          options.push({
            type: 'extend',
            extensionDays: days,
            description: `Extend current plan by ${days} days`,
            price: price ? Math.round(price * 100) / 100 : undefined
          });
        }
      });
    }

    // Option 2: Plan upgrades
    availablePlans.forEach(plan => {
      if (plan.id !== license.plan_id) {
        const isUpgrade = plan.price_monthly && license.current_price_monthly 
          ? parseFloat(plan.price_monthly) > parseFloat(license.current_price_monthly)
          : true;

        options.push({
          type: 'upgrade',
          planId: plan.id,
          planName: plan.name,
          description: `${isUpgrade ? 'Upgrade' : 'Switch'} to ${plan.name}${plan.duration_days ? ` (${plan.duration_days} days)` : ' (Lifetime)'}`,
          price: plan.price_monthly ? parseFloat(plan.price_monthly) : undefined,
          recommended: isUpgrade && plan.price_monthly && license.current_price_monthly 
            ? parseFloat(plan.price_monthly) <= parseFloat(license.current_price_monthly) * 1.5
            : false
        });
      }
    });

    // Option 3: Convert to subscription (if not already subscribed)
    if (!hasActiveSubscription) {
      const currentPlan = availablePlans.find(p => p.id === license.plan_id);
      if (currentPlan) {
        if (currentPlan.price_monthly) {
          options.push({
            type: 'subscription',
            planId: currentPlan.id,
            planName: currentPlan.name,
            billingCycle: 'monthly',
            description: `Convert to monthly subscription (${currentPlan.name})`,
            price: parseFloat(currentPlan.price_monthly),
            recommended: true
          });
        }

        if (currentPlan.price_yearly) {
          const monthlyEquivalent = parseFloat(currentPlan.price_yearly) / 12;
          options.push({
            type: 'subscription',
            planId: currentPlan.id,
            planName: currentPlan.name,
            billingCycle: 'yearly',
            description: `Convert to yearly subscription (${currentPlan.name}) - Save ${currentPlan.price_monthly ? Math.round(((parseFloat(currentPlan.price_monthly) * 12) - parseFloat(currentPlan.price_yearly)) * 100) / 100 : 0}%`,
            price: parseFloat(currentPlan.price_yearly)
          });
        }
      }

      // Subscription upgrades to other plans
      availablePlans.forEach(plan => {
        if (plan.id !== license.plan_id && (plan.price_monthly || plan.price_yearly)) {
          if (plan.price_monthly) {
            options.push({
              type: 'subscription',
              planId: plan.id,
              planName: plan.name,
              billingCycle: 'monthly',
              description: `Upgrade to monthly subscription (${plan.name})`,
              price: parseFloat(plan.price_monthly)
            });
          }

          if (plan.price_yearly) {
            options.push({
              type: 'subscription',
              planId: plan.id,
              planName: plan.name,
              billingCycle: 'yearly',
              description: `Upgrade to yearly subscription (${plan.name})`,
              price: parseFloat(plan.price_yearly)
            });
          }
        }
      });
    }

    return {
      license: {
        id: license.id,
        licenseKey: license.license_key,
        customerEmail: license.customer_email,
        customerName: license.customer_name,
        status: license.status,
        expiresAt: license.expires_at,
        currentPlanName: license.current_plan_name,
        daysUntilExpiration
      },
      options: options.slice(0, 10) // Limit to 10 options to avoid overwhelming UI
    };
  }
);
