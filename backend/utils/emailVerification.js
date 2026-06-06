const crypto = require('crypto');

function generateVerificationToken() {
  return crypto.randomBytes(32).toString('hex');
}

function buildVerifyUrl(token) {
  const apiBase = process.env.API_BASE_URL || 'http://localhost:5000';
  return `${apiBase}/api/auth/verify-email?token=${token}`;
}

async function sendVerificationEmail({ to, name, token }) {
  let nodemailer;
  try {
    nodemailer = require('nodemailer');
  } catch (err) {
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

  const verifyUrl = buildVerifyUrl(token);

  const subject = 'Verify your LetsTrain email';
  const text = [
    `Hi ${name || 'there'},`,
    '',
    'Please verify your email address for LetsTrain by opening this link:',
    verifyUrl,
    '',
    'This link expires in 24 hours.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2>Verify your LetsTrain email</h2>
      <p>Hi ${name || 'there'},</p>
      <p>Please verify your email address by clicking the button below:</p>
      <p>
        <a href="${verifyUrl}" style="display:inline-block;padding:10px 16px;background:#e53935;color:#fff;text-decoration:none;border-radius:6px;">
          Verify Email
        </a>
      </p>
      <p>Or copy and open this link:</p>
      <p><a href="${verifyUrl}">${verifyUrl}</a></p>
      <p>This link expires in 24 hours.</p>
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
  generateVerificationToken,
  sendVerificationEmail,
};

