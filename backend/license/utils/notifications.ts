interface ExpirationNotificationData {
  licenseId: number;
  customerEmail: string;
  customerName?: string | null;
  licenseKey: string;
  applicationName: string;
  planName: string;
  expiresAt: Date;
  daysBeforeExpiration: number;
}

export async function sendExpirationNotification(data: ExpirationNotificationData): Promise<void> {
  // In a real implementation, you would integrate with an email service like:
  // - SendGrid
  // - AWS SES
  // - Mailgun
  // - Resend
  // - etc.
  
  const subject = getNotificationSubject(data.daysBeforeExpiration, data.applicationName);
  const body = getNotificationBody(data);
  
  // For now, we'll just log the notification
  // Replace this with actual email sending logic
  console.log(`
=== LICENSE EXPIRATION NOTIFICATION ===
To: ${data.customerEmail}
Subject: ${subject}

${body}
=======================================
  `);
  
  // Example integration with a hypothetical email service:
  /*
  await emailService.send({
    to: data.customerEmail,
    subject: subject,
    html: body,
    from: 'noreply@yourdomain.com'
  });
  */
}

function getNotificationSubject(daysBeforeExpiration: number, applicationName: string): string {
  if (daysBeforeExpiration === 1) {
    return `⚠️ Your ${applicationName} license expires tomorrow`;
  } else if (daysBeforeExpiration === 7) {
    return `📅 Your ${applicationName} license expires in 1 week`;
  } else {
    return `🔔 Your ${applicationName} license expires in ${daysBeforeExpiration} days`;
  }
}

function getNotificationBody(data: ExpirationNotificationData): string {
  const customerName = data.customerName || 'Valued Customer';
  const expirationDate = data.expiresAt.toLocaleDateString();
  
  let urgencyMessage = '';
  if (data.daysBeforeExpiration === 1) {
    urgencyMessage = 'Your license expires tomorrow! Please renew immediately to avoid service interruption.';
  } else if (data.daysBeforeExpiration === 7) {
    urgencyMessage = 'Your license expires in 1 week. We recommend renewing soon to ensure uninterrupted service.';
  } else {
    urgencyMessage = `Your license expires in ${data.daysBeforeExpiration} days. Consider renewing to avoid any service disruption.`;
  }

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>License Expiration Notice</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
    .alert { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .details { background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .button { display: inline-block; background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>License Expiration Notice</h1>
    </div>
    
    <p>Dear ${customerName},</p>
    
    <div class="alert">
      <strong>⚠️ Important:</strong> ${urgencyMessage}
    </div>
    
    <div class="details">
      <h3>License Details:</h3>
      <ul>
        <li><strong>Application:</strong> ${data.applicationName}</li>
        <li><strong>Plan:</strong> ${data.planName}</li>
        <li><strong>License Key:</strong> ${data.licenseKey}</li>
        <li><strong>Expiration Date:</strong> ${expirationDate}</li>
      </ul>
    </div>
    
    <p>To continue using ${data.applicationName} without interruption, please renew your license before the expiration date.</p>
    
    <a href="#" class="button">Renew License</a>
    
    <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
    
    <div class="footer">
      <p>This is an automated notification from LicenseGuard. Please do not reply to this email.</p>
      <p>If you believe you received this email in error, please contact support.</p>
    </div>
  </div>
</body>
</html>
  `;
}
