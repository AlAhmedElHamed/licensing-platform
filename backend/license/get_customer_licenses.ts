import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";

interface GetCustomerLicensesRequest {
  email: Query<string>;
}

interface CustomerLicense {
  id: number;
  licenseKey: string;
  applicationName: string;
  planName: string;
  status: string;
  issuedAt: Date;
  expiresAt?: Date;
  daysUntilExpiration?: number;
  canRenew: boolean;
}

interface GetCustomerLicensesResponse {
  licenses: CustomerLicense[];
}

// Gets all licenses for a customer by email (customer-facing API)
export const getCustomerLicenses = api<GetCustomerLicensesRequest, GetCustomerLicensesResponse>(
  { expose: true, method: "GET", path: "/customer/licenses" },
  async (request) => {
    if (!request.email) {
      throw new Error("Customer email is required");
    }

    const licenses: CustomerLicense[] = [];
    
    for await (const row of licenseDB.query<any>`
      SELECT 
        l.id,
        l.license_key,
        l.status,
        l.issued_at,
        l.expires_at,
        a.name as application_name,
        lp.name as plan_name
      FROM licenses l
      JOIN applications a ON l.application_id = a.id
      JOIN license_plans lp ON l.plan_id = lp.id
      WHERE l.customer_email = ${request.email}
      ORDER BY l.created_at DESC
    `) {
      let daysUntilExpiration: number | undefined;
      if (row.expires_at) {
        const now = new Date();
        const expiresAt = new Date(row.expires_at);
        daysUntilExpiration = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      }

      const canRenew = row.status !== 'banned' && (
        row.status === 'expired' || 
        (daysUntilExpiration !== undefined && daysUntilExpiration <= 30)
      );

      licenses.push({
        id: row.id,
        licenseKey: row.license_key,
        applicationName: row.application_name,
        planName: row.plan_name,
        status: row.status,
        issuedAt: row.issued_at,
        expiresAt: row.expires_at,
        daysUntilExpiration,
        canRenew
      });
    }

    return { licenses };
  }
);
