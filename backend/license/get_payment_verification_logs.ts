import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";

interface GetPaymentVerificationLogsParams {
  paymentRequestId?: Query<number>;
  limit?: Query<number>;
  offset?: Query<number>;
}

interface PaymentVerificationLogWithDetails {
  id: number;
  paymentRequestId: number;
  action: string;
  performedBy?: string;
  notes?: string;
  metadata: Record<string, any>;
  createdAt: Date;
  paymentAmount?: number;
  customerPhone?: string;
  planName?: string;
}

interface GetPaymentVerificationLogsResponse {
  logs: PaymentVerificationLogWithDetails[];
  total: number;
}

// Gets payment verification logs with filtering and pagination
export const getPaymentVerificationLogs = api<GetPaymentVerificationLogsParams, GetPaymentVerificationLogsResponse>(
  { expose: true, method: "GET", path: "/payment-verification-logs" },
  async (request) => {
    const limit = request.limit || 50;
    const offset = request.offset || 0;
    
    // Build WHERE conditions
    const whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (request.paymentRequestId) {
      whereConditions.push(`pvl.payment_request_id = $${paramIndex}`);
      params.push(request.paymentRequestId);
      paramIndex++;
    }
    
    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as count
      FROM payment_verification_logs pvl
      ${whereClause}
    `;
    
    const countResult = await licenseDB.rawQueryRow<{ count: number }>(countQuery, ...params);
    const total = countResult?.count || 0;

    // Get logs with payment request details
    const logsQuery = `
      SELECT 
        pvl.*,
        opr.amount as payment_amount,
        opr.customer_phone,
        lp.name as plan_name
      FROM payment_verification_logs pvl
      JOIN offline_payment_requests opr ON pvl.payment_request_id = opr.id
      JOIN license_plans lp ON opr.plan_id = lp.id
      ${whereClause}
      ORDER BY pvl.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    const queryParams = [...params, limit, offset];
    const logs: PaymentVerificationLogWithDetails[] = [];
    
    for await (const row of licenseDB.rawQuery<any>(logsQuery, ...queryParams)) {
      logs.push({
        id: row.id,
        paymentRequestId: row.payment_request_id,
        action: row.action,
        performedBy: row.performed_by,
        notes: row.notes,
        metadata: row.metadata,
        createdAt: row.created_at,
        paymentAmount: row.payment_amount ? parseFloat(row.payment_amount) : undefined,
        customerPhone: row.customer_phone,
        planName: row.plan_name
      });
    }

    return { logs, total };
  }
);
