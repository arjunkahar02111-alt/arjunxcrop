import nodemailer from 'nodemailer';
import { CONFIG, hasSmtp } from './config.js';
import { formatInr } from './catalog.js';

let transporter = null;

function getTransporter() {
  if (!hasSmtp()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: CONFIG.smtp.host,
      port: CONFIG.smtp.port,
      secure: CONFIG.smtp.secure,
      auth: {
        user: CONFIG.smtp.user,
        pass: CONFIG.smtp.pass,
      },
    });
  }
  return transporter;
}

export async function sendOrderReceiptEmail({ to, name, order }) {
  const mailer = getTransporter();
  const licenseLines = order.licenses
    .map((lic) => `- ${lic.productName} (${lic.planLabel}): ${lic.key}`)
    .join('\n');

  if (!mailer) {
    console.log(`[mail:dev] Order receipt for ${to} (${order.orderNumber}):\n${licenseLines}`);
    return { sent: false, reason: 'smtp_not_configured' };
  }

  const text = [
    `Hi ${name},`,
    '',
    `Thank you for your order with ArjunXCorporation!`,
    `Order ID: ${order.orderNumber}`,
    `Total: ${formatInr(order.totalInr)}`,
    '',
    'Your issued license keys:',
    licenseLines,
    '',
    `View anytime in your dashboard: ${CONFIG.appBaseUrl}/dashboard`,
    '',
    'Need help? Join Discord: https://discord.gg/8JU9tYx7mN',
  ].join('\n');

  await mailer.sendMail({
    from: CONFIG.smtp.from,
    to,
    subject: `Order Confirmed — ${order.orderNumber} | ArjunXCorporation`,
    text,
  });
  return { sent: true };
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const mailer = getTransporter();
  if (!mailer) {
    console.log(`[mail:dev] Password reset link for ${to}: ${resetUrl}`);
    return { sent: false, reason: 'smtp_not_configured' };
  }

  await mailer.sendMail({
    from: CONFIG.smtp.from,
    to,
    subject: 'Reset Your Password | ArjunXCorporation',
    text: [
      `Hi ${name},`,
      '',
      'We received a request to reset your ArjunXCorporation password.',
      `Reset link (valid for 1 hour): ${resetUrl}`,
      '',
      'If you did not request this, you can safely ignore this email.',
    ].join('\n'),
  });
  return { sent: true };
}
