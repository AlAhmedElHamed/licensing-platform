import { api } from "encore.dev/api";
import { CronJob } from "encore.dev/cron";
import { licenseDB } from "./db";
import { sendExpirationNotification } from "./utils/notifications";

// API endpoint for checking expiring licenses
export const checkExpiringLicensesHandler = api<void, { success: boolean; message: string }>(
  { expose: false, method: "POST", path: "/internal/check-expiring-licenses" },
  async () => {
    console.log("Starting license expiration check...");
    
    // Get notification periods from configuration (30, 7, 1 days)
    const notificationPeriods = [30, 7, 1];
    
    for (const days of notificationPeriods) {
      await checkAndNotifyExpiringLicenses(days);
    }
    
    console.log("License expiration check completed");
    
    return {
      success: true,
      message: "License expiration check completed successfully"
    };
  }
);

// Check for expiring licenses daily at 9 AM UTC
const checkExpiringLicenses = new CronJob("check-expiring-licenses", {
  title: "Check for expiring licenses",
  schedule: "0 9 * * *", // Daily at 9 AM UTC
  endpoint: checkExpiringLicensesHandler
});

async function checkAndNotifyExpiringLicenses(daysBeforeExpiration: number): Promise<void> {
  try {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysBeforeExpiration);
    
    // Find licenses expiring on the target date that haven't been notified yet
    const expiringLicenses = await licenseDB.queryAll<{
      id: number;
      license_key: string;
      customer_email: string;
      customer_name: string | null;
      expires_at: Date;
      application_name: string;
      plan_name: string;
    }>`
      SELECT 
        l.id,
        l.license_key,
        l.customer_email,
        l.customer_name,
        l.expires_at,
        a.name as application_name,
        lp.name as plan_name
      FROM licenses l
      JOIN applications a ON l.application_id = a.id
      JOIN license_plans lp ON l.plan_id = lp.id
      WHERE l.status = 'active'
        AND l.expires_at IS NOT NULL
        AND DATE(l.expires_at) = DATE(${targetDate})
        AND NOT EXISTS (
          SELECT 1 FROM license_notifications ln
          WHERE ln.license_id = l.id 
            AND ln.notification_type = 'expiration_warning'
            AND ln.days_before_expiration = ${daysBeforeExpiration}
        )
    `;

    console.log(`Found ${expiringLicenses.length} licenses expiring in ${daysBeforeExpiration} days`);

    for (const license of expiringLicenses) {
      try {
        // Send notification
        await sendExpirationNotification({
          licenseId: license.id,
          customerEmail: license.customer_email,
          customerName: license.customer_name,
          licenseKey: license.license_key,
          applicationName: license.application_name,
          planName: license.plan_name,
          expiresAt: license.expires_at,
          daysBeforeExpiration
        });

        // Record that notification was sent
        await licenseDB.exec`
          INSERT INTO license_notifications (
            license_id, notification_type, days_before_expiration, 
            recipient_email, sent_at, metadata
          ) VALUES (
            ${license.id}, 
            'expiration_warning', 
            ${daysBeforeExpiration},
            ${license.customer_email},
            NOW(),
            ${JSON.stringify({
              application_name: license.application_name,
              plan_name: license.plan_name,
              expires_at: license.expires_at
            })}
          )
        `;

        console.log(`Sent expiration notification for license ${license.license_key} (${daysBeforeExpiration} days)`);
      } catch (error) {
        console.error(`Failed to send notification for license ${license.license_key}:`, error);
        
        // Log the failed notification attempt
        await licenseDB.exec`
          INSERT INTO license_notifications (
            license_id, notification_type, days_before_expiration, 
            recipient_email, sent_at, status, error_message
          ) VALUES (
            ${license.id}, 
            'expiration_warning', 
            ${daysBeforeExpiration},
            ${license.customer_email},
            NOW(),
            'failed',
            ${error instanceof Error ? error.message : 'Unknown error'}
          )
        `;
      }
    }
  } catch (error) {
    console.error(`Error checking licenses expiring in ${daysBeforeExpiration} days:`, error);
  }
}

export { checkExpiringLicenses };
