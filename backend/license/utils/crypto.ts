import { createHash, randomBytes, createHmac } from 'crypto';

export function generateLicenseKey(): string {
  const timestamp = Date.now().toString(36);
  const random = randomBytes(16).toString('hex');
  return `${timestamp}-${random}`.toUpperCase();
}

export function generateAppKey(): string {
  return randomBytes(16).toString('hex');
}

export function generateAppSecret(): string {
  return randomBytes(32).toString('hex');
}

export function hashFingerprint(fingerprint: string): string {
  return createHash('sha256').update(fingerprint).digest('hex');
}

export function createSignature(data: string, secret: string): string {
  return createHmac('sha256', secret).update(data).digest('hex');
}

export function verifySignature(data: string, signature: string, secret: string): boolean {
  const expectedSignature = createSignature(data, secret);
  return signature === expectedSignature;
}

export function generateDeviceFingerprint(deviceInfo: Record<string, any>): string {
  const fingerprintData = JSON.stringify(deviceInfo);
  return createHash('sha256').update(fingerprintData).digest('hex');
}
