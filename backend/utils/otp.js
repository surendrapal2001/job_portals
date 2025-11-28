const nodemailer = require('nodemailer');

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP via email
const sendOTP = async (email, otp) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  const mailOptions = {
    from: process.env.SMTP_USER,
    to: email,
    subject: 'Email Verification OTP',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Email Verification</h2>
        <p>Your OTP for email verification is:</p>
        <h1 style="color: #4CAF50; font-size: 32px; letter-spacing: 5px;">${otp}</h1>
        <p>This OTP will expire in 10 minutes.</p>
        <p>If you didn't request this, please ignore this email.</p>
      </div>
    `
  };

  try {
    // If SMTP is not configured, log OTP to console for development
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('========================================');
      console.log('OTP EMAIL NOT CONFIGURED');
      console.log('For development, OTP is:', otp);
      console.log('Email:', email);
      console.log('========================================');
      return true; // Return true so registration can continue
    }
    
    await transporter.sendMail(mailOptions);
    console.log(`OTP sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending OTP:', error);
    // For development, if email fails, still log OTP
    console.log('========================================');
    console.log('OTP EMAIL FAILED - Using fallback');
    console.log('OTP for', email, 'is:', otp);
    console.log('========================================');
    return true; // Return true so registration can continue even if email fails
  }
};

module.exports = { generateOTP, sendOTP };

