import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";
import { License } from "./types";

interface ListLicensesRequest {
  applicationId?: Query<number>;
  status?: Query<string>;
  limit?: Query<number>;
  offset?: Query<number>;
}

interface ListLicensesResponse {
  licenses: (License & { applicationName: string; planName: string })[];
  total: number;
}

// Lists licenses with filtering and pagination
export const listLicenses = api<ListLicensesRequest, ListLicensesResponse>(
  { expose: true, method: "GET", path: "/licenses" },
  async (request) => {
    const limit = request.limit || 50;
    const offset = request.offset || 0;
    
    // Build WHERE conditions
    const whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (request.applicationId) {
      whereConditions.push(`l.application_id = $${paramIndex}`);
      params.push(request.applicationId);
      paramIndex++;
    }
    
    if (request.status) {
      whereConditions.push(`l.status = $${paramIndex}`);
      params.push(request.status);
      paramIndex++;
    }
    
    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as count
      FROM licenses l
      ${whereClause}
    `;
    
    const countResult = await licenseDB.rawQueryRow<{ count: number }>(countQuery, ...params);
    const total = countResult?.count || 0;

    // Get licenses with application and plan info using proper joins
    const licensesQuery = `
      SELECT 
        l.id,
        l.license_key,
        l.application_id,
        l.plan_id,
        l.customer_email,
        l.customer_name,
        l.status,
        l.issued_at,
        l.expires_at,
        l.last_validated_at,
        l.validation_count,
        l.metadata,
        l.created_at,
        l.updated_at,
        a.name as application_name,
        lp.name as plan_name
      FROM licenses l
      INNER JOIN applications a ON l.application_id = a.id
      INNER JOIN license_plans lp ON l.plan_id = lp.id
      ${whereClause}
      ORDER BY l.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    const queryParams = [...params, limit, offset];
    const licenses: (License & { applicationName: string; planName: string })[] = [];
    
    for await (const row of licenseDB.rawQuery<any>(licensesQuery, ...queryParams)) {
      licenses.push({
        id: row.id,
        licenseKey: row.license_key,
        applicationId: row.application_id,
        planId: row.plan_id,
        customerEmail: row.customer_email,
        customerName: row.customer_name,
        status: row.status,
        issuedAt: row.issued_at,
        expiresAt: row.expires_at,
        lastValidatedAt: row.last_validated_at,
        validationCount: row.validation_count,
        metadata: row.metadata,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        applicationName: row.application_name,
        planName: row.plan_name
      });
    }

    return { licenses, total };
  }
);
