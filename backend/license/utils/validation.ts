import { licenseDB } from '../db';
import { License, LicensePlan, DeviceFingerprint, ValidationRequest, ValidationResponse } from '../types';
import { hashFingerprint } from './crypto';

export async function validateLicense(request: ValidationRequest): Promise<ValidationResponse> {
  try {
    // Get license with plan information
    const licenseRow = await licenseDB.queryRow<License & { plan: LicensePlan; app_key: string }>`
      SELECT 
        l.*,
        lp.name as plan_name,
        lp.duration_days,
        lp.max_devices,
        lp.max_users,
        lp.features,
        a.app_key
      FROM licenses l
      JOIN license_plans lp ON l.plan_id = lp.id
      JOIN applications a ON l.application_id = a.id
      WHERE l.license_key = ${request.licenseKey}
    `;

    if (!licenseRow) {
      await logValidation(null, request, 'invalid', 'License not found');
      return {
        valid: false,
        error: 'Invalid license key',
        errorCode: 'INVALID_LICENSE'
      };
    }

    // Verify app key
    if (licenseRow.app_key !== request.appKey) {
      await logValidation(licenseRow.id, request, 'invalid', 'Invalid app key');
      return {
        valid: false,
        error: 'Invalid application key',
        errorCode: 'INVALID_APP_KEY'
      };
    }

    // Check license status
    if (licenseRow.status === 'banned') {
      await logValidation(licenseRow.id, request, 'banned', 'License is banned');
      return {
        valid: false,
        error: 'License has been banned',
        errorCode: 'LICENSE_BANNED'
      };
    }

    if (licenseRow.status === 'suspended') {
      await logValidation(licenseRow.id, request, 'suspended', 'License is suspended');
      return {
        valid: false,
        error: 'License is suspended',
        errorCode: 'LICENSE_SUSPENDED'
      };
    }

    // Check expiration
    if (licenseRow.expires_at && new Date(licenseRow.expires_at) < new Date()) {
      await licenseDB.exec`
        UPDATE licenses 
        SET status = 'expired', updated_at = NOW() 
        WHERE id = ${licenseRow.id}
      `;
      await logValidation(licenseRow.id, request, 'expired', 'License has expired');
      return {
        valid: false,
        error: 'License has expired',
        errorCode: 'LICENSE_EXPIRED'
      };
    }

    // Check device limits if fingerprint is provided
    if (request.fingerprint) {
      const fingerprintHash = hashFingerprint(request.fingerprint);
      
      // Check if device is blocked
      const blockedDevice = await licenseDB.queryRow`
        SELECT id FROM device_fingerprints 
        WHERE license_id = ${licenseRow.id} 
        AND fingerprint_hash = ${fingerprintHash} 
        AND is_blocked = true
      `;

      if (blockedDevice) {
        await logValidation(licenseRow.id, request, 'invalid', 'Device is blocked');
        return {
          valid: false,
          error: 'Device is blocked',
          errorCode: 'DEVICE_BLOCKED'
        };
      }

      // Check device limit
      const deviceCount = await licenseDB.queryRow<{ count: number }>`
        SELECT COUNT(DISTINCT fingerprint_hash) as count
        FROM device_fingerprints 
        WHERE license_id = ${licenseRow.id} 
        AND is_blocked = false
      `;

      const existingDevice = await licenseDB.queryRow`
        SELECT id FROM device_fingerprints 
        WHERE license_id = ${licenseRow.id} 
        AND fingerprint_hash = ${fingerprintHash}
      `;

      if (!existingDevice && deviceCount && deviceCount.count >= licenseRow.max_devices) {
        await logValidation(licenseRow.id, request, 'device_limit_exceeded', 'Device limit exceeded');
        return {
          valid: false,
          error: 'Device limit exceeded',
          errorCode: 'DEVICE_LIMIT_EXCEEDED'
        };
      }

      // Register or update device fingerprint
      if (existingDevice) {
        await licenseDB.exec`
          UPDATE device_fingerprints 
          SET last_seen_at = NOW(), device_info = ${JSON.stringify(request.deviceInfo || {})}
          WHERE id = ${existingDevice.id}
        `;
      } else {
        await licenseDB.exec`
          INSERT INTO device_fingerprints (license_id, fingerprint_hash, device_info)
          VALUES (${licenseRow.id}, ${fingerprintHash}, ${JSON.stringify(request.deviceInfo || {})})
        `;
      }
    }

    // Update license validation stats
    await licenseDB.exec`
      UPDATE licenses 
      SET last_validated_at = NOW(), validation_count = validation_count + 1, updated_at = NOW()
      WHERE id = ${licenseRow.id}
    `;

    // Log successful validation
    await logValidation(licenseRow.id, request, 'success', 'License validated successfully');

    return {
      valid: true,
      license: {
        id: licenseRow.id,
        licenseKey: licenseRow.license_key,
        applicationId: licenseRow.application_id,
        planId: licenseRow.plan_id,
        customerEmail: licenseRow.customer_email,
        customerName: licenseRow.customer_name,
        status: licenseRow.status,
        issuedAt: licenseRow.issued_at,
        expiresAt: licenseRow.expires_at,
        lastValidatedAt: licenseRow.last_validated_at,
        validationCount: licenseRow.validation_count,
        metadata: licenseRow.metadata,
        createdAt: licenseRow.created_at,
        updatedAt: licenseRow.updated_at
      } as License,
      features: licenseRow.features,
      expiresAt: licenseRow.expires_at
    };

  } catch (error) {
    console.error('License validation error:', error);
    return {
      valid: false,
      error: 'Internal validation error',
      errorCode: 'INTERNAL_ERROR'
    };
  }
}

async function logValidation(
  licenseId: number | null, 
  request: ValidationRequest, 
  result: string, 
  details: string
): Promise<void> {
  try {
    const fingerprintHash = request.fingerprint ? hashFingerprint(request.fingerprint) : null;
    
    await licenseDB.exec`
      INSERT INTO license_validations (
        license_id, domain, fingerprint_hash, validation_result, metadata
      ) VALUES (
        ${licenseId}, 
        ${request.domain || null}, 
        ${fingerprintHash}, 
        ${result}, 
        ${JSON.stringify({ details, timestamp: new Date().toISOString() })}
      )
    `;
  } catch (error) {
    console.error('Failed to log validation:', error);
  }
}
