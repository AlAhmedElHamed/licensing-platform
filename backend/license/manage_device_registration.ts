import { api, APIError } from "encore.dev/api";
import { licenseDB } from "./db";
import { hashFingerprint } from "./utils/crypto";

interface ManageDeviceRegistrationRequest {
  licenseKey: string;
  action: 'list' | 'block' | 'unblock' | 'remove';
  fingerprintHash?: string;
  deviceName?: string;
}

interface DeviceRegistration {
  id: number;
  fingerprintHash: string;
  deviceInfo: Record<string, any>;
  deviceName?: string;
  firstSeenAt: Date;
  lastSeenAt: Date;
  isBlocked: boolean;
  validationCount: number;
}

interface ManageDeviceRegistrationResponse {
  success: boolean;
  message: string;
  devices?: DeviceRegistration[];
}

// Manages device registrations for a license
export const manageDeviceRegistration = api<ManageDeviceRegistrationRequest, ManageDeviceRegistrationResponse>(
  { expose: true, method: "POST", path: "/license/manage-devices" },
  async (request) => {
    if (!request.licenseKey || !request.action) {
      throw APIError.invalidArgument("License key and action are required");
    }

    // Get license information
    const license = await licenseDB.queryRow<{ id: number; status: string }>`
      SELECT id, status FROM licenses WHERE license_key = ${request.licenseKey}
    `;

    if (!license) {
      throw APIError.notFound("License not found");
    }

    if (license.status === 'banned') {
      throw APIError.invalidArgument("Cannot manage devices for banned license");
    }

    switch (request.action) {
      case 'list':
        const devices: DeviceRegistration[] = [];
        for await (const row of licenseDB.query<any>`
          SELECT 
            df.id,
            df.fingerprint_hash,
            df.device_info,
            df.first_seen_at,
            df.last_seen_at,
            df.is_blocked,
            COUNT(lv.id) as validation_count
          FROM device_fingerprints df
          LEFT JOIN license_validations lv ON df.fingerprint_hash = lv.fingerprint_hash 
            AND lv.license_id = df.license_id
          WHERE df.license_id = ${license.id}
          GROUP BY df.id, df.fingerprint_hash, df.device_info, df.first_seen_at, df.last_seen_at, df.is_blocked
          ORDER BY df.last_seen_at DESC
        `) {
          devices.push({
            id: row.id,
            fingerprintHash: row.fingerprint_hash,
            deviceInfo: row.device_info,
            deviceName: row.device_info?.deviceName || row.device_info?.platform || 'Unknown Device',
            firstSeenAt: row.first_seen_at,
            lastSeenAt: row.last_seen_at,
            isBlocked: row.is_blocked,
            validationCount: parseInt(row.validation_count)
          });
        }

        return {
          success: true,
          message: `Found ${devices.length} registered devices`,
          devices
        };

      case 'block':
        if (!request.fingerprintHash) {
          throw APIError.invalidArgument("Fingerprint hash is required for block action");
        }

        const blockResult = await licenseDB.exec`
          UPDATE device_fingerprints 
          SET is_blocked = true 
          WHERE license_id = ${license.id} AND fingerprint_hash = ${request.fingerprintHash}
        `;

        await licenseDB.exec`
          INSERT INTO audit_logs (entity_type, entity_id, action, new_values, performed_at)
          VALUES (
            'device_fingerprint', 
            ${license.id}, 
            'blocked', 
            ${JSON.stringify({ fingerprint_hash: request.fingerprintHash })},
            NOW()
          )
        `;

        return {
          success: true,
          message: "Device blocked successfully"
        };

      case 'unblock':
        if (!request.fingerprintHash) {
          throw APIError.invalidArgument("Fingerprint hash is required for unblock action");
        }

        await licenseDB.exec`
          UPDATE device_fingerprints 
          SET is_blocked = false 
          WHERE license_id = ${license.id} AND fingerprint_hash = ${request.fingerprintHash}
        `;

        await licenseDB.exec`
          INSERT INTO audit_logs (entity_type, entity_id, action, new_values, performed_at)
          VALUES (
            'device_fingerprint', 
            ${license.id}, 
            'unblocked', 
            ${JSON.stringify({ fingerprint_hash: request.fingerprintHash })},
            NOW()
          )
        `;

        return {
          success: true,
          message: "Device unblocked successfully"
        };

      case 'remove':
        if (!request.fingerprintHash) {
          throw APIError.invalidArgument("Fingerprint hash is required for remove action");
        }

        await licenseDB.exec`
          DELETE FROM device_fingerprints 
          WHERE license_id = ${license.id} AND fingerprint_hash = ${request.fingerprintHash}
        `;

        await licenseDB.exec`
          INSERT INTO audit_logs (entity_type, entity_id, action, new_values, performed_at)
          VALUES (
            'device_fingerprint', 
            ${license.id}, 
            'removed', 
            ${JSON.stringify({ fingerprint_hash: request.fingerprintHash })},
            NOW()
          )
        `;

        return {
          success: true,
          message: "Device removed successfully"
        };

      default:
        throw APIError.invalidArgument("Invalid action");
    }
  }
);
