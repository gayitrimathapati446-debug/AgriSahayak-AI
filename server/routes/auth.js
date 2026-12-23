import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { db } from '../db.js';
import { SERVER_CONFIG, getSiteConfig } from '../config.js';

const router = express.Router();

const DEV_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
// Precomputed dummy bcrypt hash to prevent login timing-oracle enumeration
const DUMMY_PASSWORD_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8hX9iJ6fS3H6qW8Y6z1F0P9L6T8X2K';
const VALID_LANGUAGES = new Set(['en', 'kn', 'hi']);

export function validateJwtConfiguration() {
  const configured = (process.env.JWT_SECRET || '').trim();
  if (process.env.NODE_ENV === 'production' && configured.length < 32) {
    throw new Error('FATAL: JWT_SECRET environment variable (>= 32 chars) is required in production.');
  }
  if (!configured || configured.length < 32) {
    console.warn('[Security] Using non-production JWT secret configuration (< 32 chars or ephemeral dev secret).');
  }
}

function getJwtSecret() {
  const configured = (process.env.JWT_SECRET || '').trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable (>= 32 chars) is required in production.');
  }
  return DEV_FALLBACK_SECRET;
}

function asString(val, maxLen = 200) {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function extractBearerToken(req) {
  const authHeader = req.headers['authorization'];
  if (typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

function safeTokenEqual(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Middleware for authenticated routes (verifies signature, HS256 algorithm, and live user existence)
export function authenticateToken(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  let secret;
  try {
    secret = getJwtSecret();
  } catch {
    return res.status(500).json({ success: false, message: 'Authentication service misconfigured' });
  }

  jwt.verify(token, secret, { algorithms: ['HS256'] }, (err, decoded) => {
    try {
      if (err || !decoded?.id) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token' });
      }
      const existingUser = db.findById('users', decoded.id);
      if (!existingUser) {
        return res.status(401).json({ success: false, message: 'Account no longer exists' });
      }
      req.user = {
        id: existingUser.id,
        role: existingUser.role,
        email: existingUser.email,
        fullName: existingUser.fullName
      };
      next();
    } catch (callbackErr) {
      next(callbackErr);
    }
  });
}

// Optional authentication middleware — attaches req.user if valid, marks req.authError if explicit invalid token
export function optionalAuthenticateToken(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (decoded?.id) {
      const existingUser = db.findById('users', decoded.id);
      if (existingUser) {
        req.user = {
          id: existingUser.id,
          role: existingUser.role,
          email: existingUser.email,
          fullName: existingUser.fullName
        };
        return next();
      }
    }
    req.authError = 'INVALID_TOKEN';
  } catch {
    req.authError = 'INVALID_TOKEN';
  }
  next();
}

// Middleware for Admin-only routes
export function requireAdmin(req, res, next) {
  authenticateToken(req, res, () => {
    if (req.user && req.user.role === 'admin') {
      next();
    } else {
      res.status(403).json({ success: false, message: 'Admin privileges required' });
    }
  });
}

// First-Run Setup Status (lets the UI prompt for initial admin creation ONLY when 0 admins exist)
router.get('/setup-status', (req, res) => {
  const users = db.get('users');
  const adminCount = users.filter(u => u.role === 'admin').length;
  res.json({
    success: true,
    needsAdminSetup: adminCount === 0,
    totalUsers: users.length
  });
});

// One-Time Initial Admin Setup (strictly blocked once any admin account exists)
router.post('/setup-admin', async (req, res) => {
  try {
    const existingAdmin = db.findOne('users', u => u.role === 'admin');
    if (existingAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Initial administrator setup is already completed.'
      });
    }

    const body = req.body || {};
    if (SERVER_CONFIG.setupAdminToken) {
      const providedToken = asString(req.headers['x-setup-token'] || body.setupToken, 256);
      if (!safeTokenEqual(providedToken, SERVER_CONFIG.setupAdminToken)) {
        return res.status(403).json({
          success: false,
          message: 'Valid setup bootstrap token is required to create the initial administrator.'
        });
      }
    } else if (SERVER_CONFIG.isProd) {
      return res.status(403).json({
        success: false,
        message: 'Open /setup-admin is disabled in production without SETUP_ADMIN_TOKEN or INITIAL_ADMIN_* env vars.'
      });
    }

    const fullName = asString(body.fullName, 120);
    const mobile = asString(body.mobile, 20).replace(/[\s-]/g, '');
    const email = asString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const rawLang = asString(body.preferredLanguage, 10).toLowerCase();
    const preferredLanguage = VALID_LANGUAGES.has(rawLang) ? rawLang : 'en';
    const siteCfg = getSiteConfig();
    const state = asString(body.state, 100) || siteCfg.defaultState;
    const district = asString(body.district, 100) || siteCfg.defaultDistrict;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email address, and password are required to create the administrator account.'
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (mobile && !/^[6-9]\d{9}$|^\+?\d{10,15}$/.test(mobile)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: 'Administrator password must be at least 8 characters.' });
    }

    const hasIdentityConflict = () => db.findOne('users', u =>
      (email && u.email && u.email.toLowerCase() === email) ||
      (mobile && u.mobile && u.mobile === mobile)
    );
    if (hasIdentityConflict()) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or mobile number already exists.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Re-check post-bcrypt to eliminate race window
    if (db.findOne('users', u => u.role === 'admin')) {
      return res.status(403).json({ success: false, message: 'Initial administrator setup is already completed.' });
    }
    if (hasIdentityConflict()) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or mobile number already exists.'
      });
    }

    const nowIso = new Date().toISOString();
    const adminUser = db.insert('users', {
      fullName,
      mobile,
      email,
      passwordHash,
      role: 'admin',
      state,
      state_id: asString(body.state_id, 40) || siteCfg.defaultStateId,
      district,
      district_id: asString(body.district_id, 60) || siteCfg.defaultDistrictId,
      taluk: '',
      village: '',
      primaryCrop: siteCfg.defaultCrop,
      primary_crop_id: siteCfg.defaultCropId,
      secondaryCrop: '',
      secondary_crop_id: '',
      landSize: siteCfg.defaultLandSize,
      preferredLanguage,
      lastLoginAt: nowIso
    });

    const token = jwt.sign(
      { id: adminUser.id, role: adminUser.role, email: adminUser.email, fullName: adminUser.fullName },
      getJwtSecret(),
      { algorithm: 'HS256', expiresIn: SERVER_CONFIG.jwtExpiresIn }
    );

    const safeUser = { ...adminUser };
    delete safeUser.passwordHash;

    res.status(201).json({
      success: true,
      message: 'Administrator account created successfully.',
      token,
      user: safeUser
    });
  } catch (err) {
    console.error('Setup admin error:', err);
    res.status(500).json({ success: false, message: 'Failed to create initial administrator.' });
  }
});

// User Registration
router.post('/register', async (req, res) => {
  try {
    const body = req.body || {};
    const fullName = asString(body.fullName, 120);
    const mobile = asString(body.mobile, 20).replace(/[\s-]/g, '');
    const email = asString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const country = asString(body.country, 100) || 'India';
    const countryId = asString(body.country_id, 10).toUpperCase() || 'IN';
    const state = asString(body.state, 100);
    const stateId = asString(body.state_id, 40);
    const district = asString(body.district, 100);
    const districtId = asString(body.district_id, 60);
    const taluk = asString(body.taluk, 100);
    const talukId = asString(body.taluk_id, 80);
    const village = asString(body.village, 100);
    const villageId = asString(body.village_id, 100);
    const siteCfg = getSiteConfig();
    const primaryCrop = asString(body.primaryCrop, 80) || siteCfg.defaultCrop || '';
    const primaryCropId = asString(body.primary_crop_id, 60);
    const secondaryCrop = asString(body.secondaryCrop, 80) || '';
    const secondaryCropId = asString(body.secondary_crop_id, 60);
    const soilType = asString(body.soilType, 60);
    const irrigationSource = asString(body.irrigationSource, 80);
    const irrigationAvailability = asString(body.irrigationAvailability, 60);
    const parsedLand = Number(body.landSize);
    const landSize = Number.isFinite(parsedLand) && parsedLand > 0 && parsedLand <= 10000
      ? parsedLand
      : (siteCfg.defaultLandSize || 1.0);
    const rawLang = asString(body.preferredLanguage, 10).toLowerCase();
    const preferredLanguage = VALID_LANGUAGES.has(rawLang) ? rawLang : 'en';

    if (!fullName || !mobile || !password || !state || !district) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required registration fields.'
      });
    }

    if (!/^[6-9]\d{9}$|^\+?\d{10,15}$/.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number.'
      });
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.'
      });
    }

    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Password must be between 6 and 128 characters.'
      });
    }

    const hasConflict = () => db.findOne('users', u =>
      (email && u.email && u.email.toLowerCase() === email) ||
      (u.mobile && u.mobile === mobile)
    );

    if (hasConflict()) {
      return res.status(409).json({
        success: false,
        message: 'A user with this mobile number or email address already exists.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Re-check uniqueness after async bcrypt work to prevent TOCTOU race duplicates
    if (hasConflict()) {
      return res.status(409).json({
        success: false,
        message: 'A user with this mobile number or email address already exists.'
      });
    }

    const nowIso = new Date().toISOString();
    const newUser = db.insert('users', {
      fullName,
      mobile,
      email,
      passwordHash,
      role: 'farmer',
      country,
      country_id: countryId,
      state,
      state_id: stateId,
      district,
      district_id: districtId,
      taluk,
      taluk_id: talukId,
      village,
      village_id: villageId,
      primaryCrop,
      primary_crop_id: primaryCropId,
      secondaryCrop,
      secondary_crop_id: secondaryCropId,
      soilType,
      irrigationSource,
      irrigationAvailability,
      landSize,
      preferredLanguage,
      lastLoginAt: nowIso
    });

    const token = jwt.sign(
      { id: newUser.id, role: newUser.role, email: newUser.email, fullName: newUser.fullName },
      getJwtSecret(),
      { algorithm: 'HS256', expiresIn: SERVER_CONFIG.jwtExpiresIn }
    );

    const safeUser = { ...newUser };
    delete safeUser.passwordHash;

    res.status(201).json({
      success: true,
      message: 'Farmer registered successfully',
      token,
      user: safeUser
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, message: 'Internal server error during registration.' });
  }
});

// User & Admin Login
router.post('/login', async (req, res) => {
  try {
    const body = req.body || {};
    const rawLoginId = asString(body.loginId);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!rawLoginId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter mobile/email and password.'
      });
    }

    const cleanIdLower = rawLoginId.toLowerCase();
    const cleanMobile = rawLoginId.replace(/[\s-]/g, '');

    // Never match empty string against email-less accounts
    const user = db.findOne('users', u =>
      (Boolean(u.email) && u.email.toLowerCase() === cleanIdLower) ||
      (Boolean(u.mobile) && u.mobile === cleanMobile)
    );

    if (!user) {
      // Constant-time mitigation against timing-based account enumeration
      await bcrypt.compare(password, DUMMY_PASSWORD_HASH).catch(() => false);
      return res.status(401).json({
        success: false,
        message: 'Invalid mobile/email or password.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid mobile/email or password.'
      });
    }

    const loggedInUser = db.update('users', user.id, { lastLoginAt: new Date().toISOString() }) || user;

    const token = jwt.sign(
      { id: loggedInUser.id, role: loggedInUser.role, email: loggedInUser.email, fullName: loggedInUser.fullName },
      getJwtSecret(),
      { algorithm: 'HS256', expiresIn: SERVER_CONFIG.jwtExpiresIn }
    );

    const safeUser = { ...loggedInUser };
    delete safeUser.passwordHash;

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: safeUser
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
});

// Get Current Profile
router.get('/profile', authenticateToken, (req, res) => {
  const user = db.findById('users', req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  const safeUser = { ...user };
  delete safeUser.passwordHash;
  res.json({ success: true, user: safeUser });
});

// Update Profile
router.put('/profile', authenticateToken, (req, res) => {
  try {
    const body = req.body || {};
    const currentUser = db.findById('users', req.user.id);
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    const updates = {};

    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      updates.fullName = body.fullName.trim().slice(0, 120);
    }

    if (typeof body.mobile === 'string' && body.mobile.trim()) {
      const cleanMobile = body.mobile.trim().replace(/[\s-]/g, '');
      if (!/^[6-9]\d{9}$|^\+?\d{10,15}$/.test(cleanMobile)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
      }
      const mobileOwner = db.findOne('users', u => u.id !== req.user.id && u.mobile === cleanMobile);
      if (mobileOwner) {
        return res.status(409).json({ success: false, message: 'This mobile number is already registered to another account.' });
      }
      updates.mobile = cleanMobile;
    }

    if (typeof body.email === 'string') {
      const cleanEmail = body.email.trim().toLowerCase().slice(0, 160);
      if (!cleanEmail) {
        const effectiveMobile = updates.mobile || currentUser.mobile;
        if (!effectiveMobile) {
          return res.status(400).json({
            success: false,
            message: 'Cannot remove email address when no mobile number is linked to your account.'
          });
        }
      } else {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
        }
        const emailOwner = db.findOne('users', u => u.id !== req.user.id && u.email && u.email.toLowerCase() === cleanEmail);
        if (emailOwner) {
          return res.status(409).json({ success: false, message: 'This email address is already registered to another account.' });
        }
      }
      updates.email = cleanEmail;
    }

    if (typeof body.country === 'string' && body.country.trim()) updates.country = body.country.trim().slice(0, 100);
    if (typeof body.country_id === 'string' && body.country_id.trim()) updates.country_id = body.country_id.trim().toUpperCase().slice(0, 10);
    if (typeof body.state === 'string' && body.state.trim()) updates.state = body.state.trim().slice(0, 100);
    if (typeof body.state_id === 'string') updates.state_id = body.state_id.trim().slice(0, 40);
    if (typeof body.district === 'string' && body.district.trim()) updates.district = body.district.trim().slice(0, 100);
    if (typeof body.district_id === 'string') updates.district_id = body.district_id.trim().slice(0, 60);
    if (typeof body.taluk === 'string') updates.taluk = body.taluk.trim().slice(0, 100);
    if (typeof body.taluk_id === 'string') updates.taluk_id = body.taluk_id.trim().slice(0, 80);
    if (typeof body.village === 'string') updates.village = body.village.trim().slice(0, 100);
    if (typeof body.village_id === 'string') updates.village_id = body.village_id.trim().slice(0, 100);
    if (typeof body.primaryCrop === 'string' && body.primaryCrop.trim()) updates.primaryCrop = body.primaryCrop.trim().slice(0, 80);
    if (typeof body.primary_crop_id === 'string') updates.primary_crop_id = body.primary_crop_id.trim().slice(0, 60);
    if (typeof body.secondaryCrop === 'string') updates.secondaryCrop = body.secondaryCrop.trim().slice(0, 80);
    if (typeof body.secondary_crop_id === 'string') updates.secondary_crop_id = body.secondary_crop_id.trim().slice(0, 60);
    if (typeof body.soilType === 'string') updates.soilType = body.soilType.trim().slice(0, 60);
    if (typeof body.irrigationSource === 'string') updates.irrigationSource = body.irrigationSource.trim().slice(0, 80);
    if (typeof body.irrigationAvailability === 'string') updates.irrigationAvailability = body.irrigationAvailability.trim().slice(0, 60);

    if (body.landSize !== undefined && body.landSize !== '') {
      const parsedLand = Number(body.landSize);
      if (!Number.isFinite(parsedLand) || parsedLand <= 0 || parsedLand > 10000) {
        return res.status(400).json({ success: false, message: 'Land size must be a positive number.' });
      }
      updates.landSize = parsedLand;
    }

    if (typeof body.preferredLanguage === 'string') {
      const lang = body.preferredLanguage.trim().toLowerCase();
      if (VALID_LANGUAGES.has(lang)) {
        updates.preferredLanguage = lang;
      }
    }

    const updated = db.update('users', req.user.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }

    const safeUser = { ...updated };
    delete safeUser.passwordHash;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: safeUser
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
});

export default router;
