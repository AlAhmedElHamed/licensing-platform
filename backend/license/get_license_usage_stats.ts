import { api } from "encore.dev/api";
import { Query } from "encore.dev/api";
import { licenseDB } from "./db";

interface GetLicenseUsageStatsRequest {
  licenseKey: Query<string>;
  days?: Query<number>;
}

interface DeviceUsage {
  fingerprintHash: string;
  deviceInfo: Record<string, any>;
  firstSeenAt: Date;
  lastSeenAt: Date;
  validationCount: number;
  isBlocked: boolean;
}

interface ValidationStats {
  date: string;
  successCount: number;
  failureCount: number;
}

interface LicenseUsageStats {
  license: {
    id: number;
    licenseKey: string;
    applicationName: string;
    planName: string;
    status: string;
    issuedAt: Date;
    expiresAt?: Date;
    validationCount: number;
    lastValidatedAt?: Date;
  };
  devices: DeviceUsage[];
  validationStats: ValidationStats[];
  summary: {
    totalValidations: number;
    successfulValidations: number;
    failedValidations: number;
    activeDevices: number;
    blockedDevices: number;
    averageValidationsPerDay: number;
  };
}

// Gets comprehensive usage statistics for a license
export const getLicenseUsageStats = api<GetLicenseUsageStatsRequest, LicenseUsageStats>(
  { expose: true, method: "GET", path: "/license/usage-stats" },
  async (request) => {
    if (!request.licenseKey) {
      throw new Error("License key is required");
    }

    const days = request.days || 30;

    // Get license information
    const license = await licenseDB.queryRow<any>`
      SELECT 
        l.id,
        l.license_key,
        l.status,
        l.issued_at,
        l.expires_at,
        l.validation_count,
        l.last_validated_at,
        a.name as application_name,
        lp.name as plan_name
      FROM licenses l
      JOIN applications a ON l.application_id = a.id
      JOIN license_plans lp ON l.plan_id = lp.id
      WHERE l.license_key = ${request.licenseKey}
    `;

    if (!license) {
      throw new Error("License not found");
    }

    // Get device usage information
    const devices: DeviceUsage[] = [];
    for await (const row of licenseDB.query<any>`
      SELECT 
        df.fingerprint_hash,
        df.device_info,
        df.first_seen_at,
        df.last_seen_at,
        df.is_blocked,
        COUNT(lv.id) as validation_count
      FROM device_fingerprints df
      LEFT JOIN license_validations lv ON df.fingerprint_hash = lv.fingerprint_hash 
        AND lv.license_id = df.license_id
        AND lv.validated_at >= NOW() - INTERVAL '${days} days'
      WHERE df.license_id = ${license.id}
      GROUP BY df.id, df.fingerprint_hash, df.device_info, df.first_seen_at, df.last_seen_at, df.is_blocked
      ORDER BY df.last_seen_at DESC
    `) {
      devices.push({
        fingerprintHash: row.fingerprint_hash,
        deviceInfo: row.device_info,
        firstSeenAt: row.first_seen_at,
        lastSeenAt: row.last_seen_at,
        validationCount: parseInt(row.validation_count),
        isBlocked: row.is_blocked
      });
    }

    // Get validation statistics by day
    const validationStats: ValidationStats[] = [];
    for await (const row of licenseDB.query<any>`
      SELECT 
        DATE(validated_at) as date,
        COUNT(CASE WHEN validation_result = 'success' THEN 1 END) as success_count,
        COUNT(CASE WHEN validation_result != 'success' THEN 1 END) as failure_count
      FROM license_validations
      WHERE license_id = ${license.id}
        AND validated_at >= NOW() - INTERVAL '${days} days'
      GROUP BY DATE(validated_at)
      ORDER BY date DESC
    `) {
      validationStats.push({
        date: row.date,
        successCount: parseInt(row.success_count),
        failureCount: parseInt(row.failure_count)
      });
    }

    // Calculate summary statistics
    const totalValidations = validationStats.reduce((sum, stat) => sum + stat.successCount + stat.failureCount, 0);
    const successfulValidations = validationStats.reduce((sum, stat) => sum + stat.successCount, 0);
    const failedValidations = totalValidations - successfulValidations;
    const activeDevices = devices.filter(d => !d.isBlocked).length;
    const blockedDevices = devices.filter(d => d.isBlocked).length;
    const averageValidationsPerDay = validationStats.length > 0 ? totalValidations / validationStats.length : 0;

    return {
      license: {
        id: license.id,
        licenseKey: license.license_key,
        applicationName: license.application_name,
        planName: license.plan_name,
        status: license.status,
        issuedAt: license.issued_at,
        expiresAt: license.expires_at,
        validationCount: license.validation_count,
        lastValidatedAt: license.last_validated_at
      },
      devices,
      validationStats,
      summary: {
        totalValidations,
        successfulValidations,
        failedValidations,
        activeDevices,
        blockedDevices,
        averageValidationsPerDay: Math.round(averageValidationsPerDay * 100) / 100
      }
    };
  }
);
