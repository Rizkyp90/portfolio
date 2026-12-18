import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { getSetting, setSetting } from './store.js';

const COOKIE = 'cms_token';
const MAX_AGE_S = 60 * 60 * 12; // 12 hours

let secret;
let auth;

const hash = (password, salt) =>
  crypto.scryptSync(password, salt, 64).toString('hex');

const writeAuth = () => setSetting('auth', auth);

export async function initAuth() {
  if (process.env.JWT_SECRET) {
    secret = process.env.JWT_SECRET;
  } else {
    secret = await getSetting('secret');
    if (!secret) {
      secret = crypto.randomBytes(48).toString('hex');
      await setSetting('secret', secret);
    }
  }

  auth = await getSetting('auth');
  if (auth) return;
  const username = process.env.ADMIN_USER || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  if (!process.env.ADMIN_PASSWORD) {
    console.warn(
      '\n[CMS] ADMIN_PASSWORD belum di-set. Memakai password default "admin123".\n' +
        '      Segera ganti lewat Admin > Pengaturan, atau set ADMIN_PASSWORD sebelum run pertama.\n'
    );
  }
  const salt = crypto.randomBytes(16).toString('hex');
  auth = { username, salt, hash: hash(password, salt), tokenVersion: 1 };
  await writeAuth();
}

const safeEqual = (a, b) => {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

export function verifyLogin(username, password) {
  // always compute the hash so timing doesn't reveal whether the username exists
  const h = hash(String(password ?? ''), auth.salt);
  return String(username ?? '') === auth.username && safeEqual(h, auth.hash);
}

export async function changePassword(current, next) {
  if (!verifyLogin(auth.username, current)) return false;
  auth.salt = crypto.randomBytes(16).toString('hex');
  auth.hash = hash(next, auth.salt);
  auth.tokenVersion += 1; // invalidates every existing session
  await writeAuth();
  return true;
}

export const getUsername = () => auth.username;

export function issueCookie(res, req) {
  const token = jwt.sign({ u: auth.username, v: auth.tokenVersion }, secret, {
    expiresIn: MAX_AGE_S,
  });
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${MAX_AGE_S}${secure ? '; Secure' : ''}`
  );
}

export function clearCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
}

export function requireAuth(req, res, next) {
  const raw = req.headers.cookie || '';
  const m = raw.split(';').map((s) => s.trim()).find((s) => s.startsWith(COOKIE + '='));
  if (!m) return res.status(401).json({ error: 'Belum login' });
  try {
    const p = jwt.verify(m.slice(COOKIE.length + 1), secret);
    if (p.v !== auth.tokenVersion) throw new Error('revoked');
    next();
  } catch {
    res.status(401).json({ error: 'Sesi berakhir, silakan login lagi' });
  }
}
