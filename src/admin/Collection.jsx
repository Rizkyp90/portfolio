import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { api } from '../lib/api';
import { Button, IconButton, Modal, useToast } from './ui';

/**
 * Generic CRUD manager for an ordered collection (projects, skills, experience).
 * props: endpoint ('projects'), items, reload(), title, blank() -> new item,
 *        Form({value,onChange}), Row(item) -> node, modalTitle(item)
 */
export default function Collection({ endpoint, items, reload, title, addLabel, blank, Form, Row, grid }) {
  const [editing, setEditing] = useState(null); // item draft (id undefined => new)
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const base = `/api/admin/${endpoint}`;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing.id) await api.put(`${base}/${editing.id}`, editing);
      else await api.post(base, editing);
      await reload();
      setEditing(null);
      toast('Tersimpan');
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm('Hapus item ini? Tindakan tidak bisa dibatalkan.')) return;
    try {
      await api.del(`${base}/${item.id}`);
      await reload();
      toast('Terhapus');
    } catch (err) { toast(err.message, 'err'); }
  };

  const move = async (i, d) => {
    const ids = items.map((x) => x.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    try {
      await api.put(`${base}/order`, { ids });
      await reload();
    } catch (err) { toast(err.message, 'err'); }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{title} <span className="text-sm font-normal text-gray-500">({items.length})</span></h1>
        <Button onClick={() => setEditing(blank())}><Plus size={16} /> {addLabel}</Button>
      </div>

      {items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-gray-500">Belum ada data.</div>
      )}

      <div className={grid ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-2'}>
        {items.map((item, i) => (
          <div key={item.id} className="flex flex-col gap-2 rounded-xl border border-white/10 bg-card p-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">{Row(item)}</div>
            <div className="flex shrink-0 items-center justify-end">
              <IconButton label="Naik" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></IconButton>
              <IconButton label="Turun" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></IconButton>
              <IconButton label="Edit" onClick={() => setEditing(structuredClone(item))}><Pencil size={16} /></IconButton>
              <IconButton danger label="Hapus" onClick={() => remove(item)}><Trash2 size={16} /></IconButton>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <Modal title={editing.id ? `Edit ${title}` : addLabel} onClose={() => !saving && setEditing(null)}>
          <form onSubmit={save} className="space-y-5">
            <Form value={editing} onChange={setEditing} />
            <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Batal</Button>
              <Button type="submit" loading={saving}>Simpan</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
