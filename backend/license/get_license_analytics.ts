import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";

interface GetAnalyticsRequest {
  applicationId?: Query<number>;
  days?: Query<number>;
}

interface AnalyticsResponse {
  totalLicenses: number;
  activeLicenses: number;
  expiredLicenses: number;
  suspendedLicenses: number;
  bannedLicenses: number;
  validationsToday: number;
  validationsThisWeek: number;
  deviceCount: number;
  recentValidations: Array<{
    date: string;
    count: number;
  }>;
}

// Gets analytics data for licenses and validations
export const getLicenseAnalytics = api<GetAnalyticsRequest, AnalyticsResponse>(
  { expose: true, method: "GET", path: "/analytics" },
  async (request) => {
    const days = request.days || 30;
    
    // Build application filter
    const appWhereClause = request.applicationId ? 'AND l.application_id = $1' : '';
    const appParams = request.applicationId ? [request.applicationId] : [];

    // Get license counts by status
    const statusQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'expired' THEN 1 END) as expired,
        COUNT(CASE WHEN status = 'suspended' THEN 1 END) as suspended,
        COUNT(CASE WHEN status = 'banned' THEN 1 END) as banned
      FROM licenses l
      WHERE 1=1 ${appWhereClause}
    `;

    const statusCounts = await licenseDB.rawQueryRow<{
      total: number;
      active: number;
      expired: number;
      suspended: number;
      banned: number;
    }>(statusQuery, ...appParams);

    // Get validation counts
    const validationQuery = `
      SELECT 
        COUNT(CASE WHEN lv.validated_at >= CURRENT_DATE THEN 1 END) as today,
        COUNT(CASE WHEN lv.validated_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as this_week
      FROM license_validations lv
      JOIN licenses l ON lv.license_id = l.id
      WHERE lv.validation_result = 'success' ${appWhereClause}
    `;

    const validationCounts = await licenseDB.rawQueryRow<{
      today: number;
      this_week: number;
    }>(validationQuery, ...appParams);

    // Get device count
    const deviceQuery = `
      SELECT COUNT(DISTINCT df.fingerprint_hash) as count
      FROM device_fingerprints df
      JOIN licenses l ON df.license_id = l.id
      WHERE df.is_blocked = false ${appWhereClause}
    `;

    const deviceCount = await licenseDB.rawQueryRow<{ count: number }>(deviceQuery, ...appParams);

    // Get recent validations by day
    const recentValidationsQuery = `
      SELECT 
        DATE(lv.validated_at) as date,
        COUNT(*) as count
      FROM license_validations lv
      JOIN licenses l ON lv.license_id = l.id
      WHERE lv.validated_at >= CURRENT_DATE - INTERVAL '${days} days'
        AND lv.validation_result = 'success'
        ${appWhereClause}
      GROUP BY DATE(lv.validated_at)
      ORDER BY date DESC
    `;

    const recentValidations: Array<{ date: string; count: number }> = [];
    for await (const row of licenseDB.rawQuery<{ date: string; count: number }>(recentValidationsQuery, ...appParams)) {
      recentValidations.push(row);
    }

    return {
      totalLicenses: statusCounts?.total || 0,
      activeLicenses: statusCounts?.active || 0,
      expiredLicenses: statusCounts?.expired || 0,
      suspendedLicenses: statusCounts?.suspended || 0,
      bannedLicenses: statusCounts?.banned || 0,
      validationsToday: validationCounts?.today || 0,
      validationsThisWeek: validationCounts?.this_week || 0,
      deviceCount: deviceCount?.count || 0,
      recentValidations
    };
  }
);
