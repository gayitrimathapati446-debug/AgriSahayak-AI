import express from 'express';
import { db } from '../db.js';
import { requireAdmin, optionalAuthenticateToken } from './auth.js';
import { getSiteConfig } from '../config.js';

const router = express.Router();

function queryStr(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function sanitizeOfficialUrl(rawUrl) {
  const trimmed = queryStr(rawUrl);
  if (!trimmed) return getSiteConfig().officialPortalUrl;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject malformed or non-HTTP(S) schemes (e.g. javascript:, data:)
  }
  return null;
}

// Get all active schemes with optional category filtering (only admins can view inactive schemes)
router.get('/', optionalAuthenticateToken, (req, res) => {
  try {
    const category = queryStr(req.query.category);
    const search = queryStr(req.query.search).toLowerCase();
    const includeInactive = queryStr(req.query.includeInactive) === 'true' && req.user?.role === 'admin';

    let schemes = db.get('governmentSchemes');
    if (!includeInactive) {
      schemes = schemes.filter(s => s.isActive !== false);
    }

    if (category && category !== 'All') {
      schemes = schemes.filter(s => s.category === category);
    }

    if (search) {
      schemes = schemes.filter(s =>
        String(s.nameEn || '').toLowerCase().includes(search) ||
        String(s.nameKn || '').toLowerCase().includes(search) ||
        String(s.nameHi || '').toLowerCase().includes(search) ||
        String(s.descEn || '').toLowerCase().includes(search) ||
        String(s.descHi || '').toLowerCase().includes(search) ||
        String(s.code || '').toLowerCase().includes(search)
      );
    }

    res.json({
      success: true,
      total: schemes.length,
      data: schemes
    });
  } catch (err) {
    console.error('Schemes fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch government schemes.' });
  }
});

// Admin: Add new scheme
router.post('/', requireAdmin, (req, res) => {
  try {
    const body = req.body || {};
    const nameEn = queryStr(body.nameEn);
    const descEn = queryStr(body.descEn);
    const eligibilityEn = queryStr(body.eligibilityEn) || 'All eligible Indian farmers as per scheme guidelines';
    const benefitsEn = queryStr(body.benefitsEn);

    if (!nameEn || !descEn || !benefitsEn) {
      return res.status(400).json({ success: false, message: 'Please provide required scheme details (name, description, and benefits).' });
    }

    const safeUrl = sanitizeOfficialUrl(body.officialUrl);
    if (!safeUrl) {
      return res.status(400).json({ success: false, message: 'Official URL must be a valid http:// or https:// web address.' });
    }

    const docsEn = queryStr(body.documentsEn) || 'Aadhaar, Land Record';
    const processEn = queryStr(body.applicationProcessEn) || 'Apply at official portal';

    const newScheme = db.insert('governmentSchemes', {
      code: queryStr(body.code) || 'SCH-' + Date.now().toString().slice(-4),
      category: queryStr(body.category) || 'general',
      nameEn,
      nameKn: queryStr(body.nameKn) || nameEn,
      nameHi: queryStr(body.nameHi) || nameEn,
      descEn,
      descKn: queryStr(body.descKn) || descEn,
      descHi: queryStr(body.descHi) || descEn,
      eligibilityEn,
      eligibilityKn: queryStr(body.eligibilityKn) || eligibilityEn,
      eligibilityHi: queryStr(body.eligibilityHi) || eligibilityEn,
      benefitsEn,
      benefitsKn: queryStr(body.benefitsKn) || benefitsEn,
      benefitsHi: queryStr(body.benefitsHi) || benefitsEn,
      documentsEn: docsEn,
      documentsKn: queryStr(body.documentsKn) || docsEn,
      documentsHi: queryStr(body.documentsHi) || docsEn,
      applicationProcessEn: processEn,
      applicationProcessKn: queryStr(body.applicationProcessKn) || processEn,
      applicationProcessHi: queryStr(body.applicationProcessHi) || processEn,
      officialUrl: safeUrl,
      isActive: true
    });

    res.status(201).json({ success: true, message: 'Scheme added successfully', data: newScheme });
  } catch (err) {
    console.error('Admin add scheme error:', err);
    res.status(500).json({ success: false, message: 'Failed to add government scheme.' });
  }
});

// Admin: Update existing scheme (strict field allowlist & URL validation)
router.put('/:id', requireAdmin, (req, res) => {
  try {
    const body = req.body || {};
    const allowedStringFields = [
      'code', 'category',
      'nameEn', 'nameKn', 'nameHi',
      'descEn', 'descKn', 'descHi',
      'eligibilityEn', 'eligibilityKn', 'eligibilityHi',
      'benefitsEn', 'benefitsKn', 'benefitsHi',
      'documentsEn', 'documentsKn', 'documentsHi',
      'applicationProcessEn', 'applicationProcessKn', 'applicationProcessHi'
    ];

    const updates = {};
    for (const field of allowedStringFields) {
      if (typeof body[field] === 'string' && body[field].trim()) {
        updates[field] = body[field].trim();
      }
    }

    if (body.officialUrl !== undefined) {
      const safeUrl = sanitizeOfficialUrl(body.officialUrl);
      if (!safeUrl) {
        return res.status(400).json({ success: false, message: 'Official URL must be a valid http:// or https:// web address.' });
      }
      updates.officialUrl = safeUrl;
    }

    if (typeof body.isActive === 'boolean') {
      updates.isActive = body.isActive;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid scheme update fields provided.' });
    }

    const updated = db.update('governmentSchemes', req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Scheme not found.' });
    }
    res.json({ success: true, message: 'Scheme updated successfully', data: updated });
  } catch (err) {
    console.error('Admin update scheme error:', err);
    res.status(500).json({ success: false, message: 'Failed to update government scheme.' });
  }
});

// Admin: Delete scheme
router.delete('/:id', requireAdmin, (req, res) => {
  try {
    const deleted = db.remove('governmentSchemes', req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Scheme not found.' });
    }
    res.json({ success: true, message: 'Scheme removed successfully' });
  } catch (err) {
    console.error('Admin delete scheme error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete scheme.' });
  }
});

export default router;
