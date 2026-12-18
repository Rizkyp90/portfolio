import React, { useState } from 'react';
import { Eye, EyeOff, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { skillIcons, getSkillIcon } from '../lib/skillIcons';
import Collection from './Collection';
import {
  Card, Field, Input, Textarea, Select, Button, TagInput, StringListEditor,
  ImageUploader, MultiImageUploader, useToast,
} from './ui';

/* ================= Projects ================= */
const ProjectForm = ({ value: v, onChange }) => {
  const set = (k) => (val) => onChange({ ...v, [k]: val });
  const ev = (k) => (e) => set(k)(e.target.value);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Judul *"><Input required value={v.title} onChange={ev('title')} maxLength={150} /></Field>
        <Field label="Kategori *" hint="Dipakai sebagai tab filter di portfolio">
          <Input required list="cats" value={v.category} onChange={ev('category')} maxLength={60} />
        </Field>
      </div>
      <Field label="Deskripsi"><Textarea rows={5} value={v.description} onChange={ev('description')} maxLength={3000} /></Field>
      <Field label="Tech stack" hint="Enter atau koma untuk menambah"><TagInput value={v.tags} onChange={set('tags')} /></Field>
      <Field label="Link Live Demo" hint="Harus diawali http:// atau https://">
        <Input type="url" value={v.link} onChange={ev('link')} placeholder="https://" />
      </Field>
      <Field label="Gambar"><MultiImageUploader value={v.images} onChange={set('images')} /></Field>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-300">
        <input type="checkbox" checked={v.published} onChange={(e) => set('published')(e.target.checked)} className="h-4 w-4 accent-primary" />
        Tampilkan di portfolio (publish)
      </label>
    </>
  );
};

export const ProjectsPage = ({ data, reload }) => (
  <>
    <datalist id="cats">{[...new Set(data.projects.map((p) => p.category))].map((c) => <option key={c} value={c} />)}</datalist>
    <Collection
      endpoint="projects" title="Projects" addLabel="Tambah project"
      items={data.projects} reload={reload}
      blank={() => ({ title: '', category: '', description: '', tags: [], link: '', images: [], published: true })}
      Form={ProjectForm}
      Row={(p) => (
        <div className="flex items-center gap-3">
          <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-darker">
            {p.images[0] && <img src={p.images[0]} alt="" className="h-full w-full object-cover" />}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold">{p.title}</p>
            <p className="truncate text-xs text-primary">{p.category}</p>
            {!p.published && <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-yellow-400"><EyeOff size={11} /> Draft</span>}
          </div>
        </div>
      )}
    />
  </>
);

/* ================= Skills ================= */
const LEVELS = ['Basic', 'Medium', 'Advanced', 'Expert'];
const SkillForm = ({ value: v, onChange }) => {
  const { Icon, color } = getSkillIcon(v.icon);
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Nama *"><Input required value={v.name} maxLength={60} onChange={(e) => onChange({ ...v, name: e.target.value })} /></Field>
      <Field label="Level">
        <Select value={v.level} onChange={(e) => onChange({ ...v, level: e.target.value })}>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </Select>
      </Field>
      <Field label="Ikon">
        <div className="flex items-center gap-2">
          <span className="text-2xl" style={{ color }}><Icon /></span>
          <Select value={v.icon} onChange={(e) => onChange({ ...v, icon: e.target.value })}>
            {Object.entries(skillIcons).map(([k, i]) => <option key={k} value={k}>{i.label}</option>)}
          </Select>
        </div>
      </Field>
    </div>
  );
};

export const SkillsPage = ({ data, reload }) => (
  <Collection
    endpoint="skills" title="Skills" addLabel="Tambah skill" grid
    items={data.skills} reload={reload}
    blank={() => ({ name: '', level: 'Medium', icon: 'code' })}
    Form={SkillForm}
    Row={(s) => {
      const { Icon, color } = getSkillIcon(s.icon);
      return (
        <div className="flex items-center gap-3">
          <span className="text-2xl" style={{ color }}><Icon /></span>
          <div><p className="font-semibold">{s.name}</p><p className="text-xs text-gray-500">{s.level}</p></div>
        </div>
      );
    }}
  />
);

/* ================= Experience ================= */
const ExperienceForm = ({ value: v, onChange }) => {
  const set = (k) => (e) => onChange({ ...v, [k]: e.target.value });
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipe">
          <Select value={v.type} onChange={set('type')}>
            <option value="experience">Pengalaman kerja</option>
            <option value="education">Pendidikan</option>
          </Select>
        </Field>
        <Field label="Periode" hint="Contoh: Okt 2025 - Sekarang"><Input value={v.date} onChange={set('date')} maxLength={60} /></Field>
      </div>
      <Field label="Posisi / Jurusan *"><Input required value={v.title} onChange={set('title')} maxLength={200} /></Field>
      <Field label="Perusahaan / Institusi"><Input value={v.company} onChange={set('company')} maxLength={200} /></Field>
      <Field label="Poin-poin">
        <StringListEditor value={v.points} onChange={(points) => onChange({ ...v, points })} addLabel="Tambah poin" />
      </Field>
    </>
  );
};

export const ExperiencePage = ({ data, reload }) => (
  <Collection
    endpoint="experience" title="Experience & Education" addLabel="Tambah data"
    items={data.experience} reload={reload}
    blank={() => ({ type: 'experience', title: '', company: '', date: '', points: [] })}
    Form={ExperienceForm}
    Row={(x) => (
      <div>
        <p className="truncate font-semibold">{x.title}</p>
        <p className="truncate text-sm text-gray-400">{x.company} · <span className="text-primary">{x.date}</span></p>
        <p className="text-[11px] uppercase tracking-wider text-gray-600">{x.type === 'education' ? 'Pendidikan' : 'Pengalaman'}</p>
      </div>
    )}
  />
);

/* ================= Profile ================= */
export function ProfilePage({ data, reload }) {
  const [p, setP] = useState(data.profile);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const ev = (k) => (e) => setP({ ...p, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      setP(await api.put('/api/admin/profile', p));
      await reload();
      toast('Profil tersimpan');
    } catch (err) { toast(err.message, 'err'); } finally { setSaving(false); }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Profil & Konten</h1>
        <Button type="submit" loading={saving}>Simpan perubahan</Button>
      </div>

      <Card className="space-y-4">
        <h2 className="font-bold text-primary">Hero</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Teks sapaan"><Input value={p.greeting} onChange={ev('greeting')} /></Field>
          <Field label="Logo navbar" hint="Singkatan di pojok kiri atas"><Input value={p.brand} onChange={ev('brand')} maxLength={20} /></Field>
          <Field label="Nama"><Input value={p.name} onChange={ev('name')} /></Field>
          <Field label="Posisi / Role"><Input value={p.role} onChange={ev('role')} /></Field>
        </div>
        <Field label="Tagline"><Textarea rows={2} value={p.tagline} onChange={ev('tagline')} /></Field>
        <Field label="Judul tab browser"><Input value={p.siteTitle} onChange={ev('siteTitle')} /></Field>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-bold text-primary">About Me</h2>
        <Field label="Foto profil"><ImageUploader value={p.photo} onChange={(photo) => setP({ ...p, photo })} /></Field>
        <Field label="Paragraf" hint="Tulis **teks** untuk menebalkan / menyorot kata.">
          <StringListEditor rows={4} value={p.aboutParagraphs} onChange={(aboutParagraphs) => setP({ ...p, aboutParagraphs })} addLabel="Tambah paragraf" />
        </Field>
        <Field label="CV (PDF)"><ImageUploader kind="cv" label="Unggah CV" value={p.cv} onChange={(cv) => setP({ ...p, cv })} /></Field>
        <Field label="Pengantar bagian Skills"><Input value={p.skillsIntro} onChange={ev('skillsIntro')} /></Field>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-bold text-primary">Kontak & Sosial Media</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email"><Input type="email" value={p.email} onChange={ev('email')} /></Field>
          <Field label="Lokasi"><Input value={p.location} onChange={ev('location')} /></Field>
          <Field label="Instagram (URL)"><Input type="url" value={p.instagram} onChange={ev('instagram')} placeholder="https://" /></Field>
          <Field label="LinkedIn (URL)"><Input type="url" value={p.linkedin} onChange={ev('linkedin')} placeholder="https://" /></Field>
          <Field label="GitHub (URL)"><Input type="url" value={p.github} onChange={ev('github')} placeholder="https://" /></Field>
          <Field label="Web3Forms access key" hint="Untuk form kontak. Dapatkan di web3forms.com"><Input value={p.web3formsKey} onChange={ev('web3formsKey')} /></Field>
        </div>
        <Field label="Judul ajakan kontak"><Input value={p.contactTitle} onChange={ev('contactTitle')} /></Field>
        <Field label="Sub-judul ajakan kontak"><Textarea rows={2} value={p.contactSubtitle} onChange={ev('contactSubtitle')} /></Field>
        <Field label="Teks footer" hint="Tahun otomatis ditambahkan di depan"><Input value={p.footerText} onChange={ev('footerText')} /></Field>
      </Card>

      <div className="flex justify-end"><Button type="submit" loading={saving}>Simpan perubahan</Button></div>
    </form>
  );
}

/* ================= Settings ================= */
export function SettingsPage() {
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [show, setShow] = useState(false);
  const toast = useToast();

  const submit = async (e) => {
    e.preventDefault();
    if (f.next !== f.confirm) return toast('Konfirmasi password tidak sama', 'err');
    setSaving(true);
    try {
      await api.post('/api/auth/password', { current: f.current, next: f.next });
      setF({ current: '', next: '', confirm: '' });
      toast('Password diganti. Sesi di perangkat lain otomatis keluar.');
    } catch (err) { toast(err.message, 'err'); } finally { setSaving(false); }
  };
  const t = show ? 'text' : 'password';

  return (
    <div className="max-w-md">
      <h1 className="mb-6 text-2xl font-bold">Pengaturan</h1>
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <h2 className="font-bold text-primary">Ganti password</h2>
          <Field label="Password saat ini"><Input type={t} required autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></Field>
          <Field label="Password baru" hint="Minimal 8 karakter"><Input type={t} required minLength={8} autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
          <Field label="Ulangi password baru"><Input type={t} required autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
          <button type="button" className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white" onClick={() => setShow(!show)}>
            {show ? <EyeOff size={14} /> : <Eye size={14} />} {show ? 'Sembunyikan' : 'Tampilkan'} password
          </button>
          <Button type="submit" loading={saving}>Ganti password</Button>
        </form>
      </Card>
    </div>
  );
}
