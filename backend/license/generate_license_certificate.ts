import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";

interface GenerateLicenseCertificateRequest {
  licenseKey: Query<string>;
  format?: Query<'pdf' | 'json'>;
}

interface LicenseCertificate {
  certificate: {
    licenseKey: string;
    applicationName: string;
    planName: string;
    customerEmail: string;
    customerName?: string;
    status: string;
    issuedAt: Date;
    expiresAt?: Date;
    features: Record<string, any>;
    maxDevices: number;
    maxUsers: number;
    certificateId: string;
    generatedAt: Date;
  };
  downloadUrl?: string;
}

// Generates a license certificate for download
export const generateLicenseCertificate = api<GenerateLicenseCertificateRequest, LicenseCertificate>(
  { expose: true, method: "GET", path: "/license/certificate" },
  async (request) => {
    if (!request.licenseKey) {
      throw new Error("License key is required");
    }

    const format = request.format || 'json';

    // Get license information with plan details
    const license = await licenseDB.queryRow<any>`
      SELECT 
        l.*,
        a.name as application_name,
        lp.name as plan_name,
        lp.features,
        lp.max_devices,
        lp.max_users
      FROM licenses l
      JOIN applications a ON l.application_id = a.id
      JOIN license_plans lp ON l.plan_id = lp.id
      WHERE l.license_key = ${request.licenseKey}
    `;

    if (!license) {
      throw new Error("License not found");
    }

    // Generate certificate ID
    const certificateId = `CERT-${license.license_key}-${Date.now()}`;
    const generatedAt = new Date();

    const certificate = {
      licenseKey: license.license_key,
      applicationName: license.application_name,
      planName: license.plan_name,
      customerEmail: license.customer_email,
      customerName: license.customer_name,
      status: license.status,
      issuedAt: license.issued_at,
      expiresAt: license.expires_at,
      features: license.features,
      maxDevices: license.max_devices,
      maxUsers: license.max_users,
      certificateId,
      generatedAt
    };

    // Log certificate generation
    await licenseDB.exec`
      INSERT INTO audit_logs (entity_type, entity_id, action, new_values, performed_at)
      VALUES (
        'license_certificate', 
        ${license.id}, 
        'generated', 
        ${JSON.stringify({ certificate_id: certificateId, format })},
        NOW()
      )
    `;

    // In a real implementation, you would generate a PDF or other format
    // For now, we'll return the JSON certificate data
    let downloadUrl: string | undefined;
    
    if (format === 'pdf') {
      // In a real implementation, generate PDF and upload to object storage
      downloadUrl = `https://example.com/certificates/${certificateId}.pdf`;
    }

    return {
      certificate,
      downloadUrl
    };
  }
);
