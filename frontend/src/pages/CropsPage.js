import React, { useEffect, useState } from 'react';
import { Plus, Sprout, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cropsAPI, fieldsAPI } from '../services/api';
import { useFarm } from '../context/AppContext';
import { AppLayout, Modal, LoadingSpinner, EmptyState, Badge } from '../components/layout/Layout';
import { format } from 'date-fns';

const STATUSES = ['planned', 'active', 'harvested', 'failed'];
const SEASONS = ['Kharif', 'Rabi', 'Zaid', 'Perennial'];

const CropForm = ({ initial, fields, onSave, onClose }) => {
  const [form, setForm] = useState(initial || {
    field_id: '', crop_name: '', variety: '', season: 'Kharif',
    sowing_date: '', expected_harvest_date: '', area_acres: '', expected_yield_kg: '',
    actual_yield_kg: '', actual_harvest_date: '', status: 'planned', notes: ''
  });
  const [saving, setSaving] = useState(false);

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Crop name *</label>
          <input className="form-input" required value={form.crop_name} onChange={set('crop_name')} placeholder="Paddy, Wheat, Tomato…" />
        </div>
        <div className="form-group">
          <label className="form-label">Variety</label>
          <input className="form-input" value={form.variety} onChange={set('variety')} placeholder="IR-64, HD-2967…" />
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Season</label>
          <select className="form-select" value={form.season} onChange={set('season')}>
            {SEASONS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Field</label>
          <select className="form-select" value={form.field_id} onChange={set('field_id')}>
            <option value="">— No specific field —</option>
            {fields.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
      </div>

      <div className="form-grid-3">
        <div className="form-group">
          <label className="form-label">Area (acres)</label>
          <input className="form-input" type="number" step="0.01" value={form.area_acres} onChange={set('area_acres')} placeholder="5.0" />
        </div>
        <div className="form-group">
          <label className="form-label">Expected yield (kg)</label>
          <input className="form-input" type="number" value={form.expected_yield_kg} onChange={set('expected_yield_kg')} />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={form.status} onChange={set('status')}>
            {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Sowing date</label>
          <input className="form-input" type="date" value={form.sowing_date} onChange={set('sowing_date')} />
        </div>
        <div className="form-group">
          <label className="form-label">Expected harvest</label>
          <input className="form-input" type="date" value={form.expected_harvest_date} onChange={set('expected_harvest_date')} />
        </div>
      </div>

      {form.status === 'harvested' && (
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Actual harvest date</label>
            <input className="form-input" type="date" value={form.actual_harvest_date} onChange={set('actual_harvest_date')} />
          </div>
          <div className="form-group">
            <label className="form-label">Actual yield (kg)</label>
            <input className="form-input" type="number" value={form.actual_yield_kg} onChange={set('actual_yield_kg')} />
          </div>
        </div>
      )}

      <div className="form-group">
        <label className="form-label">Notes</label>
        <textarea className="form-textarea" value={form.notes} onChange={set('notes')} rows={2} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Update crop' : 'Add crop'}
        </button>
      </div>
    </form>
  );
};

export const CropsPage = () => {
  const { activeFarm } = useFarm();
  const [crops, setCrops] = useState([]);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');

  const load = async () => {
    if (!activeFarm) return;
    setLoading(true);
    try {
      const [cr, fl] = await Promise.all([
        cropsAPI.getAll(activeFarm, statusFilter ? { status: statusFilter } : {}),
        fieldsAPI.getAll(activeFarm),
      ]);
      setCrops(cr.data);
      setFields(fl.data);
    } catch { toast.error('Failed to load crops'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [activeFarm, statusFilter]);

  const handleCreate = async (data) => {
    await cropsAPI.create(activeFarm, data);
    toast.success('Crop added');
    load();
  };

  const handleUpdate = async (data) => {
    await cropsAPI.update(activeFarm, modal.crop.id, data);
    toast.success('Crop updated');
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this crop?')) return;
    await cropsAPI.delete(activeFarm, id);
    toast.success('Crop deleted');
    load();
  };

  const daysLeft = (date) => {
    if (!date) return null;
    const diff = Math.ceil((new Date(date) - new Date()) / 86400000);
    return diff;
  };

  return (
    <AppLayout title="Crops">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Crops</h2>
          <p>Manage your crop cycles and yield tracking</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'create' })}>
          <Plus size={16} /> Add crop
        </button>
      </div>

      <div className="filter-bar">
        {['', ...STATUSES].map(s => (
          <button key={s} className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter(s)}>
            {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Crop</th>
                  <th>Season</th>
                  <th>Field</th>
                  <th>Area</th>
                  <th>Sown</th>
                  <th>Harvest</th>
                  <th>Yield</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {crops.length === 0 ? (
                  <tr><td colSpan={9}>
                    <EmptyState icon={Sprout} title="No crops yet" desc="Add your first crop to start tracking." />
                  </td></tr>
                ) : crops.map(c => {
                  const days = daysLeft(c.expected_harvest_date);
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.crop_name}</div>
                        {c.variety && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.variety}</div>}
                      </td>
                      <td>{c.season}</td>
                      <td>{c.field_name || '—'}</td>
                      <td>{c.area_acres ? `${c.area_acres} ac` : '—'}</td>
                      <td>{c.sowing_date ? format(new Date(c.sowing_date), 'dd MMM yy') : '—'}</td>
                      <td>
                        {c.expected_harvest_date ? (
                          <div>
                            <div>{format(new Date(c.expected_harvest_date), 'dd MMM yy')}</div>
                            {c.status === 'active' && days !== null && (
                              <div style={{ fontSize: '0.72rem', color: days < 7 ? 'var(--red-500)' : 'var(--text-muted)' }}>
                                {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`}
                              </div>
                            )}
                          </div>
                        ) : '—'}
                      </td>
                      <td>
                        {c.actual_yield_kg ? `${c.actual_yield_kg} kg` :
                          c.expected_yield_kg ? `~${c.expected_yield_kg} kg` : '—'}
                      </td>
                      <td><Badge status={c.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'edit', crop: c })}>
                            <Edit2 size={13} />
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)}
        title={modal?.type === 'edit' ? 'Edit crop' : 'Add new crop'}>
        {modal && (
          <CropForm
            initial={modal.crop}
            fields={fields}
            onSave={modal.type === 'edit' ? handleUpdate : handleCreate}
            onClose={() => setModal(null)}
          />
        )}
      </Modal>
    </AppLayout>
  );
};
