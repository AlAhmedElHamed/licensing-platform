import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";

interface GetNotificationSettingsRequest {
  applicationId?: Query<number>;
}

interface NotificationSetting {
  id: number;
  applicationId: number;
  notificationType: string;
  daysBeforeExpiration: number;
  isEnabled: boolean;
  emailTemplate?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface GetNotificationSettingsResponse {
  settings: NotificationSetting[];
}

// Gets notification settings for applications
export const getNotificationSettings = api<GetNotificationSettingsRequest, GetNotificationSettingsResponse>(
  { expose: true, method: "GET", path: "/notification-settings" },
  async (request) => {
    const settings: NotificationSetting[] = [];
    
    let query = `
      SELECT * FROM notification_settings
    `;
    const params: any[] = [];
    
    if (request.applicationId) {
      query += ` WHERE application_id = $1`;
      params.push(request.applicationId);
    }
    
    query += ` ORDER BY application_id, days_before_expiration DESC`;
    
    for await (const row of licenseDB.rawQuery<any>(query, ...params)) {
      settings.push({
        id: row.id,
        applicationId: row.application_id,
        notificationType: row.notification_type,
        daysBeforeExpiration: row.days_before_expiration,
        isEnabled: row.is_enabled,
        emailTemplate: row.email_template,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      });
    }

    return { settings };
  }
);
