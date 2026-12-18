import React, { useCallback, useEffect, useState } from 'react';
import { FolderKanban, UserCircle, Wrench, Briefcase, Settings, LogOut, ExternalLink, Menu, X, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { ToastProvider, Button, Field, Input, Card } from './ui';
import { ProjectsPage, SkillsPage, ExperiencePage, ProfilePage, SettingsPage } from './pages';

const TABS = [
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'profile', label: 'Profil & Konten', icon: UserCircle },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

function Login({ onDone }) {
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api.post('/api/auth/login', f);
      onDone();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <h1 className="mb-1 text-2xl font-bold">Admin <span className="text-primary">Login</span></h1>
        <p className="mb-6 text-sm text-gray-500">Kelola konten portfolio kamu.</p>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Username"><Input autoFocus required autoComplete="username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></Field>
          <Field label="Password"><Input type="password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
          <Button type="submit" loading={busy} className="w-full">Masuk</Button>
        </form>
      </Card>
    </div>
  );
}

function Dashboard({ onLogout }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState(() => TABS.find((t) => t.id === location.hash.slice(1))?.id || 'projects');
  const [menu, setMenu] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await api.get('/api/admin/data'));
    } catch (e) {
      if (e.status === 401) onLogout();
    }
  }, [onLogout]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reload(); }, [reload]);

  const go = (id) => { setTab(id); window.history.replaceState(null, "", `#${id}`); setMenu(false); window.scrollTo(0, 0); };
  const logout = async () => { await api.post('/api/auth/logout'); onLogout(); };

  const nav = (
    <nav className="flex-1 space-y-1">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => go(id)}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            tab === id ? 'bg-primary text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
          }`}
        >
          <Icon size={18} /> {label}
        </button>
      ))}
    </nav>
  );
  const footer = (
    <div className="space-y-1 border-t border-white/10 pt-3">
      <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-400 hover:bg-white/5 hover:text-white">
        <ExternalLink size={18} /> Lihat website
      </a>
      <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-400 hover:bg-red-500/10 hover:text-red-300">
        <LogOut size={18} /> Keluar
      </button>
    </div>
  );

  const page = {
    projects: ProjectsPage, profile: ProfilePage, skills: SkillsPage, experience: ExperiencePage, settings: SettingsPage,
  }[tab];
  const Page = page;

  return (
    <div className="min-h-screen lg:flex">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-darker p-4 lg:flex">
        <div className="mb-8 px-3 text-xl font-bold">CMS<span className="text-primary">.</span></div>
        {nav}{footer}
      </aside>

      {/* mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-darker px-4 py-3 lg:hidden">
        <span className="text-lg font-bold">CMS<span className="text-primary">.</span></span>
        <button aria-label="Menu" onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
      </header>
      {menu && (
        <div className="fixed inset-x-0 top-[53px] z-30 flex flex-col gap-2 border-b border-white/10 bg-darker p-4 lg:hidden">
          {nav}{footer}
        </div>
      )}

      <main className="min-w-0 flex-1 p-4 md:p-8">
        {!data ? (
          <div className="flex justify-center py-24 text-primary"><Loader2 className="animate-spin" /></div>
        ) : (
          <Page key={tab} data={data} reload={reload} />
        )}
      </main>
    </div>
  );
}

export default function AdminApp() {
  const [state, setState] = useState('checking'); // checking | out | in
  useEffect(() => {
    document.title = 'Admin | Portfolio CMS';
    api.get('/api/auth/me').then(() => setState('in')).catch(() => setState('out'));
  }, []);

  return (
    <ToastProvider>
      <div className="min-h-screen bg-dark text-white">
        {state === 'checking' && null}
        {state === 'out' && <Login onDone={() => setState('in')} />}
        {state === 'in' && <Dashboard onLogout={() => setState('out')} />}
      </div>
    </ToastProvider>
  );
}
