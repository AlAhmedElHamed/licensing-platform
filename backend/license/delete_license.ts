import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";

interface DeleteLicenseRequest {
  id: number;
}

interface DeleteLicenseResponse {
  success: boolean;
  message: string;
}

// Permanently deletes a license
export const deleteLicense = api<DeleteLicenseRequest, DeleteLicenseResponse>(
  { expose: true, method: "DELETE", path: "/licenses/:id" },
  async (request) => {
    if (!request.id) {
      throw APIError.invalidArgument("License ID is required");
    }

    // Check if license exists
    const license = await licenseDB.queryRow`
      SELECT id, license_key FROM licenses WHERE id = ${request.id}
    `;

    if (!license) {
      throw APIError.notFound("License not found");
    }

    // Log the deletion before removing
    await licenseDB.exec`
      INSERT INTO audit_logs (entity_type, entity_id, action, old_values, performed_at)
      VALUES (
        'license', 
        ${request.id}, 
        'delete', 
        ${JSON.stringify({ license_key: license.license_key })},
        NOW()
      )
    `;

    // Delete the license (cascading deletes will handle related records)
    await licenseDB.exec`
      DELETE FROM licenses WHERE id = ${request.id}
    `;

    return {
      success: true,
      message: "License deleted successfully"
    };
  }
);
