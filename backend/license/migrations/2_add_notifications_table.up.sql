-- License notifications table for tracking sent notifications
CREATE TABLE license_notifications (
  id BIGSERIAL PRIMARY KEY,
  license_id BIGINT REFERENCES licenses(id) ON DELETE CASCADE,
  notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN ('expiration_warning', 'expired', 'renewal_reminder')),
  days_before_expiration INTEGER, -- NULL for post-expiration notifications
  recipient_email VARCHAR(255) NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'pending')),
  error_message TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notification settings table for configurable notification periods
CREATE TABLE notification_settings (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT REFERENCES applications(id) ON DELETE CASCADE,
  notification_type VARCHAR(50) NOT NULL,
  days_before_expiration INTEGER NOT NULL,
  is_enabled BOOLEAN DEFAULT true,
  email_template TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(application_id, notification_type, days_before_expiration)
);

-- Indexes for performance
CREATE INDEX idx_license_notifications_license_id ON license_notifications(license_id);
CREATE INDEX idx_license_notifications_type_days ON license_notifications(notification_type, days_before_expiration);
CREATE INDEX idx_license_notifications_sent_at ON license_notifications(sent_at);
CREATE INDEX idx_notification_settings_application_id ON notification_settings(application_id);

-- Insert default notification settings for existing applications
INSERT INTO notification_settings (application_id, notification_type, days_before_expiration)
SELECT 
  a.id,
  'expiration_warning',
  days.days
FROM applications a
CROSS JOIN (VALUES (30), (7), (1)) AS days(days);
