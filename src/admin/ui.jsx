/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { X, Upload, Loader2, Trash2, ArrowUp, ArrowDown, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';

/* ---------- toast ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef();
  const show = useCallback((message, type = 'ok') => {
    clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[100] flex items-center gap-2 rounded-xl border px-4 py-3 text-sm shadow-2xl ${
            toast.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-950 text-emerald-200'
              : 'border-red-500/30 bg-red-950 text-red-200'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {toast.message}
        </div>
      )}
    </ToastCtx.Provider>
  );
}

/* ---------- basic controls ---------- */
const inputCls =
  'w-full rounded-lg border border-white/10 bg-darker px-3 py-2 text-sm text-white placeholder-gray-600 outline-none transition focus:border-primary focus:ring-1 focus:ring-primary';

export const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
  </label>
);

export const Input = (props) => <input {...props} className={`${inputCls} ${props.className || ''}`} />;
export const Textarea = ({ rows = 4, ...props }) => (
  <textarea rows={rows} {...props} className={`${inputCls} resize-y leading-relaxed ${props.className || ''}`} />
);
export const Select = ({ children, ...props }) => (
  <select {...props} className={`${inputCls} ${props.className || ''}`}>{children}</select>
);

export const Button = ({ variant = 'primary', loading, children, className = '', ...props }) => {
  const styles = {
    primary: 'bg-primary text-white hover:bg-secondary',
    ghost: 'border border-white/10 text-gray-300 hover:border-primary/50 hover:text-white',
    danger: 'border border-red-500/30 text-red-300 hover:bg-red-500/10',
  };
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  );
};

export const IconButton = ({ children, label, danger, ...props }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    {...props}
    className={`rounded-md p-1.5 text-gray-400 transition disabled:opacity-30 ${
      danger ? 'hover:bg-red-500/10 hover:text-red-300' : 'hover:bg-white/10 hover:text-white'
    }`}
  >
    {children}
  </button>
);

export const Card = ({ children, className = '' }) => (
  <div className={`rounded-2xl border border-white/10 bg-card p-5 md:p-6 ${className}`}>{children}</div>
);

export const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-3 sm:p-8">
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
    <div className="relative z-10 w-full max-w-3xl rounded-2xl border border-white/10 bg-dark">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <h3 className="text-lg font-bold">{title}</h3>
        <IconButton label="Tutup" onClick={onClose}><X size={18} /></IconButton>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>
);

/* ---------- upload ---------- */
export function ImageUploader({ value, onChange, kind = 'image', label = 'Unggah gambar' }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const ref = useRef();

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const { url } = await api.upload(file, kind);
      onChange(url);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      {kind === 'image' && (
        <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-darker text-xs text-gray-600">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : 'Kosong'}
        </div>
      )}
      <div className="min-w-0 flex-1">
        {kind === 'cv' && value && (
          <a href={value} target="_blank" rel="noreferrer" className="mb-2 block truncate text-sm text-primary underline">
            {value}
          </a>
        )}
        <input ref={ref} type="file" hidden onChange={pick} accept={kind === 'cv' ? 'application/pdf' : 'image/*'} />
        <div className="flex gap-2">
          <Button type="button" variant="ghost" loading={busy} onClick={() => ref.current.click()}>
            <Upload size={15} /> {value ? 'Ganti' : label}
          </Button>
          {value && (
            <Button type="button" variant="danger" onClick={() => onChange('')}>Hapus</Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function MultiImageUploader({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const ref = useRef();

  const add = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    const urls = [];
    for (const f of files) {
      try { urls.push((await api.upload(f)).url); } catch (err) { toast(`${f.name}: ${err.message}`, 'err'); }
    }
    if (urls.length) onChange([...value, ...urls]);
    setBusy(false);
  };
  const move = (i, d) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {value.map((url, i) => (
          <div key={url} className="overflow-hidden rounded-lg border border-white/10 bg-darker">
            <div className="relative aspect-video">
              <img src={url} alt="" className="h-full w-full object-cover" />
              {i === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold">COVER</span>
              )}
            </div>
            <div className="flex justify-between p-1">
              <div>
                <IconButton label="Geser ke kiri" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} className="-rotate-90" /></IconButton>
                <IconButton label="Geser ke kanan" disabled={i === value.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} className="-rotate-90" /></IconButton>
              </div>
              <IconButton danger label="Hapus gambar" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={14} /></IconButton>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => ref.current.click()}
          disabled={busy}
          className="flex aspect-video flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/20 text-sm text-gray-400 transition hover:border-primary hover:text-primary disabled:opacity-50"
        >
          {busy ? <Loader2 className="animate-spin" size={20} /> : <Plus size={20} />}
          Tambah gambar
        </button>
      </div>
      <input ref={ref} type="file" multiple hidden accept="image/*" onChange={add} />
      <p className="mt-2 text-xs text-gray-500">Gambar pertama dipakai sebagai cover di kartu project. Maks 10 MB per gambar.</p>
    </div>
  );
}

/* ---------- tags & list of strings ---------- */
export function TagInput({ value, onChange, placeholder = 'Ketik lalu Enter' }) {
  const [text, setText] = useState('');
  const add = () => {
    const t = text.trim();
    if (t && !value.some((v) => v.toLowerCase() === t.toLowerCase())) onChange([...value, t]);
    setText('');
  };
  return (
    <div className="rounded-lg border border-white/10 bg-darker p-2 focus-within:border-primary">
      <div className="flex flex-wrap gap-1.5">
        {value.map((t) => (
          <span key={t} className="flex items-center gap-1 rounded-md bg-primary/15 px-2 py-1 text-xs text-primary">
            {t}
            <button type="button" aria-label={`Hapus ${t}`} onClick={() => onChange(value.filter((v) => v !== t))}><X size={12} /></button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
            if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={add}
          placeholder={value.length ? '' : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder-gray-600"
        />
      </div>
    </div>
  );
}

export function StringListEditor({ value, onChange, placeholder, rows = 2, addLabel = 'Tambah' }) {
  const set = (i, v) => onChange(value.map((x, j) => (j === i ? v : x)));
  const move = (i, d) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {value.map((v, i) => (
        <div key={i} className="flex items-start gap-2">
          <Textarea rows={rows} value={v} placeholder={placeholder} onChange={(e) => set(i, e.target.value)} />
          <div className="flex flex-col">
            <IconButton label="Naik" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></IconButton>
            <IconButton label="Turun" disabled={i === value.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></IconButton>
            <IconButton danger label="Hapus" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={14} /></IconButton>
          </div>
        </div>
      ))}
      <Button type="button" variant="ghost" onClick={() => onChange([...value, ''])}><Plus size={15} /> {addLabel}</Button>
    </div>
  );
}
