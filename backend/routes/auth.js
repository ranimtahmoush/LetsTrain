const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { generateVerificationToken, sendVerificationEmail } = require('../utils/emailVerification');
const { generateResetPasswordToken, sendPasswordResetEmail } = require('../utils/passwordReset');

const router = express.Router();

// Email validation regex
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strongPasswordRegex = /^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

// Register
router.post('/register', async (req, res) => {
  const { name, email, password, role, location, phone, profilePicture } = req.body;
  try {
    // Prevent admin registration through this endpoint
    if (role === 'admin') {
      return res.status(403).json({ msg: 'Admin accounts cannot be created through registration' });
    }

    // Validate email format
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ msg: 'Please enter a valid email' });
    }

    // Validate password length
    if (!password || password.length < 4) {
      return res.status(400).json({ msg: 'Password must be at least 4 characters' });
    }

    let user = await User.findOne({ email });
    if (user) {
      if (user.emailVerified === false) {
        user.emailVerificationToken = generateVerificationToken();
        user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await user.save();

        await sendVerificationEmail({
          to: user.email,
          name: user.name,
          token: user.emailVerificationToken,
        });

        return res.status(200).json({ msg: 'Email already exists but is not verified. A new verification email was sent.' });
      }
      return res.status(400).json({ msg: 'Email already exists' });
    }

    user = new User({ name, email, password, role, location, phone, profilePicture, isAdmin: false });
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.emailVerified = false;
    user.emailVerificationToken = generateVerificationToken();
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    await sendVerificationEmail({
      to: user.email,
      name: user.name,
      token: user.emailVerificationToken,
    });

    const payload = { user: { id: user.id, name: user.name, role: user.role, isAdmin: user.isAdmin } };
    jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: 3600 }, (err, token) => {
      if (err) throw err;
      res.json({ token, msg: 'Registration successful. Please verify your email before logging in.' });
    });
  } catch (err) {
    res.status(500).json({ msg: err.message || 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password, role } = req.body;
  try {
    // Validate email format
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ msg: 'Please enter a valid email' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: 'Email does not exist' });

    if (user.emailVerified === false) {
      return res.status(403).json({ msg: 'Please verify your email before logging in. Check your inbox for the verification link.' });
    }

    // If a login role is provided, enforce that the account role matches it.
    // This prevents trainer emails from being used to sign in as client/trainee.
    if (role && user.role !== role) {
      // Keep admin sign-in working from the regular login form.
      if (role === 'client' && user.isAdmin) {
        // Allow admin login even when the client form sends role=client.
      } else {
        if (role === 'client' && user.role === 'trainer') {
          return res.status(403).json({ msg: 'This email is registered as a trainer account and cannot be used to sign in as trainee/client.' });
        }
        return res.status(403).json({ msg: `This email is registered as ${user.role}. Please sign in as ${user.role}.` });
      }
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Wrong password' });

    const payload = { user: { id: user.id, name: user.name, role: user.role, isAdmin: user.isAdmin } };
    jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: 3600 }, (err, token) => {
      if (err) throw err;
      res.json({ token });
    });
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Verify email from verification link
router.get('/verify-email', async (req, res) => {
  const { token } = req.query;
  const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';

  try {
    if (!token) {
      return res.redirect(`${frontendBase}/login?verified=0`);
    }

    const user = await User.findOne({ emailVerificationToken: token });
    if (!user) {
      return res.redirect(`${frontendBase}/login?verified=0`);
    }

    const loginPath = user.role === 'trainer'
      ? `${frontendBase}/trainer-portal-register`
      : `${frontendBase}/login`;

    if (!user.emailVerificationExpires || user.emailVerificationExpires <= new Date()) {
      return res.redirect(`${loginPath}?verified=0`);
    }

    user.emailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    await user.save();

    return res.redirect(`${loginPath}?verified=1`);
  } catch (err) {
    return res.redirect(`${frontendBase}/login?verified=0`);
  }
});

// Resend verification email
router.post('/resend-verification', async (req, res) => {
  const { email } = req.body;
  try {
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ msg: 'Please enter a valid email' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ msg: 'Email does not exist' });
    }

    if (user.emailVerified) {
      return res.status(400).json({ msg: 'This email is already verified.' });
    }

    user.emailVerificationToken = generateVerificationToken();
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    await sendVerificationEmail({
      to: user.email,
      name: user.name,
      token: user.emailVerificationToken,
    });

    return res.json({ msg: 'Verification email sent.' });
  } catch (err) {
    return res.status(500).json({ msg: err.message || 'Server error' });
  }
});

// Forgot password: request password reset link by email
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ msg: 'Please enter a valid email' });
    }

    const user = await User.findOne({ email });
    if (user) {
      user.resetPasswordToken = generateResetPasswordToken();
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        token: user.resetPasswordToken,
        role: user.role,
      });
    }

    return res.json({
      msg: 'If that email exists, a password reset link has been sent.',
    });
  } catch (err) {
    return res.status(500).json({ msg: err.message || 'Server error' });
  }
});

// Reset password by token
router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  try {
    if (!token) {
      return res.status(400).json({ msg: 'Invalid reset token.' });
    }
    if (!password || !strongPasswordRegex.test(password)) {
      return res.status(400).json({ msg: 'Use at least 8 characters with a number and a special character.' });
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ msg: 'Reset link is invalid or expired.' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    const redirectPath = user.role === 'trainer'
      ? '/trainer-portal-register?reset=1'
      : '/login?reset=1';

    return res.json({
      msg: 'Password reset successful.',
      role: user.role,
      redirectPath,
    });
  } catch (err) {
    return res.status(500).json({ msg: 'Server error' });
  }
});

// Get current user profile
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Update user profile (location, etc.)
router.put('/me', auth, async (req, res) => {
  try {
    const { location, profilePicture } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { location, profilePicture },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
