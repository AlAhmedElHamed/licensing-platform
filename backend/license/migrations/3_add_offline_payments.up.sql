-- Offline payment requests table
CREATE TABLE offline_payment_requests (
  id BIGSERIAL PRIMARY KEY,
  license_id BIGINT REFERENCES licenses(id) ON DELETE CASCADE,
  plan_id BIGINT REFERENCES license_plans(id),
  payment_type VARCHAR(50) NOT NULL CHECK (payment_type IN ('one_time', 'subscription_monthly', 'subscription_yearly', 'renewal')),
  amount DOUBLE PRECISION NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  customer_phone VARCHAR(20) NOT NULL,
  payment_text TEXT NOT NULL,
  payment_screenshot_url TEXT,
  customer_note TEXT,
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired')),
  admin_notes TEXT,
  approved_by VARCHAR(255),
  approved_at TIMESTAMP WITH TIME ZONE,
  rejected_by VARCHAR(255),
  rejected_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payment verification logs
CREATE TABLE payment_verification_logs (
  id BIGSERIAL PRIMARY KEY,
  payment_request_id BIGINT REFERENCES offline_payment_requests(id) ON DELETE CASCADE,
  action VARCHAR(50) NOT NULL CHECK (action IN ('submitted', 'approved', 'rejected', 'expired')),
  performed_by VARCHAR(255),
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_offline_payment_requests_status ON offline_payment_requests(status);
CREATE INDEX idx_offline_payment_requests_created_at ON offline_payment_requests(created_at);
CREATE INDEX idx_offline_payment_requests_license_id ON offline_payment_requests(license_id);
CREATE INDEX idx_payment_verification_logs_payment_request_id ON payment_verification_logs(payment_request_id);
CREATE INDEX idx_payment_verification_logs_created_at ON payment_verification_logs(created_at);
