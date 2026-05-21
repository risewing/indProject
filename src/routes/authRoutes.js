const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passport = require('../config/passport');
const { User } = require('../models');
const { authenticateToken, requireRole } = require('../middleware/auth');
const {
  createAccessToken,
  createRefreshToken,
  createRandomToken,
  refreshSecret
} = require('../utils/tokens');
const {
  isValidEmail,
  validateRegisterData,
  validatePasswordChange
} = require('../utils/validators');

const router = express.Router();
const loginAttempts = new Map();
const maxLoginAttempts = 5;
const loginBlockTimeMs = 15 * 60 * 1000;

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    emailVerified: user.emailVerified
  };
}

function isLoginBlocked(email) {
  const attempt = loginAttempts.get(email);
  return attempt && attempt.count >= maxLoginAttempts && attempt.blockedUntil > Date.now();
}

function registerFailedLogin(email) {
  const attempt = loginAttempts.get(email) || { count: 0, blockedUntil: 0 };
  attempt.count += 1;

  if (attempt.count >= maxLoginAttempts) {
    attempt.blockedUntil = Date.now() + loginBlockTimeMs;
  }

  loginAttempts.set(email, attempt);
}

function resetFailedLogin(email) {
  loginAttempts.delete(email);
}

router.post('/register', async (req, res, next) => {
  try {
    const validationError = validateRegisterData(req.body);

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const { name, email, password } = req.body;
    const role = req.body.role === 'admin' ? 'admin' : 'user';
    const existingUser = await User.findOne({ where: { email } });

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const emailVerificationToken = createRandomToken();
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      emailVerificationToken
    });

    return res.status(201).json({
      message: 'User registered',
      user: publicUser(user),
      emailVerificationToken
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Invalid email' });
    }

    if (isLoginBlocked(email)) {
      return res.status(429).json({ message: 'Too many login attempts. Try again later' });
    }

    const user = await User.findOne({ where: { email } });

    if (!user || !user.passwordHash) {
      registerFailedLogin(email);
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      registerFailedLogin(email);
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    resetFailedLogin(email);

    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);
    user.refreshToken = refreshToken;
    await user.save();

    return res.json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: publicUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ message: 'Refresh token is required' });
    }

    const decoded = jwt.verify(refreshToken, refreshSecret);
    const user = await User.findByPk(decoded.id);

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const accessToken = createAccessToken(user);
    return res.json({ accessToken });
  } catch (error) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
});

router.post('/logout', authenticateToken, async (req, res, next) => {
  try {
    req.user.refreshToken = null;
    await req.user.save();
    return res.json({ message: 'Logout successful' });
  } catch (error) {
    return next(error);
  }
});

router.get('/profile', authenticateToken, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.put('/profile', authenticateToken, async (req, res, next) => {
  try {
    const { name, email } = req.body;

    if (email && !isValidEmail(email)) {
      return res.status(400).json({ message: 'Invalid email' });
    }

    if (email && email !== req.user.email) {
      const existingUser = await User.findOne({ where: { email } });

      if (existingUser) {
        return res.status(400).json({ message: 'Email already exists' });
      }

      req.user.email = email;
      req.user.emailVerified = false;
      req.user.emailVerificationToken = createRandomToken();
    }

    if (name) {
      req.user.name = name;
    }

    await req.user.save();
    return res.json({ message: 'Profile updated', user: publicUser(req.user) });
  } catch (error) {
    return next(error);
  }
});

router.patch('/change-password', authenticateToken, async (req, res, next) => {
  try {
    const validationError = validatePasswordChange(req.body);

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    if (!req.user.passwordHash) {
      return res.status(400).json({ message: 'Password is not set for this account' });
    }

    const passwordMatches = await bcrypt.compare(req.body.oldPassword, req.user.passwordHash);

    if (!passwordMatches) {
      return res.status(400).json({ message: 'Old password is incorrect' });
    }

    req.user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    req.user.refreshToken = null;
    await req.user.save();

    return res.json({ message: 'Password changed' });
  } catch (error) {
    return next(error);
  }
});

router.delete('/users/:id', authenticateToken, async (req, res, next) => {
  try {
    const requestedId = Number(req.params.id);

    if (req.user.role !== 'admin' && req.user.id !== requestedId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const user = await User.findByPk(requestedId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await user.destroy();
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.resetPasswordToken = createRandomToken();
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    return res.json({
      message: 'Password reset token created',
      resetPasswordToken: user.resetPasswordToken
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password, confirmPassword } = req.body;

    if (!token || !password || !confirmPassword) {
      return res.status(400).json({ message: 'Token and password fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must contain at least 6 characters' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Password confirmation does not match' });
    }

    const user = await User.findOne({ where: { resetPasswordToken: token } });

    if (!user || !user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    user.refreshToken = null;
    await user.save();

    return res.json({ message: 'Password reset successful' });
  } catch (error) {
    return next(error);
  }
});

router.get('/confirm-email/:token', async (req, res, next) => {
  try {
    const user = await User.findOne({
      where: { emailVerificationToken: req.params.token }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid confirmation token' });
    }

    user.emailVerified = true;
    user.emailVerificationToken = null;
    await user.save();

    return res.json({ message: 'Email confirmed' });
  } catch (error) {
    return next(error);
  }
});

router.post('/google', async (req, res, next) => {
  try {
    const { email, name, googleId } = req.body;

    if (!email || !googleId || !isValidEmail(email)) {
      return res.status(400).json({ message: 'Valid email and googleId are required' });
    }

    let user = await User.findOne({ where: { googleId } });

    if (!user) {
      user = await User.findOne({ where: { email } });
    }

    if (user) {
      user.googleId = googleId;
      user.emailVerified = true;
      await user.save();
    } else {
      user = await User.create({
        name: name || 'Google User',
        email,
        googleId,
        emailVerified: true,
        role: 'user'
      });
    }

    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);
    user.refreshToken = refreshToken;
    await user.save();

    return res.json({
      message: 'Google login successful',
      accessToken,
      refreshToken,
      user: publicUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/google/start', (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(501).json({
      message: 'Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET'
    });
  }

  return passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false
  })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(501).json({
      message: 'Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET'
    });
  }

  return passport.authenticate('google', { session: false }, async (error, user) => {
    if (error) {
      return next(error);
    }

    if (!user) {
      return res.status(401).json({ message: 'Google login failed' });
    }

    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);
    user.refreshToken = refreshToken;
    await user.save();

    return res.json({
      message: 'Google OAuth login successful',
      accessToken,
      refreshToken,
      user: publicUser(user)
    });
  })(req, res, next);
});

router.get('/admin/users', authenticateToken, requireRole('admin'), async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'role', 'emailVerified', 'createdAt', 'updatedAt']
    });

    return res.json({ users });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
