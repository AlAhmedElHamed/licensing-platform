import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";

interface UpdateLicenseStatusRequest {
  id: number;
  status: 'active' | 'suspended' | 'banned';
  reason?: string;
}

interface UpdateLicenseStatusResponse {
  success: boolean;
  message: string;
}

// Updates the status of a license (suspend, ban, reactivate)
export const updateLicenseStatus = api<UpdateLicenseStatusRequest, UpdateLicenseStatusResponse>(
  { expose: true, method: "PUT", path: "/licenses/:id/status" },
  async (request) => {
    if (!request.id || !request.status) {
      throw APIError.invalidArgument("License ID and status are required");
    }

    const validStatuses = ['active', 'suspended', 'banned'];
    if (!validStatuses.includes(request.status)) {
      throw APIError.invalidArgument("Invalid status. Must be one of: active, suspended, banned");
    }

    // Check if license exists
    const license = await licenseDB.queryRow`
      SELECT id, status FROM licenses WHERE id = ${request.id}
    `;

    if (!license) {
      throw APIError.notFound("License not found");
    }

    // Update license status
    await licenseDB.exec`
      UPDATE licenses 
      SET status = ${request.status}, updated_at = NOW()
      WHERE id = ${request.id}
    `;

    // Log the status change
    await licenseDB.exec`
      INSERT INTO audit_logs (entity_type, entity_id, action, old_values, new_values, performed_at)
      VALUES (
        'license', 
        ${request.id}, 
        'status_change', 
        ${JSON.stringify({ status: license.status })},
        ${JSON.stringify({ status: request.status, reason: request.reason })},
        NOW()
      )
    `;

    return {
      success: true,
      message: `License status updated to ${request.status}`
    };
  }
);
