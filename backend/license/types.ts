export interface Application {
  id: number;
  name: string;
  description?: string;
  appKey: string;
  appSecret: string;
  platform: 'web' | 'mobile' | 'desktop';
  allowedDomains?: string[];
  packageName?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LicensePlan {
  id: number;
  name: string;
  description?: string;
  durationDays?: number;
  maxDevices: number;
  maxUsers: number;
  features: Record<string, any>;
  priceMonthly?: number;
  priceYearly?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface License {
  id: number;
  licenseKey: string;
  applicationId: number;
  planId: number;
  customerEmail: string;
  customerName?: string;
  status: 'active' | 'suspended' | 'expired' | 'banned';
  issuedAt: Date;
  expiresAt?: Date;
  lastValidatedAt?: Date;
  validationCount: number;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeviceFingerprint {
  id: number;
  licenseId: number;
  fingerprintHash: string;
  deviceInfo: Record<string, any>;
  firstSeenAt: Date;
  lastSeenAt: Date;
  isBlocked: boolean;
}

export interface LicenseValidation {
  id: number;
  licenseId: number;
  ipAddress?: string;
  userAgent?: string;
  domain?: string;
  fingerprintHash?: string;
  validationResult: 'success' | 'expired' | 'suspended' | 'banned' | 'invalid' | 'device_limit_exceeded';
  validatedAt: Date;
  metadata: Record<string, any>;
}

export interface Subscription {
  id: number;
  licenseId: number;
  planId: number;
  status: 'active' | 'cancelled' | 'past_due' | 'unpaid';
  billingCycle: 'monthly' | 'yearly';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  nextBillingDate?: Date;
  paymentMethodId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OfflinePaymentRequest {
  id: number;
  licenseId?: number;
  planId: number;
  paymentType: 'one_time' | 'subscription_monthly' | 'subscription_yearly' | 'renewal';
  amount: number;
  currency: string;
  customerPhone: string;
  paymentText: string;
  paymentScreenshotUrl?: string;
  customerNote?: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  adminNotes?: string;
  approvedBy?: string;
  approvedAt?: Date;
  rejectedBy?: string;
  rejectedAt?: Date;
  rejectionReason?: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentVerificationLog {
  id: number;
  paymentRequestId: number;
  action: 'submitted' | 'approved' | 'rejected' | 'expired';
  performedBy?: string;
  notes?: string;
  metadata: Record<string, any>;
  createdAt: Date;
}

export interface ValidationRequest {
  licenseKey: string;
  appKey: string;
  domain?: string;
  fingerprint?: string;
  deviceInfo?: Record<string, any>;
}

export interface ValidationResponse {
  valid: boolean;
  license?: License;
  plan?: LicensePlan;
  features?: Record<string, any>;
  expiresAt?: Date;
  error?: string;
  errorCode?: string;
}
