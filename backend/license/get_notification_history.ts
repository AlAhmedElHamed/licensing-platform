import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";

interface GetNotificationHistoryRequest {
  licenseId?: Query<number>;
  applicationId?: Query<number>;
  limit?: Query<number>;
  offset?: Query<number>;
}

interface NotificationHistory {
  id: number;
  licenseId: number;
  notificationType: string;
  daysBeforeExpiration?: number;
  recipientEmail: string;
  sentAt: Date;
  status: string;
  errorMessage?: string;
  metadata: Record<string, any>;
  licenseKey: string;
  applicationName: string;
}

interface GetNotificationHistoryResponse {
  notifications: NotificationHistory[];
  total: number;
}

// Gets notification history with filtering and pagination
export const getNotificationHistory = api<GetNotificationHistoryRequest, GetNotificationHistoryResponse>(
  { expose: true, method: "GET", path: "/notification-history" },
  async (request) => {
    const limit = request.limit || 50;
    const offset = request.offset || 0;
    
    // Build WHERE conditions
    const whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (request.licenseId) {
      whereConditions.push(`ln.license_id = $${paramIndex}`);
      params.push(request.licenseId);
      paramIndex++;
    }
    
    if (request.applicationId) {
      whereConditions.push(`l.application_id = $${paramIndex}`);
      params.push(request.applicationId);
      paramIndex++;
    }
    
    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as count
      FROM license_notifications ln
      JOIN licenses l ON ln.license_id = l.id
      ${whereClause}
    `;
    
    const countResult = await licenseDB.rawQueryRow<{ count: number }>(countQuery, ...params);
    const total = countResult?.count || 0;

    // Get notifications with license and application info
    const notificationsQuery = `
      SELECT 
        ln.id,
        ln.license_id,
        ln.notification_type,
        ln.days_before_expiration,
        ln.recipient_email,
        ln.sent_at,
        ln.status,
        ln.error_message,
        ln.metadata,
        l.license_key,
        a.name as application_name
      FROM license_notifications ln
      JOIN licenses l ON ln.license_id = l.id
      JOIN applications a ON l.application_id = a.id
      ${whereClause}
      ORDER BY ln.sent_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    const queryParams = [...params, limit, offset];
    const notifications: NotificationHistory[] = [];
    
    for await (const row of licenseDB.rawQuery<any>(notificationsQuery, ...queryParams)) {
      notifications.push({
        id: row.id,
        licenseId: row.license_id,
        notificationType: row.notification_type,
        daysBeforeExpiration: row.days_before_expiration,
        recipientEmail: row.recipient_email,
        sentAt: row.sent_at,
        status: row.status,
        errorMessage: row.error_message,
        metadata: row.metadata,
        licenseKey: row.license_key,
        applicationName: row.application_name
      });
    }

    return { notifications, total };
  }
);
