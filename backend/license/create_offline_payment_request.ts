import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";
import { OfflinePaymentRequest } from "./types";

interface CreateOfflinePaymentRequestParams {
  licenseId?: number;
  planId: number;
  paymentType: 'one_time' | 'subscription_monthly' | 'subscription_yearly' | 'renewal';
  amount: number;
  currency?: string;
  customerPhone: string;
  paymentText: string;
  paymentScreenshotUrl?: string;
  customerNote?: string;
  customerEmail: string;
  customerName?: string;
}

// Creates a new offline payment request
export const createOfflinePaymentRequest = api<CreateOfflinePaymentRequestParams, OfflinePaymentRequest>(
  { expose: true, method: "POST", path: "/offline-payments" },
  async (request) => {
    if (!request.planId || !request.paymentType || !request.amount || !request.customerPhone || !request.paymentText || !request.customerEmail) {
      throw APIError.invalidArgument("Plan ID, payment type, amount, customer phone, payment text, and customer email are required");
    }

    // Verify plan exists
    const plan = await licenseDB.queryRow`
      SELECT id, name FROM license_plans WHERE id = ${request.planId} AND is_active = true
    `;
    if (!plan) {
      throw APIError.notFound("Plan not found or inactive");
    }

    // If license ID is provided, verify it exists
    if (request.licenseId) {
      const license = await licenseDB.queryRow`
        SELECT id FROM licenses WHERE id = ${request.licenseId}
      `;
      if (!license) {
        throw APIError.notFound("License not found");
      }
    }

    // Create the payment request
    const result = await licenseDB.queryRow<any>`
      INSERT INTO offline_payment_requests (
        license_id, plan_id, payment_type, amount, currency, customer_phone,
        payment_text, payment_screenshot_url, customer_note
      )
      VALUES (
        ${request.licenseId || null}, ${request.planId}, ${request.paymentType}, 
        ${request.amount}, ${request.currency || 'USD'}, ${request.customerPhone},
        ${request.paymentText}, ${request.paymentScreenshotUrl || null}, 
        ${request.customerNote || null}
      )
      RETURNING *
    `;

    if (!result) {
      throw APIError.internal("Failed to create payment request");
    }

    // Log the submission
    await licenseDB.exec`
      INSERT INTO payment_verification_logs (payment_request_id, action, notes, metadata)
      VALUES (
        ${result.id}, 
        'submitted', 
        'Payment request submitted by customer',
        ${JSON.stringify({
          customer_email: request.customerEmail,
          customer_name: request.customerName,
          plan_name: plan.name
        })}
      )
    `;

    // If this is for a new license (one_time payment), create the license in pending state
    if (request.paymentType === 'one_time' && !request.licenseId) {
      // We'll need application ID - for now, we'll handle this in the approval process
      // Store customer info in metadata for later license creation
      await licenseDB.exec`
        UPDATE offline_payment_requests 
        SET customer_note = COALESCE(customer_note, '') || 
          E'\n\nCustomer Info:\nEmail: ${request.customerEmail}\nName: ${request.customerName || 'Not provided'}'
        WHERE id = ${result.id}
      `;
    }

    return {
      id: result.id,
      licenseId: result.license_id,
      planId: result.plan_id,
      paymentType: result.payment_type,
      amount: parseFloat(result.amount),
      currency: result.currency,
      customerPhone: result.customer_phone,
      paymentText: result.payment_text,
      paymentScreenshotUrl: result.payment_screenshot_url,
      customerNote: result.customer_note,
      status: result.status,
      adminNotes: result.admin_notes,
      approvedBy: result.approved_by,
      approvedAt: result.approved_at,
      rejectedBy: result.rejected_by,
      rejectedAt: result.rejected_at,
      rejectionReason: result.rejection_reason,
      expiresAt: result.expires_at,
      createdAt: result.created_at,
      updatedAt: result.updated_at
    };
  }
);
