import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";
import { generateLicenseKey } from "./utils/crypto";

interface ApproveOfflinePaymentParams {
  id: number;
  adminNotes?: string;
  approvedBy: string;
  applicationId?: number;
  customerEmail?: string;
  customerName?: string;
}

interface ApproveOfflinePaymentResponse {
  success: boolean;
  message: string;
  licenseId?: number;
  licenseKey?: string;
  subscriptionId?: number;
}

// Approves an offline payment request and processes the payment
export const approveOfflinePayment = api<ApproveOfflinePaymentParams, ApproveOfflinePaymentResponse>(
  { expose: true, method: "POST", path: "/offline-payments/:id/approve" },
  async (request) => {
    if (!request.id || !request.approvedBy) {
      throw APIError.invalidArgument("Payment request ID and approver are required");
    }

    // Get the payment request
    const paymentRequest = await licenseDB.queryRow<any>`
      SELECT opr.*, lp.duration_days, lp.name as plan_name
      FROM offline_payment_requests opr
      JOIN license_plans lp ON opr.plan_id = lp.id
      WHERE opr.id = ${request.id}
    `;

    if (!paymentRequest) {
      throw APIError.notFound("Payment request not found");
    }

    if (paymentRequest.status !== 'pending') {
      throw APIError.invalidArgument(`Payment request is already ${paymentRequest.status}`);
    }

    if (new Date(paymentRequest.expires_at) < new Date()) {
      throw APIError.invalidArgument("Payment request has expired");
    }

    let licenseId: number | null = null;
    let licenseKey: string | null = null;
    let subscriptionId: number | null = null;

    // Begin transaction
    await licenseDB.exec`BEGIN`;

    try {
      // Update payment request status
      await licenseDB.exec`
        UPDATE offline_payment_requests 
        SET 
          status = 'approved',
          admin_notes = ${request.adminNotes || null},
          approved_by = ${request.approvedBy},
          approved_at = NOW(),
          updated_at = NOW()
        WHERE id = ${request.id}
      `;

      // Process based on payment type
      if (paymentRequest.payment_type === 'one_time') {
        if (paymentRequest.license_id) {
          // Extending existing license
          licenseId = paymentRequest.license_id;
          
          const expiresAt = paymentRequest.duration_days 
            ? new Date(Date.now() + paymentRequest.duration_days * 24 * 60 * 60 * 1000)
            : null;

          await licenseDB.exec`
            UPDATE licenses 
            SET 
              expires_at = ${expiresAt},
              status = 'active',
              updated_at = NOW()
            WHERE id = ${licenseId}
          `;

          const license = await licenseDB.queryRow<{ license_key: string }>`
            SELECT license_key FROM licenses WHERE id = ${licenseId}
          `;
          licenseKey = license?.license_key || null;
        } else {
          // Creating new license
          if (!request.applicationId || !request.customerEmail) {
            throw APIError.invalidArgument("Application ID and customer email are required for new license creation");
          }

          licenseKey = generateLicenseKey();
          const expiresAt = paymentRequest.duration_days 
            ? new Date(Date.now() + paymentRequest.duration_days * 24 * 60 * 60 * 1000)
            : null;

          const newLicense = await licenseDB.queryRow<{ id: number }>`
            INSERT INTO licenses (
              license_key, application_id, plan_id, customer_email, customer_name, expires_at
            )
            VALUES (
              ${licenseKey}, ${request.applicationId}, ${paymentRequest.plan_id}, 
              ${request.customerEmail}, ${request.customerName || null}, ${expiresAt}
            )
            RETURNING id
          `;

          licenseId = newLicense?.id || null;

          // Update payment request with license ID
          await licenseDB.exec`
            UPDATE offline_payment_requests 
            SET license_id = ${licenseId}
            WHERE id = ${request.id}
          `;
        }
      } else if (paymentRequest.payment_type.startsWith('subscription_')) {
        // Handle subscription
        if (!paymentRequest.license_id) {
          throw APIError.invalidArgument("License ID is required for subscription payments");
        }

        licenseId = paymentRequest.license_id;
        const billingCycle = paymentRequest.payment_type === 'subscription_monthly' ? 'monthly' : 'yearly';
        
        const now = new Date();
        const periodEnd = new Date(now);
        
        if (billingCycle === 'monthly') {
          periodEnd.setMonth(periodEnd.getMonth() + 1);
        } else {
          periodEnd.setFullYear(periodEnd.getFullYear() + 1);
        }

        // Create or update subscription
        const existingSubscription = await licenseDB.queryRow<{ id: number }>`
          SELECT id FROM subscriptions WHERE license_id = ${licenseId} AND status = 'active'
        `;

        if (existingSubscription) {
          // Update existing subscription
          await licenseDB.exec`
            UPDATE subscriptions 
            SET 
              current_period_end = ${periodEnd},
              next_billing_date = ${periodEnd},
              updated_at = NOW()
            WHERE id = ${existingSubscription.id}
          `;
          subscriptionId = existingSubscription.id;
        } else {
          // Create new subscription
          const newSubscription = await licenseDB.queryRow<{ id: number }>`
            INSERT INTO subscriptions (
              license_id, plan_id, billing_cycle, current_period_start, 
              current_period_end, next_billing_date
            )
            VALUES (
              ${licenseId}, ${paymentRequest.plan_id}, ${billingCycle},
              ${now}, ${periodEnd}, ${periodEnd}
            )
            RETURNING id
          `;
          subscriptionId = newSubscription?.id || null;
        }

        // Update license expiration
        await licenseDB.exec`
          UPDATE licenses 
          SET 
            expires_at = ${periodEnd},
            status = 'active',
            updated_at = NOW()
          WHERE id = ${licenseId}
        `;

        const license = await licenseDB.queryRow<{ license_key: string }>`
          SELECT license_key FROM licenses WHERE id = ${licenseId}
        `;
        licenseKey = license?.license_key || null;
      } else if (paymentRequest.payment_type === 'renewal') {
        // Handle renewal
        if (!paymentRequest.license_id) {
          throw APIError.invalidArgument("License ID is required for renewal payments");
        }

        licenseId = paymentRequest.license_id;
        
        const expiresAt = paymentRequest.duration_days 
          ? new Date(Date.now() + paymentRequest.duration_days * 24 * 60 * 60 * 1000)
          : null;

        await licenseDB.exec`
          UPDATE licenses 
          SET 
            expires_at = ${expiresAt},
            status = 'active',
            updated_at = NOW()
          WHERE id = ${licenseId}
        `;

        const license = await licenseDB.queryRow<{ license_key: string }>`
          SELECT license_key FROM licenses WHERE id = ${licenseId}
        `;
        licenseKey = license?.license_key || null;
      }

      // Log the approval
      await licenseDB.exec`
        INSERT INTO payment_verification_logs (payment_request_id, action, performed_by, notes, metadata)
        VALUES (
          ${request.id}, 
          'approved', 
          ${request.approvedBy},
          ${request.adminNotes || 'Payment approved'},
          ${JSON.stringify({
            license_id: licenseId,
            license_key: licenseKey,
            subscription_id: subscriptionId,
            payment_type: paymentRequest.payment_type,
            amount: paymentRequest.amount
          })}
        )
      `;

      // Log in audit logs
      await licenseDB.exec`
        INSERT INTO audit_logs (entity_type, entity_id, action, new_values, performed_by, performed_at)
        VALUES (
          'offline_payment', 
          ${request.id}, 
          'approved', 
          ${JSON.stringify({
            approved_by: request.approvedBy,
            admin_notes: request.adminNotes,
            license_id: licenseId,
            subscription_id: subscriptionId
          })},
          ${request.approvedBy},
          NOW()
        )
      `;

      await licenseDB.exec`COMMIT`;

      return {
        success: true,
        message: `Payment approved successfully. ${paymentRequest.payment_type === 'one_time' ? 'License created/extended' : 'Subscription activated'}.`,
        licenseId: licenseId || undefined,
        licenseKey: licenseKey || undefined,
        subscriptionId: subscriptionId || undefined
      };

    } catch (error) {
      await licenseDB.exec`ROLLBACK`;
      console.error('Failed to approve payment:', error);
      throw APIError.internal("Failed to approve payment");
    }
  }
);
