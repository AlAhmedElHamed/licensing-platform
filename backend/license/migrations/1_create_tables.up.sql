-- Applications table
CREATE TABLE applications (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  app_key VARCHAR(255) UNIQUE NOT NULL,
  app_secret VARCHAR(255) NOT NULL,
  platform VARCHAR(50) NOT NULL CHECK (platform IN ('web', 'mobile', 'desktop')),
  allowed_domains TEXT[], -- For web applications
  package_name VARCHAR(255), -- For mobile applications
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- License types/plans table
CREATE TABLE license_plans (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  duration_days INTEGER, -- NULL for lifetime licenses
  max_devices INTEGER DEFAULT 1,
  max_users INTEGER DEFAULT 1,
  features JSONB DEFAULT '{}',
  price_monthly DOUBLE PRECISION,
  price_yearly DOUBLE PRECISION,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Licenses table
CREATE TABLE licenses (
  id BIGSERIAL PRIMARY KEY,
  license_key VARCHAR(255) UNIQUE NOT NULL,
  application_id BIGINT REFERENCES applications(id) ON DELETE CASCADE,
  plan_id BIGINT REFERENCES license_plans(id),
  customer_email VARCHAR(255) NOT NULL,
  customer_name VARCHAR(255),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'expired', 'banned')),
  issued_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  last_validated_at TIMESTAMP WITH TIME ZONE,
  validation_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Device fingerprints for anti-piracy
CREATE TABLE device_fingerprints (
  id BIGSERIAL PRIMARY KEY,
  license_id BIGINT REFERENCES licenses(id) ON DELETE CASCADE,
  fingerprint_hash VARCHAR(255) NOT NULL,
  device_info JSONB DEFAULT '{}',
  first_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_blocked BOOLEAN DEFAULT false,
  UNIQUE(license_id, fingerprint_hash)
);

-- License validation logs
CREATE TABLE license_validations (
  id BIGSERIAL PRIMARY KEY,
  license_id BIGINT REFERENCES licenses(id) ON DELETE CASCADE,
  ip_address INET,
  user_agent TEXT,
  domain VARCHAR(255),
  fingerprint_hash VARCHAR(255),
  validation_result VARCHAR(50) NOT NULL CHECK (validation_result IN ('success', 'expired', 'suspended', 'banned', 'invalid', 'device_limit_exceeded')),
  validated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- Subscriptions table
CREATE TABLE subscriptions (
  id BIGSERIAL PRIMARY KEY,
  license_id BIGINT REFERENCES licenses(id) ON DELETE CASCADE,
  plan_id BIGINT REFERENCES license_plans(id),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'past_due', 'unpaid')),
  billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
  current_period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  current_period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  next_billing_date TIMESTAMP WITH TIME ZONE,
  payment_method_id VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit logs
CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  entity_type VARCHAR(50) NOT NULL,
  entity_id BIGINT NOT NULL,
  action VARCHAR(100) NOT NULL,
  old_values JSONB,
  new_values JSONB,
  performed_by VARCHAR(255),
  performed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT
);

-- Indexes for performance
CREATE INDEX idx_licenses_license_key ON licenses(license_key);
CREATE INDEX idx_licenses_application_id ON licenses(application_id);
CREATE INDEX idx_licenses_status ON licenses(status);
CREATE INDEX idx_licenses_expires_at ON licenses(expires_at);
CREATE INDEX idx_device_fingerprints_license_id ON device_fingerprints(license_id);
CREATE INDEX idx_device_fingerprints_hash ON device_fingerprints(fingerprint_hash);
CREATE INDEX idx_license_validations_license_id ON license_validations(license_id);
CREATE INDEX idx_license_validations_validated_at ON license_validations(validated_at);
CREATE INDEX idx_subscriptions_license_id ON subscriptions(license_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
