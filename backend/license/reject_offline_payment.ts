import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";

interface RejectOfflinePaymentParams {
  id: number;
  rejectionReason: string;
  rejectedBy: string;
  adminNotes?: string;
}

interface RejectOfflinePaymentResponse {
  success: boolean;
  message: string;
}

// Rejects an offline payment request
export const rejectOfflinePayment = api<RejectOfflinePaymentParams, RejectOfflinePaymentResponse>(
  { expose: true, method: "POST", path: "/offline-payments/:id/reject" },
  async (request) => {
    if (!request.id || !request.rejectionReason || !request.rejectedBy) {
      throw APIError.invalidArgument("Payment request ID, rejection reason, and rejector are required");
    }

    // Get the payment request
    const paymentRequest = await licenseDB.queryRow`
      SELECT id, status FROM offline_payment_requests WHERE id = ${request.id}
    `;

    if (!paymentRequest) {
      throw APIError.notFound("Payment request not found");
    }

    if (paymentRequest.status !== 'pending') {
      throw APIError.invalidArgument(`Payment request is already ${paymentRequest.status}`);
    }

    // Update payment request status
    await licenseDB.exec`
      UPDATE offline_payment_requests 
      SET 
        status = 'rejected',
        rejection_reason = ${request.rejectionReason},
        admin_notes = ${request.adminNotes || null},
        rejected_by = ${request.rejectedBy},
        rejected_at = NOW(),
        updated_at = NOW()
      WHERE id = ${request.id}
    `;

    // Log the rejection
    await licenseDB.exec`
      INSERT INTO payment_verification_logs (payment_request_id, action, performed_by, notes, metadata)
      VALUES (
        ${request.id}, 
        'rejected', 
        ${request.rejectedBy},
        ${request.rejectionReason},
        ${JSON.stringify({
          admin_notes: request.adminNotes,
          rejection_reason: request.rejectionReason
        })}
      )
    `;

    // Log in audit logs
    await licenseDB.exec`
      INSERT INTO audit_logs (entity_type, entity_id, action, new_values, performed_by, performed_at)
      VALUES (
        'offline_payment', 
        ${request.id}, 
        'rejected', 
        ${JSON.stringify({
          rejected_by: request.rejectedBy,
          rejection_reason: request.rejectionReason,
          admin_notes: request.adminNotes
        })},
        ${request.rejectedBy},
        NOW()
      )
    `;

    return {
      success: true,
      message: "Payment request rejected successfully"
    };
  }
);
