import { api } from "encore.dev/api";
import { CronJob } from "encore.dev/cron";
import { licenseDB } from "./db";

// API endpoint for expiring payment requests
export const expirePaymentRequestsHandler = api<void, { success: boolean; message: string; expiredCount: number }>(
  { expose: false, method: "POST", path: "/internal/expire-payment-requests" },
  async () => {
    console.log("Starting payment request expiration check...");
    
    // Find expired payment requests
    const expiredRequests = await licenseDB.queryAll<{ id: number; customer_phone: string }>`
      SELECT id, customer_phone
      FROM offline_payment_requests 
      WHERE status = 'pending' AND expires_at < NOW()
    `;

    let expiredCount = 0;

    for (const request of expiredRequests) {
      try {
        // Update status to expired
        await licenseDB.exec`
          UPDATE offline_payment_requests 
          SET status = 'expired', updated_at = NOW()
          WHERE id = ${request.id}
        `;

        // Log the expiration
        await licenseDB.exec`
          INSERT INTO payment_verification_logs (payment_request_id, action, notes, metadata)
          VALUES (
            ${request.id}, 
            'expired', 
            'Payment request expired automatically',
            ${JSON.stringify({ expired_at: new Date().toISOString() })}
          )
        `;

        expiredCount++;
        console.log(`Expired payment request ${request.id} for customer ${request.customer_phone}`);
      } catch (error) {
        console.error(`Failed to expire payment request ${request.id}:`, error);
      }
    }
    
    console.log(`Payment request expiration check completed. Expired ${expiredCount} requests.`);
    
    return {
      success: true,
      message: `Payment request expiration check completed successfully. Expired ${expiredCount} requests.`,
      expiredCount
    };
  }
);

// Check for expired payment requests daily at 2 AM UTC
const expirePaymentRequests = new CronJob("expire-payment-requests", {
  title: "Expire old payment requests",
  schedule: "0 2 * * *", // Daily at 2 AM UTC
  endpoint: expirePaymentRequestsHandler
});

export { expirePaymentRequests };
