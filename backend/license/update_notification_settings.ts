import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";

interface UpdateNotificationSettingsRequest {
  id: number;
  isEnabled?: boolean;
  emailTemplate?: string;
}

interface UpdateNotificationSettingsResponse {
  success: boolean;
  message: string;
}

// Updates notification settings
export const updateNotificationSettings = api<UpdateNotificationSettingsRequest, UpdateNotificationSettingsResponse>(
  { expose: true, method: "PUT", path: "/notification-settings/:id" },
  async (request) => {
    if (!request.id) {
      throw APIError.invalidArgument("Setting ID is required");
    }

    // Check if setting exists
    const setting = await licenseDB.queryRow`
      SELECT id FROM notification_settings WHERE id = ${request.id}
    `;

    if (!setting) {
      throw APIError.notFound("Notification setting not found");
    }

    // Build update query dynamically
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (request.isEnabled !== undefined) {
      updates.push(`is_enabled = $${paramIndex}`);
      params.push(request.isEnabled);
      paramIndex++;
    }

    if (request.emailTemplate !== undefined) {
      updates.push(`email_template = $${paramIndex}`);
      params.push(request.emailTemplate);
      paramIndex++;
    }

    if (updates.length === 0) {
      throw APIError.invalidArgument("No updates provided");
    }

    updates.push(`updated_at = NOW()`);
    
    const query = `
      UPDATE notification_settings 
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex}
    `;
    params.push(request.id);

    await licenseDB.rawExec(query, ...params);

    return {
      success: true,
      message: "Notification settings updated successfully"
    };
  }
);
