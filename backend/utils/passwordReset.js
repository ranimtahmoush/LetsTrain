const crypto = require('crypto');

function generateResetPasswordToken() {
  return crypto.randomBytes(32).toString('hex');
}

function buildResetUrl(token, role) {
  const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
  const safeRole = role === 'trainer' ? 'trainer' : 'client';
  return `${frontendBase}/reset-password?token=${token}&role=${safeRole}`;
}

async function sendPasswordResetEmail({ to, name, token, role }) {
  let nodemailer;
  try {
    nodemailer = require('nodemailer');
  } catch (_err) {
    throw new Error('Email service is not configured. Install nodemailer in backend dependencies.');
  }

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !port || !user || !pass || !from) {
    throw new Error('SMTP settings are missing. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const resetUrl = buildResetUrl(token, role);
  const signInUrl = role === 'trainer'
    ? `${process.env.FRONTEND_URL || 'http://localhost:3000'}/trainer-portal-register`
    : `${process.env.FRONTEND_URL || 'http://localhost:3000'}/login`;

  const subject = 'Reset your LetsTrain password';
  const text = [
    `Hi ${name || 'there'},`,
    '',
    'We received a request to reset your LetsTrain password.',
    'Open this link to choose a new password:',
    resetUrl,
    '',
    'This link expires in 1 hour.',
    '',
    `After resetting: ${signInUrl}`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2>Reset your LetsTrain password</h2>
      <p>Hi ${name || 'there'},</p>
      <p>We received a request to reset your password. Click the button below:</p>
      <p>
        <a href="${resetUrl}" style="display:inline-block;padding:10px 16px;background:#e53935;color:#fff;text-decoration:none;border-radius:6px;">
          Reset Password
        </a>
      </p>
      <p>Or copy and open this link:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>This link expires in 1 hour.</p>
    </div>
  `;

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
}

module.exports = {
  generateResetPasswordToken,
  sendPasswordResetEmail,
};
