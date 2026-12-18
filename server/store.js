import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Uploaded files (images / CV) stay on disk; everything else lives in MySQL.
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const SEED_DIR = path.join(__dirname, 'seed');

export const newId = () => crypto.randomUUID();

// Collections: columns, which are JSON, which are booleans
const T = {
  projects: { cols: ['title', 'category', 'description', 'tags', 'link', 'images', 'published'], json: ['tags', 'images'], bool: ['published'] },
  skills: { cols: ['name', 'level', 'icon'], json: [], bool: [] },
  experience: { cols: ['type', 'title', 'company', 'date', 'points'], json: ['points'], bool: [] },
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (
    k VARCHAR(64) NOT NULL PRIMARY KEY,
    v LONGTEXT NOT NULL
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS projects (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    position INT NOT NULL DEFAULT 0,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    tags LONGTEXT,
    link VARCHAR(600) NOT NULL DEFAULT '',
    images LONGTEXT,
    published TINYINT(1) NOT NULL DEFAULT 1,
    KEY idx_position (position)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS skills (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    position INT NOT NULL DEFAULT 0,
    name VARCHAR(100) NOT NULL,
    level VARCHAR(20) NOT NULL DEFAULT 'Medium',
    icon VARCHAR(40) NOT NULL DEFAULT '',
    KEY idx_position (position)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS experience (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    position INT NOT NULL DEFAULT 0,
    type VARCHAR(20) NOT NULL DEFAULT 'experience',
    title VARCHAR(255) NOT NULL,
    company VARCHAR(255) NOT NULL DEFAULT '',
    \`date\` VARCHAR(100) NOT NULL DEFAULT '',
    points LONGTEXT,
    KEY idx_position (position)
  ) DEFAULT CHARSET=utf8mb4`,
];

let pool;
const q = (sql, params) => pool.query(sql, params);

const fromRow = (name, row) => {
  const { json, bool } = T[name];
  const item = { id: row.id };
  for (const c of T[name].cols) {
    let v = row[c];
    if (json.includes(c)) v = typeof v === 'string' ? JSON.parse(v || '[]') : v ?? [];
    else if (bool.includes(c)) v = !!v;
    item[c] = v ?? '';
  }
  return item;
};
const toParams = (name, item) =>
  T[name].cols.map((c) => (T[name].json.includes(c) ? JSON.stringify(item[c] ?? []) : item[c]));
const colList = (name) => T[name].cols.map((c) => `\`${c}\``);

async function connect() {
  const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'portfolio',
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10,
  };
  pool = mysql.createPool(cfg);
  // The DB container may still be starting: retry for ~60s
  for (let i = 1; ; i++) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      if (i >= 30) throw new Error(`Tidak bisa terhubung ke MySQL (${cfg.host}:${cfg.port}): ${err.message}`);
      console.log(`[CMS] Menunggu MySQL (${cfg.host}:${cfg.port})... (${err.code || err.message})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

export async function initStore() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  await connect();
  for (const sql of SCHEMA) await q(sql);

  const [rows] = await q("SELECT 1 FROM settings WHERE k='profile'");
  if (rows.length) return;

  // First run: seed from the original portfolio content
  console.log('[CMS] Database kosong, mengisi data awal portfolio...');
  const seed = JSON.parse(fs.readFileSync(path.join(SEED_DIR, 'seed.json'), 'utf8'));
  const filesDir = path.join(SEED_DIR, 'files');
  for (const f of fs.readdirSync(filesDir)) {
    const dest = path.join(UPLOAD_DIR, f);
    if (!fs.existsSync(dest)) fs.copyFileSync(path.join(filesDir, f), dest);
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const name of Object.keys(T)) {
      let pos = 0;
      for (const raw of seed[name]) {
        const item = { published: true, ...raw };
        await conn.query(
          `INSERT INTO ${name} (id, position, ${colList(name).join(',')}) VALUES (?, ?, ${T[name].cols.map(() => '?').join(',')})`,
          [newId(), pos++, ...toParams(name, item)]
        );
      }
    }
    await conn.query("INSERT INTO settings (k, v) VALUES ('profile', ?)", [JSON.stringify(seed.profile)]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

/* ---------- settings (profile, auth, secret) ---------- */
export async function getSetting(key) {
  const [rows] = await q('SELECT v FROM settings WHERE k=?', [key]);
  return rows.length ? JSON.parse(rows[0].v) : null;
}
export const setSetting = (key, value) =>
  q('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v=VALUES(v)', [key, JSON.stringify(value)]);

/* ---------- collections ---------- */
export async function listItems(name, { onlyPublished = false } = {}) {
  const where = onlyPublished && T[name].bool.includes('published') ? 'WHERE published=1' : '';
  const [rows] = await q(`SELECT id, ${colList(name).join(',')} FROM ${name} ${where} ORDER BY position, id`);
  return rows.map((r) => fromRow(name, r));
}
export async function getItem(name, id) {
  const [rows] = await q(`SELECT id, ${colList(name).join(',')} FROM ${name} WHERE id=?`, [id]);
  return rows.length ? fromRow(name, rows[0]) : null;
}
export async function insertItem(name, data) {
  const id = newId();
  const [[{ p }]] = await q(`SELECT COALESCE(MAX(position), -1) + 1 AS p FROM ${name}`);
  await q(
    `INSERT INTO ${name} (id, position, ${colList(name).join(',')}) VALUES (?, ?, ${T[name].cols.map(() => '?').join(',')})`,
    [id, p, ...toParams(name, data)]
  );
  return { id, ...data };
}
export async function updateItem(name, id, data) {
  await q(`UPDATE ${name} SET ${colList(name).map((c) => `${c}=?`).join(',')} WHERE id=?`, [...toParams(name, data), id]);
  return { id, ...data };
}
export async function deleteItem(name, id) {
  await q(`DELETE FROM ${name} WHERE id=?`, [id]);
}
export async function reorder(name, ids) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (let i = 0; i < ids.length; i++) await conn.query(`UPDATE ${name} SET position=? WHERE id=?`, [i, ids[i]]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// Delete an uploaded file once nothing in the database references it any more.
export async function deleteUploadIfUnused(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return;
  const like = `%${JSON.stringify(url).replace(/[\\%_]/g, '\\$&')}%`;
  const [a] = await q('SELECT 1 FROM projects WHERE images LIKE ? LIMIT 1', [like]);
  const [b] = await q('SELECT 1 FROM settings WHERE k=\'profile\' AND v LIKE ? LIMIT 1', [like]);
  if (a.length || b.length) return;
  const file = path.join(UPLOAD_DIR, path.basename(url));
  if (file.startsWith(UPLOAD_DIR + path.sep)) fs.rm(file, { force: true }, () => {});
}
