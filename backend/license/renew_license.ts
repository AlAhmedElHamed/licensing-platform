import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";
import { License } from "./types";

interface RenewLicenseRequest {
  id: number;
  extensionDays?: number;
  newPlanId?: number;
  convertToSubscription?: boolean;
  billingCycle?: 'monthly' | 'yearly';
}

interface RenewLicenseResponse {
  success: boolean;
  message: string;
  license: License;
  subscriptionId?: number;
}

// Renews a license by extending duration, upgrading plan, or converting to subscription
export const renewLicense = api<RenewLicenseRequest, RenewLicenseResponse>(
  { expose: true, method: "POST", path: "/licenses/:id/renew" },
  async (request) => {
    if (!request.id) {
      throw APIError.invalidArgument("License ID is required");
    }

    // Get current license
    const license = await licenseDB.queryRow<any>`
      SELECT l.*, lp.duration_days, lp.name as plan_name
      FROM licenses l
      JOIN license_plans lp ON l.plan_id = lp.id
      WHERE l.id = ${request.id}
    `;

    if (!license) {
      throw APIError.notFound("License not found");
    }

    if (license.status === 'banned') {
      throw APIError.invalidArgument("Cannot renew a banned license");
    }

    let newExpiresAt: Date | null = null;
    let newPlanId = license.plan_id;
    let subscriptionId: number | null = null;

    // Handle plan upgrade
    if (request.newPlanId && request.newPlanId !== license.plan_id) {
      const newPlan = await licenseDB.queryRow<{ duration_days: number | null }>`
        SELECT duration_days FROM license_plans 
        WHERE id = ${request.newPlanId} AND is_active = true
      `;

      if (!newPlan) {
        throw APIError.notFound("New plan not found or inactive");
      }

      newPlanId = request.newPlanId;
      
      // Calculate new expiration based on new plan
      if (newPlan.duration_days) {
        const baseDate = license.expires_at && new Date(license.expires_at) > new Date() 
          ? new Date(license.expires_at) 
          : new Date();
        newExpiresAt = new Date(baseDate.getTime() + newPlan.duration_days * 24 * 60 * 60 * 1000);
      } else {
        newExpiresAt = null; // Lifetime license
      }
    } else if (request.extensionDays) {
      // Handle simple extension
      const baseDate = license.expires_at && new Date(license.expires_at) > new Date() 
        ? new Date(license.expires_at) 
        : new Date();
      newExpiresAt = new Date(baseDate.getTime() + request.extensionDays * 24 * 60 * 60 * 1000);
    } else if (!request.convertToSubscription) {
      // If no extension or plan change, and not converting to subscription, extend by original duration
      if (license.duration_days) {
        const baseDate = license.expires_at && new Date(license.expires_at) > new Date() 
          ? new Date(license.expires_at) 
          : new Date();
        newExpiresAt = new Date(baseDate.getTime() + license.duration_days * 24 * 60 * 60 * 1000);
      }
    }

    // Handle subscription conversion
    if (request.convertToSubscription) {
      if (!request.billingCycle) {
        throw APIError.invalidArgument("Billing cycle is required for subscription conversion");
      }

      // Check if subscription already exists
      const existingSubscription = await licenseDB.queryRow`
        SELECT id FROM subscriptions WHERE license_id = ${request.id} AND status = 'active'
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

      // Create subscription
      const subscription = await licenseDB.queryRow<{ id: number }>`
        INSERT INTO subscriptions (
          license_id, plan_id, billing_cycle, current_period_start, 
          current_period_end, next_billing_date
        )
        VALUES (
          ${request.id}, ${newPlanId}, ${request.billingCycle},
          ${now}, ${periodEnd}, ${periodEnd}
        )
        RETURNING id
      `;

      subscriptionId = subscription?.id || null;
      newExpiresAt = periodEnd;
    }

    // Update license
    await licenseDB.exec`
      UPDATE licenses 
      SET 
        plan_id = ${newPlanId},
        expires_at = ${newExpiresAt},
        status = CASE 
          WHEN status = 'expired' THEN 'active'
          ELSE status
        END,
        updated_at = NOW()
      WHERE id = ${request.id}
    `;

    // Log the renewal
    await licenseDB.exec`
      INSERT INTO audit_logs (entity_type, entity_id, action, old_values, new_values, performed_at)
      VALUES (
        'license', 
        ${request.id}, 
        'renewal', 
        ${JSON.stringify({
          plan_id: license.plan_id,
          expires_at: license.expires_at,
          status: license.status
        })},
        ${JSON.stringify({
          plan_id: newPlanId,
          expires_at: newExpiresAt,
          extension_days: request.extensionDays,
          converted_to_subscription: request.convertToSubscription,
          billing_cycle: request.billingCycle
        })},
        NOW()
      )
    `;

    // Get updated license
    const updatedLicense = await licenseDB.queryRow<any>`
      SELECT * FROM licenses WHERE id = ${request.id}
    `;

    let message = 'License renewed successfully';
    if (request.convertToSubscription) {
      message = `License converted to ${request.billingCycle} subscription`;
    } else if (request.newPlanId && request.newPlanId !== license.plan_id) {
      message = 'License upgraded and renewed successfully';
    } else if (request.extensionDays) {
      message = `License extended by ${request.extensionDays} days`;
    }

    return {
      success: true,
      message,
      license: {
        id: updatedLicense.id,
        licenseKey: updatedLicense.license_key,
        applicationId: updatedLicense.application_id,
        planId: updatedLicense.plan_id,
        customerEmail: updatedLicense.customer_email,
        customerName: updatedLicense.customer_name,
        status: updatedLicense.status,
        issuedAt: updatedLicense.issued_at,
        expiresAt: updatedLicense.expires_at,
        lastValidatedAt: updatedLicense.last_validated_at,
        validationCount: updatedLicense.validation_count,
        metadata: updatedLicense.metadata,
        createdAt: updatedLicense.created_at,
        updatedAt: updatedLicense.updated_at
      },
      subscriptionId
    };
  }
);
