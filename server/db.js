import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = process.env.DB_FILE ? path.resolve(process.env.DB_FILE) : path.join(DEFAULT_DATA_DIR, 'db.json');
const DATA_DIR = path.dirname(DB_FILE);

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_COLLECTIONS = [
  'users',
  'siteConfig',
  'mspRates',
  'soilTests',
  'soilImageAssessments',
  'irrigationLogs',
  'marketPrices',
  'governmentSchemes',
  'aiConversations',
  'cropGrowthPredictions',
  'systemLogs'
];

function createEmptyDB() {
  const fresh = {};
  for (const col of DEFAULT_COLLECTIONS) {
    fresh[col] = [];
  }
  return fresh;
}

// In-memory cache with atomic write-and-rename synchronizer
let dbData = createEmptyDB();
let transactionDepth = 0;

function cloneRecord(item) {
  if (!item || typeof item !== 'object') return item;
  try {
    return structuredClone(item);
  } catch {
    return JSON.parse(JSON.stringify(item));
  }
}

export function getDatabasePath() {
  return DB_FILE;
}

// Load database from file if exists; back up corrupted files instead of silently wiping
export function initDB() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      const merged = createEmptyDB();
      if (parsed && typeof parsed === 'object') {
        for (const [key, val] of Object.entries(parsed)) {
          merged[key] = Array.isArray(val) ? val : [];
        }
      }
      dbData = merged;
      console.log('Database loaded successfully from file.');
    } else {
      console.log('Initializing fresh database with seed data...');
      dbData = createEmptyDB();
      saveDB();
    }
  } catch (err) {
    console.error('Error loading db.json; backing up corrupt file before reinitializing:', err);
    try {
      if (fs.existsSync(DB_FILE)) {
        const backupPath = `${DB_FILE}.corrupt.${Date.now()}`;
        fs.copyFileSync(DB_FILE, backupPath);
        console.error(`Corrupt database backed up to ${backupPath}`);
      }
    } catch (backupErr) {
      console.error('Failed to back up corrupt db.json:', backupErr);
    }
    dbData = createEmptyDB();
    saveDB();
  }
}

export function saveDB(force = false) {
  if (!force && transactionDepth > 0) return;
  const payload = JSON.stringify(dbData, null, 2);
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(tmpFile, payload, 'utf-8');
    try {
      fs.renameSync(tmpFile, DB_FILE);
    } catch {
      // Windows antivirus/indexer transient EPERM fallback
      fs.copyFileSync(tmpFile, DB_FILE);
      fs.unlinkSync(tmpFile);
    }
  } catch (err) {
    console.error('Failed to atomically write db.json:', err);
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // Ignore cleanup error
    }
  }
}

function generateId() {
  return 'id_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
}

export const db = {
  get(collection) {
    const list = dbData[collection] || [];
    return list.map(cloneRecord);
  },

  findById(collection, id) {
    if (!id) return undefined;
    const list = dbData[collection] || [];
    const found = list.find(item => item.id === id);
    return found ? cloneRecord(found) : undefined;
  },

  findOne(collection, predicate) {
    const list = dbData[collection] || [];
    const found = list.find(predicate);
    return found ? cloneRecord(found) : undefined;
  },

  filter(collection, predicate) {
    const list = dbData[collection] || [];
    return list.filter(predicate).map(cloneRecord);
  },

  insert(collection, item) {
    if (!dbData[collection]) {
      dbData[collection] = [];
    }
    const { id: rawId, createdAt: rawCreatedAt, ...rest } = item || {};
    const validId = typeof rawId === 'string' && rawId.trim() ? rawId.trim() : generateId();
    const validCreatedAt = typeof rawCreatedAt === 'string' && rawCreatedAt.trim()
      ? rawCreatedAt
      : new Date().toISOString();

    const newItem = {
      ...rest,
      id: validId,
      createdAt: validCreatedAt
    };
    dbData[collection].push(newItem);
    saveDB();
    return cloneRecord(newItem);
  },

  insertMany(collection, items = []) {
    if (!Array.isArray(items) || items.length === 0) return [];
    if (!dbData[collection]) {
      dbData[collection] = [];
    }
    const inserted = items.map(item => {
      const { id: rawId, createdAt: rawCreatedAt, ...rest } = item || {};
      const validId = typeof rawId === 'string' && rawId.trim() ? rawId.trim() : generateId();
      const validCreatedAt = typeof rawCreatedAt === 'string' && rawCreatedAt.trim()
        ? rawCreatedAt
        : new Date().toISOString();
      const newItem = { ...rest, id: validId, createdAt: validCreatedAt };
      dbData[collection].push(newItem);
      return cloneRecord(newItem);
    });
    saveDB();
    return inserted;
  },

  update(collection, id, updates) {
    const list = dbData[collection] || [];
    const index = list.findIndex(item => item.id === id);
    if (index !== -1) {
      // Never allow callers to overwrite immutable primary key or creation timestamp
      const { id: _ignoreId, createdAt: _ignoreCreatedAt, ...safeUpdates } = updates || {};
      list[index] = {
        ...list[index],
        ...safeUpdates,
        updatedAt: new Date().toISOString()
      };
      saveDB();
      return cloneRecord(list[index]);
    }
    return null;
  },

  remove(collection, id) {
    const list = dbData[collection] || [];
    const index = list.findIndex(item => item.id === id);
    if (index !== -1) {
      const removed = list.splice(index, 1)[0];
      saveDB();
      return cloneRecord(removed);
    }
    return null;
  },

  removeWhere(collection, predicate) {
    const list = dbData[collection] || [];
    const before = list.length;
    dbData[collection] = list.filter(item => !predicate(item));
    const removedCount = before - dbData[collection].length;
    if (removedCount > 0) saveDB();
    return removedCount;
  },

  count(collection, predicate) {
    const list = dbData[collection] || [];
    if (!predicate) return list.length;
    return list.filter(predicate).length;
  },

  setAll(collection, items) {
    dbData[collection] = Array.isArray(items) ? items : [];
    saveDB();
  },

  transaction(fn) {
    const snapshot = cloneRecord(dbData);
    transactionDepth += 1;
    try {
      const result = fn();
      transactionDepth -= 1;
      if (transactionDepth === 0) saveDB(true);
      return result;
    } catch (err) {
      transactionDepth = Math.max(0, transactionDepth - 1);
      dbData = snapshot;
      throw err;
    }
  }
};
