import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";
import { Subscription } from "./types";

interface CreateSubscriptionRequest {
  licenseId: number;
  planId: number;
  billingCycle: 'monthly' | 'yearly';
  paymentMethodId?: string;
}

// Creates a new subscription for a license
export const createSubscription = api<CreateSubscriptionRequest, Subscription>(
  { expose: true, method: "POST", path: "/subscriptions" },
  async (request) => {
    if (!request.licenseId || !request.planId || !request.billingCycle) {
      throw APIError.invalidArgument("License ID, plan ID, and billing cycle are required");
    }

    // Verify license exists
    const license = await licenseDB.queryRow`
      SELECT id FROM licenses WHERE id = ${request.licenseId}
    `;
    if (!license) {
      throw APIError.notFound("License not found");
    }

    // Verify plan exists
    const plan = await licenseDB.queryRow`
      SELECT id FROM license_plans WHERE id = ${request.planId} AND is_active = true
    `;
    if (!plan) {
      throw APIError.notFound("Plan not found or inactive");
    }

    // Check if subscription already exists
    const existingSubscription = await licenseDB.queryRow`
      SELECT id FROM subscriptions WHERE license_id = ${request.licenseId} AND status = 'active'
    `;
    if (existingSubscription) {
      throw APIError.alreadyExists("Active subscription already exists for this license");
    }

    const now = new Date();
    const periodEnd = new Date(now);
    
    if (request.billingCycle === 'monthly') {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    } else {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    }

    const result = await licenseDB.queryRow<any>`
      INSERT INTO subscriptions (
        license_id, plan_id, billing_cycle, current_period_start, 
        current_period_end, next_billing_date, payment_method_id
      )
      VALUES (
        ${request.licenseId}, ${request.planId}, ${request.billingCycle},
        ${now}, ${periodEnd}, ${periodEnd}, ${request.paymentMethodId || null}
      )
      RETURNING *
    `;

    if (!result) {
      throw APIError.internal("Failed to create subscription");
    }

    // Update license expiration to match subscription
    await licenseDB.exec`
      UPDATE licenses 
      SET expires_at = ${periodEnd}, updated_at = NOW()
      WHERE id = ${request.licenseId}
    `;

    return {
      id: result.id,
      licenseId: result.license_id,
      planId: result.plan_id,
      status: result.status,
      billingCycle: result.billing_cycle,
      currentPeriodStart: result.current_period_start,
      currentPeriodEnd: result.current_period_end,
      nextBillingDate: result.next_billing_date,
      paymentMethodId: result.payment_method_id,
      createdAt: result.created_at,
      updatedAt: result.updated_at
    };
  }
);
