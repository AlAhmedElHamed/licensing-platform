import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";
import { License } from "./types";
import { generateLicenseKey } from "./utils/crypto";

interface CreateLicenseRequest {
  applicationId: number;
  planId: number;
  customerEmail: string;
  customerName?: string;
  metadata?: Record<string, any>;
}

// Creates a new license
export const createLicense = api<CreateLicenseRequest, License>(
  { expose: true, method: "POST", path: "/licenses" },
  async (request) => {
    if (!request.applicationId || !request.planId || !request.customerEmail) {
      throw APIError.invalidArgument("Application ID, plan ID, and customer email are required");
    }

    // Verify application exists
    const app = await licenseDB.queryRow`
      SELECT id FROM applications WHERE id = ${request.applicationId}
    `;
    if (!app) {
      throw APIError.notFound("Application not found");
    }

    // Verify plan exists and get duration
    const plan = await licenseDB.queryRow<{ duration_days: number | null }>`
      SELECT duration_days FROM license_plans WHERE id = ${request.planId} AND is_active = true
    `;
    if (!plan) {
      throw APIError.notFound("Plan not found or inactive");
    }

    const licenseKey = generateLicenseKey();
    const expiresAt = plan.duration_days 
      ? new Date(Date.now() + plan.duration_days * 24 * 60 * 60 * 1000)
      : null;

    const result = await licenseDB.queryRow<any>`
      INSERT INTO licenses (
        license_key, application_id, plan_id, customer_email, customer_name, 
        expires_at, metadata
      )
      VALUES (
        ${licenseKey}, ${request.applicationId}, ${request.planId}, 
        ${request.customerEmail}, ${request.customerName || null}, 
        ${expiresAt}, ${JSON.stringify(request.metadata || {})}
      )
      RETURNING *
    `;

    if (!result) {
      throw APIError.internal("Failed to create license");
    }

    return {
      id: result.id,
      licenseKey: result.license_key,
      applicationId: result.application_id,
      planId: result.plan_id,
      customerEmail: result.customer_email,
      customerName: result.customer_name,
      status: result.status,
      issuedAt: result.issued_at,
      expiresAt: result.expires_at,
      lastValidatedAt: result.last_validated_at,
      validationCount: result.validation_count,
      metadata: result.metadata,
      createdAt: result.created_at,
      updatedAt: result.updated_at
    };
  }
);
