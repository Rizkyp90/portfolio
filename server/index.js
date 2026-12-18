import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  initStore, getSetting, setSetting, listItems, getItem, insertItem, updateItem, deleteItem, reorder,
  deleteUploadIfUnused, UPLOAD_DIR,
} from './store.js';
import {
  initAuth, verifyLogin, issueCookie, clearCookie, requireAuth, changePassword, getUsername,
} from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3001;

// Express 4 doesn't catch rejected promises in async handlers
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : process.env.TRUST_PROXY);
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

/* ---------- sanitizers ---------- */
const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strList = (v, maxItems = 30, max = 600) =>
  (Array.isArray(v) ? v : []).map((s) => str(s, max)).filter(Boolean).slice(0, maxItems);
// only http(s) links: blocks javascript: / data: URLs
const url = (v) => {
  const s = str(v, 500);
  if (!s) return '';
  return /^https?:\/\//i.test(s) ? s : '';
};
const mailOk = (v) => { const s = str(v, 200); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : ''; };
// files uploaded via CMS, or an external image URL
const media = (v) => {
  const s = str(v, 500);
  if (/^\/uploads\/[\w.-]+$/.test(s) && !s.includes('..')) return s;
  return /^https?:\/\//i.test(s) ? s : '';
};
const LEVELS = ['Basic', 'Medium', 'Advanced', 'Expert'];

const sanitizers = {
  projects: (b) => ({
    title: str(b.title, 150),
    category: str(b.category, 60),
    description: str(b.description, 3000),
    tags: strList(b.tags, 15, 40),
    link: url(b.link),
    images: (Array.isArray(b.images) ? b.images : []).map(media).filter(Boolean).slice(0, 12),
    published: b.published !== false,
  }),
  skills: (b) => ({
    name: str(b.name, 60),
    level: LEVELS.includes(b.level) ? b.level : 'Medium',
    icon: str(b.icon, 40),
  }),
  experience: (b) => ({
    type: b.type === 'education' ? 'education' : 'experience',
    title: str(b.title, 200),
    company: str(b.company, 200),
    date: str(b.date, 60),
    points: strList(b.points, 20, 600),
  }),
};
const required = { projects: ['title', 'category'], skills: ['name'], experience: ['title'] };

function sanitizeProfile(b) {
  return {
    brand: str(b.brand, 20),
    greeting: str(b.greeting, 60),
    name: str(b.name, 100),
    role: str(b.role, 100),
    tagline: str(b.tagline, 400),
    photo: media(b.photo),
    cv: media(b.cv),
    aboutParagraphs: strList(b.aboutParagraphs, 10, 2000),
    skillsIntro: str(b.skillsIntro, 300),
    email: mailOk(b.email),
    location: str(b.location, 100),
    contactTitle: str(b.contactTitle, 120),
    contactSubtitle: str(b.contactSubtitle, 300),
    instagram: url(b.instagram),
    linkedin: url(b.linkedin),
    github: url(b.github),
    web3formsKey: str(b.web3formsKey, 100),
    footerText: str(b.footerText, 120),
    siteTitle: str(b.siteTitle, 120),
  };
}

/* ---------- public API ---------- */
app.get('/api/portfolio', wrap(async (_req, res) => {
  const [profile, projects, skills, experience] = await Promise.all([
    getSetting('profile'),
    listItems('projects', { onlyPublished: true }),
    listItems('skills'),
    listItems('experience'),
  ]);
  res.setHeader('Cache-Control', 'no-cache');
  res.json({ profile, projects, skills, experience });
}));

/* ---------- auth ---------- */
const attempts = new Map(); // ip -> {count, first}
function loginLimiter(req, res, next) {
  const now = Date.now();
  const rec = attempts.get(req.ip);
  if (rec && now - rec.first > 15 * 60_000) attempts.delete(req.ip);
  const cur = attempts.get(req.ip);
  if (cur && cur.count >= 10) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' });
  }
  next();
}
app.post('/api/auth/login', loginLimiter, (req, res) => {
  const { username, password } = req.body || {};
  if (!verifyLogin(username, password)) {
    const rec = attempts.get(req.ip) || { count: 0, first: Date.now() };
    rec.count += 1;
    attempts.set(req.ip, rec);
    return res.status(401).json({ error: 'Username atau password salah' });
  }
  attempts.delete(req.ip);
  issueCookie(res, req);
  res.json({ ok: true, username: getUsername() });
});
app.post('/api/auth/logout', (_req, res) => { clearCookie(res); res.json({ ok: true }); });
app.get('/api/auth/me', requireAuth, (_req, res) => res.json({ username: getUsername() }));
app.post('/api/auth/password', requireAuth, wrap(async (req, res) => {
  const { current, next } = req.body || {};
  if (typeof next !== 'string' || next.length < 8) {
    return res.status(400).json({ error: 'Password baru minimal 8 karakter' });
  }
  if (!(await changePassword(current, next))) return res.status(400).json({ error: 'Password saat ini salah' });
  issueCookie(res, req); // keep this session alive with the new token version
  res.json({ ok: true });
}));

/* ---------- admin API ---------- */
const admin = express.Router();
admin.use(requireAuth);

admin.get('/data', wrap(async (_req, res) => {
  const [profile, projects, skills, experience] = await Promise.all([
    getSetting('profile'), listItems('projects'), listItems('skills'), listItems('experience'),
  ]);
  res.json({ profile, projects, skills, experience });
}));

admin.put('/profile', wrap(async (req, res) => {
  const old = await getSetting('profile');
  const profile = sanitizeProfile(req.body || {});
  await setSetting('profile', profile);
  for (const k of ['photo', 'cv']) if (old[k] !== profile[k]) await deleteUploadIfUnused(old[k]);
  res.json(profile);
}));

for (const name of Object.keys(sanitizers)) {
  const clean = sanitizers[name];
  const check = (data) => required[name].every((k) => data[k]);
  const missing = `Field wajib diisi: ${required[name].join(', ')}`;

  admin.post(`/${name}`, wrap(async (req, res) => {
    const data = clean(req.body || {});
    if (!check(data)) return res.status(400).json({ error: missing });
    res.status(201).json(await insertItem(name, data));
  }));

  // must be registered before /:id
  admin.put(`/${name}/order`, wrap(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter((i) => typeof i === 'string') : [];
    await reorder(name, ids);
    res.json({ ok: true });
  }));

  admin.put(`/${name}/:id`, wrap(async (req, res) => {
    const old = await getItem(name, req.params.id);
    if (!old) return res.status(404).json({ error: 'Data tidak ditemukan' });
    const data = clean(req.body || {});
    if (!check(data)) return res.status(400).json({ error: missing });
    const item = await updateItem(name, old.id, data);
    for (const u of old.images || []) if (!item.images.includes(u)) await deleteUploadIfUnused(u);
    res.json(item);
  }));

  admin.delete(`/${name}/:id`, wrap(async (req, res) => {
    const old = await getItem(name, req.params.id);
    if (!old) return res.status(404).json({ error: 'Data tidak ditemukan' });
    await deleteItem(name, old.id);
    for (const u of old.images || []) await deleteUploadIfUnused(u);
    res.json({ ok: true });
  }));
}

/* uploads */
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif']);
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const kind = req.query.kind === 'cv' ? 'cv' : 'image';
    const ok = kind === 'cv'
      ? ext === '.pdf' && file.mimetype === 'application/pdf'
      : IMAGE_EXT.has(ext) && file.mimetype.startsWith('image/');
    cb(ok ? null : new Error(kind === 'cv' ? 'File CV harus berformat PDF' : 'File harus berupa gambar (png, jpg, webp, gif, avif)'), ok);
  },
});
admin.post('/upload', (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 10 MB' : err.message;
      return res.status(400).json({ error: msg });
    }
    if (!req.file) return res.status(400).json({ error: 'File tidak ditemukan' });
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  });
});

app.use('/api/admin', admin);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

/* ---------- static ---------- */
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false, dotfiles: 'deny' }));
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan pada server' });
});

await initStore();
await initAuth();
app.listen(PORT, () => console.log(`[CMS] Server berjalan di http://localhost:${PORT}`));
