import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";

interface ListOfflinePaymentRequestsParams {
  status?: Query<string>;
  paymentType?: Query<string>;
  limit?: Query<number>;
  offset?: Query<number>;
}

interface OfflinePaymentRequestWithDetails {
  id: number;
  licenseId?: number;
  licenseKey?: string;
  planId: number;
  planName: string;
  paymentType: string;
  amount: number;
  currency: string;
  customerPhone: string;
  paymentText: string;
  paymentScreenshotUrl?: string;
  customerNote?: string;
  status: string;
  adminNotes?: string;
  approvedBy?: string;
  approvedAt?: Date;
  rejectedBy?: string;
  rejectedAt?: Date;
  rejectionReason?: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface ListOfflinePaymentRequestsResponse {
  requests: OfflinePaymentRequestWithDetails[];
  total: number;
}

// Lists offline payment requests with filtering and pagination
export const listOfflinePaymentRequests = api<ListOfflinePaymentRequestsParams, ListOfflinePaymentRequestsResponse>(
  { expose: true, method: "GET", path: "/offline-payments" },
  async (request) => {
    const limit = request.limit || 50;
    const offset = request.offset || 0;
    
    // Build WHERE conditions
    const whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (request.status) {
      whereConditions.push(`opr.status = $${paramIndex}`);
      params.push(request.status);
      paramIndex++;
    }
    
    if (request.paymentType) {
      whereConditions.push(`opr.payment_type = $${paramIndex}`);
      params.push(request.paymentType);
      paramIndex++;
    }
    
    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as count
      FROM offline_payment_requests opr
      ${whereClause}
    `;
    
    const countResult = await licenseDB.rawQueryRow<{ count: number }>(countQuery, ...params);
    const total = countResult?.count || 0;

    // Get payment requests with plan and license info
    const requestsQuery = `
      SELECT 
        opr.*,
        lp.name as plan_name,
        l.license_key
      FROM offline_payment_requests opr
      JOIN license_plans lp ON opr.plan_id = lp.id
      LEFT JOIN licenses l ON opr.license_id = l.id
      ${whereClause}
      ORDER BY opr.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    const queryParams = [...params, limit, offset];
    const requests: OfflinePaymentRequestWithDetails[] = [];
    
    for await (const row of licenseDB.rawQuery<any>(requestsQuery, ...queryParams)) {
      requests.push({
        id: row.id,
        licenseId: row.license_id,
        licenseKey: row.license_key,
        planId: row.plan_id,
        planName: row.plan_name,
        paymentType: row.payment_type,
        amount: parseFloat(row.amount),
        currency: row.currency,
        customerPhone: row.customer_phone,
        paymentText: row.payment_text,
        paymentScreenshotUrl: row.payment_screenshot_url,
        customerNote: row.customer_note,
        status: row.status,
        adminNotes: row.admin_notes,
        approvedBy: row.approved_by,
        approvedAt: row.approved_at,
        rejectedBy: row.rejected_by,
        rejectedAt: row.rejected_at,
        rejectionReason: row.rejection_reason,
        expiresAt: row.expires_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      });
    }

    return { requests, total };
  }
);
