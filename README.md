# LicenseGuard - Comprehensive Licensing System Platform

A robust licensing platform built with Encore.ts and React that provides comprehensive license management, anti-piracy protection, subscription management, and offline payment processing for software applications across web and mobile platforms.

## Features

### Core Functionality
- **License Management**: Create, edit, suspend, ban, and delete licenses with customizable parameters
- **Anti-Piracy Protection**: Device fingerprinting, domain validation, and tamper detection
- **Subscription Management**: Monthly/yearly billing cycles with automatic renewals
- **Offline Payment Processing**: Manual payment verification system with admin approval workflow
- **Real-time Analytics**: Comprehensive dashboard with usage statistics and validation metrics

### Security Features
- **License Validation**: Secure API endpoints for real-time license verification
- **Device Limits**: Enforce maximum device counts per license
- **Domain Restrictions**: Web application domain validation
- **Audit Logging**: Complete audit trail of all licensing activities
- **Encrypted Communication**: Secure API communication with signature verification

### Payment System
- **Offline Payment Requests**: Customers can submit payment details for manual verification
- **Payment Verification**: Admin interface for approving/rejecting payment requests
- **Multiple Payment Types**: Support for one-time purchases, monthly/yearly subscriptions, and renewals
- **Payment Documentation**: Screenshot uploads and detailed payment information
- **Automatic Expiration**: Payment requests expire after 7 days if not processed

### Admin Dashboard
- **Applications Management**: Register and manage applications with unique API keys
- **License Plans**: Create flexible licensing plans with different features and pricing
- **License Oversight**: Monitor all licenses with filtering and status management
- **Payment Management**: Review and process offline payment requests
- **Analytics Dashboard**: Real-time metrics and validation statistics

## Architecture

### Backend Services
- **License Service**: Core licensing functionality built with Encore.ts
- **Payment Processing**: Offline payment request handling and verification
- **SQL Database**: PostgreSQL for persistent data storage
- **Validation Engine**: Real-time license verification with anti-piracy checks
- **Analytics Engine**: Usage tracking and reporting
- **Cron Jobs**: Automated license expiration checks and payment request cleanup

### Frontend Dashboard
- **React Application**: Modern admin interface built with React and TypeScript
- **Payment Management**: Interface for processing offline payment requests
- **Customer Portal**: Self-service portal for customers to view and renew licenses
- **Purchase Interface**: Customer-facing payment submission form
- **Tailwind CSS**: Responsive design with consistent styling
- **shadcn/ui Components**: Professional UI component library
- **Real-time Updates**: Live data updates using React Query

## API Endpoints

### License Validation
- `POST /license/validate` - Validate license keys with device fingerprinting

### License Management
- `POST /licenses` - Create new licenses
- `GET /licenses` - List licenses with filtering
- `PUT /licenses/:id/status` - Update license status (suspend/ban/activate)
- `DELETE /licenses/:id` - Delete licenses
- `POST /licenses/:id/renew` - Renew licenses with various options
- `GET /licenses/:id/renewal-options` - Get available renewal options

### Application Management
- `POST /applications` - Register new applications
- `GET /applications` - List all applications

### Plan Management
- `POST /plans` - Create license plans
- `GET /plans` - List all plans

### Offline Payment Processing
- `POST /offline-payments` - Submit payment request
- `GET /offline-payments` - List payment requests (admin)
- `POST /offline-payments/:id/approve` - Approve payment request
- `POST /offline-payments/:id/reject` - Reject payment request
- `GET /payment-verification-logs` - Get payment verification history

### Customer Portal
- `GET /customer/licenses` - Get customer licenses by email

### Analytics
- `GET /analytics` - Get comprehensive analytics data

## Database Schema

### Core Tables
- **applications**: Application registration and API keys
- **license_plans**: License plan definitions with pricing
- **licenses**: Individual license records
- **device_fingerprints**: Device tracking for anti-piracy
- **license_validations**: Validation logs and audit trail
- **subscriptions**: Subscription management
- **audit_logs**: Complete audit trail

### Payment Tables
- **offline_payment_requests**: Payment requests submitted by customers
- **payment_verification_logs**: Payment processing history and admin actions

### Notification Tables
- **license_notifications**: Sent notification tracking
- **notification_settings**: Configurable notification preferences

## Offline Payment Workflow

### Customer Submission
1. Customer selects a license plan and payment type
2. Provides payment details, phone number, and optional screenshot
3. System creates payment request with 7-day expiration
4. Customer receives confirmation of submission

### Admin Verification
1. Admin reviews payment request in dashboard
2. Verifies payment details and screenshot
3. Approves or rejects the payment with notes
4. System automatically processes license creation/renewal on approval

### Automatic Processing
- **One-time Purchase**: Creates new license or extends existing one
- **Subscription**: Creates/updates subscription and extends license
- **Renewal**: Extends existing license duration
- **Expiration**: Automatically expires unprocessed requests after 7 days

## Security Implementation

### Anti-Piracy Measures
1. **Device Fingerprinting**: Unique device identification
2. **Domain Validation**: Restrict web applications to specific domains
3. **License Key Encryption**: Secure license key generation
4. **Validation Limits**: Rate limiting and abuse detection
5. **Tamper Detection**: Detect unauthorized modifications

### Payment Security
- **Request Expiration**: Automatic cleanup of old payment requests
- **Admin Verification**: Manual approval process for all payments
- **Audit Trail**: Complete logging of all payment actions
- **Secure File Handling**: Safe screenshot upload and storage

### Authentication & Authorization
- Application-level API keys for secure communication
- Signature-based request verification
- IP-based access controls
- Audit logging for all operations

## Integration Guide

### Web Applications
```javascript
// Validate license on application startup
const response = await fetch('/api/license/validate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    licenseKey: 'YOUR_LICENSE_KEY',
    appKey: 'YOUR_APP_KEY',
    domain: window.location.hostname,
    fingerprint: generateDeviceFingerprint()
  })
});
```

### Mobile Applications
```javascript
// Validate license with device fingerprinting
const validation = await validateLicense({
  licenseKey: storedLicenseKey,
  appKey: APP_KEY,
  fingerprint: await getDeviceFingerprint(),
  deviceInfo: {
    platform: Platform.OS,
    version: DeviceInfo.getVersion(),
    deviceId: await DeviceInfo.getUniqueId()
  }
});
```

### Customer Payment Integration
```javascript
// Submit offline payment request
const paymentRequest = await fetch('/api/offline-payments', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    planId: selectedPlan.id,
    paymentType: 'one_time',
    amount: planPrice,
    customerPhone: '+1234567890',
    paymentText: 'Bank transfer confirmation #12345',
    customerEmail: 'customer@example.com'
  })
});
```

## Deployment

The platform is designed for cloud deployment with:
- Automatic scaling capabilities
- Database migrations
- Environment-based configuration
- Health monitoring
- Backup and disaster recovery
- Automated cron jobs for maintenance

## Usage Analytics

Track comprehensive metrics including:
- License validation frequency
- Device usage patterns
- Geographic distribution
- Feature usage statistics
- Subscription conversion rates
- Anti-piracy detection events
- Payment processing statistics
- Customer renewal patterns

## Compliance & Audit

- Complete audit trail of all operations
- Payment verification logs
- GDPR-compliant data handling
- Configurable data retention policies
- Export capabilities for compliance reporting
- Real-time monitoring and alerting
- Secure payment data handling

## Customer Experience

### Self-Service Portal
- View all licenses associated with email
- Check license status and expiration
- Renew licenses with multiple options
- Track payment request status

### Payment Submission
- User-friendly payment form
- Multiple payment type support
- Screenshot upload capability
- Real-time status updates
- Clear instructions and expectations

### Admin Efficiency
- Streamlined payment verification workflow
- Bulk operations support
- Comprehensive filtering and search
- Automated license processing
- Detailed audit trails
