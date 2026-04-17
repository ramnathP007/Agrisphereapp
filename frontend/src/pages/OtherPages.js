import React, { useEffect, useState } from 'react';
import { Plus, ShoppingCart, Trash2, Edit2, Package, Users, PiggyBank, ListTodo, Settings, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { marketAPI, labourAPI, livestockAPI, inventoryAPI, tasksAPI, farmsAPI, fieldsAPI, cropsAPI } from '../services/api';
import { useFarm, useAuth } from '../context/AppContext';
import { AppLayout, Modal, LoadingSpinner, EmptyState, Badge } from '../components/layout/Layout';
import { format } from 'date-fns';

const fmt = v => `₹${parseFloat(v || 0).toLocaleString('en-IN')}`;

// ── MARKETPLACE ──────────────────────────────────
export const MarketplacePage = () => {
  const { activeFarm, farms } = useFarm();
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await marketAPI.getListings(search ? { product_type: search } : {});
      setListings(res.data);
    } catch { toast.error('Failed to load marketplace'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleOrder = async (listingId, quantity) => {
    try {
      await marketAPI.placeOrder(listingId, { quantity });
      toast.success('Order placed!');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Order failed'); }
  };

  const ListingForm = ({ onClose }) => {
    const [form, setForm] = useState({ farm_id: activeFarm, product_name: '', unit: 'kg', quantity_available: '', price_per_unit: '', quality_grade: 'A', description: '', available_until: '' });
    const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
    const handleSubmit = async (e) => {
      e.preventDefault();
      try { await marketAPI.create(form); toast.success('Listed!'); load(); onClose(); }
      catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    };
    return (
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Product name *</label><input className="form-input" required value={form.product_name} onChange={set('product_name')} placeholder="Paddy, Tomato…" /></div>
          <div className="form-group"><label className="form-label">Unit</label>
            <select className="form-select" value={form.unit} onChange={set('unit')}>
              {['kg','quintal','ton','litre','dozen','piece'].map(u => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Quantity *</label><input className="form-input" type="number" required value={form.quantity_available} onChange={set('quantity_available')} /></div>
          <div className="form-group"><label className="form-label">Price per {form.unit} (₹) *</label><input className="form-input" type="number" required value={form.price_per_unit} onChange={set('price_per_unit')} /></div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Quality grade</label>
            <select className="form-select" value={form.quality_grade} onChange={set('quality_grade')}>
              {['A+','A','B','C'].map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Available until</label><input className="form-input" type="date" value={form.available_until} onChange={set('available_until')} /></div>
        </div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={set('description')} rows={2} /></div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">List for sale</button>
        </div>
      </form>
    );
  };

  return (
    <AppLayout title="Marketplace">
      <div className="page-header">
        <div className="page-header-left"><h2>Marketplace</h2><p>Buy and sell farm produce directly</p></div>
        {user?.role === 'owner' && <button className="btn btn-primary" onClick={() => setModal('create')}><Plus size={16} /> List produce</button>}
      </div>
      <div className="filter-bar">
        <input className="form-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search produce…" style={{ maxWidth: 280 }} />
        <button className="btn btn-secondary" onClick={load}>Search</button>
      </div>
      {loading ? <LoadingSpinner /> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {listings.length === 0 ? <div style={{ gridColumn: '1/-1' }}><EmptyState icon={ShoppingCart} title="No listings" desc="Be the first to list your produce." /></div>
            : listings.map(l => (
              <div key={l.id} className="card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div><div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{l.product_name}</div><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{l.farm_name} · {l.farm_location}</div></div>
                  <span className="badge badge-green">Grade {l.quality_grade}</span>
                </div>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--green-700)', margin: '8px 0' }}>
                  {fmt(l.price_per_unit)} <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>/ {l.unit}</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                  {l.quantity_available} {l.unit} available · Seller: {l.seller_name}
                </div>
                {l.description && <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 12 }}>{l.description}</p>}
                {user?.id !== l.seller_id && (
                  <button className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => { const q = prompt('Enter quantity to order:'); if (q && parseFloat(q) > 0) handleOrder(l.id, parseFloat(q)); }}>
                    Place order
                  </button>
                )}
                {user?.id === l.seller_id && (
                  <button className="btn btn-danger btn-sm" style={{ width: '100%', justifyContent: 'center' }}
                    onClick={async () => { await marketAPI.delete(l.id); toast.success('Removed'); load(); }}>
                    Remove listing
                  </button>
                )}
              </div>
            ))}
        </div>
      )}
      <Modal open={modal === 'create'} onClose={() => setModal(null)} title="List produce for sale">
        <ListingForm onClose={() => setModal(null)} />
      </Modal>
    </AppLayout>
  );
};

// ── LABOUR ───────────────────────────────────────
export const LabourPage = () => {
  const { activeFarm, farmDetails } = useFarm();
  const [attendance, setAttendance] = useState([]);
  const [wages, setWages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('attendance');
  const today = format(new Date(), 'yyyy-MM-dd');

  const workers = farmDetails?.members?.filter(m => m.farm_role === 'worker') || [];

  const load = async () => {
    if (!activeFarm) return;
    setLoading(true);
    try {
      const [att, wg] = await Promise.all([
        labourAPI.getAttendance(activeFarm, { from_date: today, to_date: today }),
        labourAPI.getWages(activeFarm),
      ]);
      setAttendance(att.data);
      setWages(wg.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [activeFarm]);

  const markAll = async (status) => {
    const records = workers.map(w => ({
      worker_id: w.id, attendance_date: today, status, wage_for_day: status === 'present' ? w.daily_wage : status === 'half_day' ? (w.daily_wage / 2) : 0
    }));
    try { await labourAPI.bulkMark(activeFarm, { records }); toast.success('Attendance marked'); load(); }
    catch { toast.error('Failed'); }
  };

  const markOne = async (workerId, status) => {
    const worker = workers.find(w => w.id === workerId);
    try {
      await labourAPI.markAttendance(activeFarm, {
        worker_id: workerId, attendance_date: today, status,
        wage_for_day: status === 'present' ? worker?.daily_wage : status === 'half_day' ? (worker?.daily_wage / 2) : 0
      });
      toast.success('Updated'); load();
    } catch { toast.error('Failed'); }
  };

  const attMap = Object.fromEntries(attendance.map(a => [a.worker_id, a]));

  return (
    <AppLayout title="Labour">
      <div className="page-header">
        <div className="page-header-left"><h2>Labour Management</h2><p>Track attendance and wages</p></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => markAll('present')}>Mark All Present</button>
          <button className="btn btn-secondary btn-sm" onClick={() => markAll('absent')}>Mark All Absent</button>
        </div>
      </div>

      <div className="tabs">
        {['attendance', 'wages'].map(t => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : tab === 'attendance' ? (
        <div className="card">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <span className="card-title">Today — {format(new Date(), 'dd MMMM yyyy')}</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Worker</th><th>Phone</th><th>Daily wage</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {workers.length === 0 ? <tr><td colSpan={5}><EmptyState icon={Users} title="No workers" desc="Add workers via Farm Settings." /></td></tr>
                  : workers.map(w => {
                    const a = attMap[w.id];
                    return (
                      <tr key={w.id}>
                        <td style={{ fontWeight: 500 }}>{w.name}</td>
                        <td>{w.phone || '—'}</td>
                        <td>{w.daily_wage ? fmt(w.daily_wage) : '—'}</td>
                        <td>{a ? <Badge status={a.status} /> : <span className="badge badge-gray">Not marked</span>}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {['present','absent','half_day'].map(s => (
                              <button key={s} className={`btn btn-sm ${a?.status === s ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => markOne(w.id, s)}>
                                {s === 'half_day' ? 'Half' : s.charAt(0).toUpperCase() + s.slice(1)}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-header"><span className="card-title">Monthly wage summary</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Worker</th><th>Days present</th><th>Half days</th><th>Days absent</th><th>Daily rate</th><th>Total wages</th></tr></thead>
              <tbody>
                {wages.map(w => (
                  <tr key={w.id}>
                    <td style={{ fontWeight: 500 }}>{w.name}</td>
                    <td style={{ color: 'var(--green-700)', fontWeight: 600 }}>{w.days_present || 0}</td>
                    <td style={{ color: 'var(--amber-600)' }}>{w.half_days || 0}</td>
                    <td style={{ color: 'var(--red-500)' }}>{w.days_absent || 0}</td>
                    <td>{w.daily_rate ? fmt(w.daily_rate) : '—'}</td>
                    <td style={{ fontWeight: 700, color: 'var(--green-700)' }}>{fmt(w.total_wages)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

// ── TASKS ────────────────────────────────────────
export const TasksPage = () => {
  const { activeFarm, farmDetails } = useFarm();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [statusFilter, setStatusFilter] = useState('pending');

  const workers = farmDetails?.members || [];
  const fields = farmDetails?.fields || [];

  const load = async () => {
    if (!activeFarm) return;
    setLoading(true);
    try {
      const res = await tasksAPI.getAll(activeFarm, statusFilter ? { status: statusFilter } : {});
      setTasks(res.data);
    } catch { toast.error('Failed to load tasks'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [activeFarm, statusFilter]);

  const TaskForm = ({ initial, onClose, onSave }) => {
    const [form, setForm] = useState(initial || {
      title: '', description: '', task_type: '', priority: 'medium',
      assigned_to: '', field_id: '', scheduled_date: '', estimated_hours: '', status: 'pending'
    });
    const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
    return (
      <form onSubmit={async e => { e.preventDefault(); await onSave(form); onClose(); }}>
        <div className="form-group"><label className="form-label">Task title *</label><input className="form-input" required value={form.title} onChange={set('title')} placeholder="Irrigate field A, Apply fertilizer…" /></div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Type</label><input className="form-input" value={form.task_type} onChange={set('task_type')} placeholder="Irrigation, Spraying…" /></div>
          <div className="form-group"><label className="form-label">Priority</label>
            <select className="form-select" value={form.priority} onChange={set('priority')}>
              {['low','medium','high','urgent'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Assign to</label>
            <select className="form-select" value={form.assigned_to} onChange={set('assigned_to')}>
              <option value="">— Unassigned —</option>
              {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Field</label>
            <select className="form-select" value={form.field_id} onChange={set('field_id')}>
              <option value="">— No field —</option>
              {fields.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Scheduled date</label><input className="form-input" type="date" value={form.scheduled_date} onChange={set('scheduled_date')} /></div>
          <div className="form-group"><label className="form-label">Est. hours</label><input className="form-input" type="number" step="0.5" value={form.estimated_hours} onChange={set('estimated_hours')} /></div>
        </div>
        {initial && <div className="form-group"><label className="form-label">Status</label>
          <select className="form-select" value={form.status} onChange={set('status')}>
            {['pending','in_progress','completed','cancelled'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
          </select>
        </div>}
        <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.description} onChange={set('description')} rows={2} /></div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save task</button>
        </div>
      </form>
    );
  };

  return (
    <AppLayout title="Field Tasks">
      <div className="page-header">
        <div className="page-header-left"><h2>Field Tasks</h2><p>Assign and track daily farm operations</p></div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'create' })}><Plus size={16} /> New task</button>
      </div>
      <div className="filter-bar">
        {[['', 'All'], ['pending', 'Pending'], ['in_progress', 'In Progress'], ['completed', 'Completed']].map(([v, l]) => (
          <button key={v} className={`btn btn-sm ${statusFilter === v ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setStatusFilter(v)}>{l}</button>
        ))}
      </div>
      {loading ? <LoadingSpinner /> : (
        <div className="card"><div className="table-wrap"><table>
          <thead><tr><th>Task</th><th>Type</th><th>Assigned to</th><th>Scheduled</th><th>Priority</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {tasks.length === 0 ? <tr><td colSpan={7}><EmptyState icon={ListTodo} title="No tasks" desc="Create a task to assign work to your team." /></td></tr>
              : tasks.map(t => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 500 }}>{t.title}</td>
                  <td>{t.task_type || '—'}</td>
                  <td>{t.assigned_to_name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                  <td>{t.scheduled_date ? format(new Date(t.scheduled_date), 'dd MMM') : '—'}</td>
                  <td><Badge status={t.priority} /></td>
                  <td><Badge status={t.status} /></td>
                  <td><div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'edit', task: t })}><Edit2 size={13} /></button>
                    <button className="btn btn-danger btn-sm" onClick={async () => { if (window.confirm('Delete?')) { await tasksAPI.delete(activeFarm, t.id); load(); } }}><Trash2 size={13} /></button>
                  </div></td>
                </tr>
              ))}
          </tbody>
        </table></div></div>
      )}
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.type === 'edit' ? 'Edit task' : 'New task'}>
        {modal && <TaskForm initial={modal.task} onClose={() => setModal(null)}
          onSave={async data => { modal.type === 'edit' ? await tasksAPI.update(activeFarm, modal.task.id, data) : await tasksAPI.create(activeFarm, data); toast.success('Saved'); load(); }} />}
      </Modal>
    </AppLayout>
  );
};

// ── INVENTORY ────────────────────────────────────
export const InventoryPage = () => {
  const { activeFarm } = useFarm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [catFilter, setCatFilter] = useState('');

  const load = async () => {
    if (!activeFarm) return;
    setLoading(true);
    try { const res = await inventoryAPI.getAll(activeFarm, catFilter ? { category: catFilter } : {}); setItems(res.data); }
    catch { toast.error('Failed'); } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [activeFarm, catFilter]);

  const cats = ['seed', 'fertilizer', 'pesticide', 'equipment', 'fuel', 'other'];

  const ItemForm = ({ onClose }) => {
    const [form, setForm] = useState({ item_name: '', category: 'seed', quantity: '', unit: 'kg', unit_cost: '', reorder_level: '', supplier: '', expiry_date: '' });
    const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
    return (
      <form onSubmit={async e => { e.preventDefault(); await inventoryAPI.create(activeFarm, form); toast.success('Item added'); load(); onClose(); }}>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Item name *</label><input className="form-input" required value={form.item_name} onChange={set('item_name')} /></div>
          <div className="form-group"><label className="form-label">Category</label>
            <select className="form-select" value={form.category} onChange={set('category')}>
              {cats.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div className="form-grid-3">
          <div className="form-group"><label className="form-label">Quantity</label><input className="form-input" type="number" value={form.quantity} onChange={set('quantity')} /></div>
          <div className="form-group"><label className="form-label">Unit</label><input className="form-input" value={form.unit} onChange={set('unit')} placeholder="kg, L, bag…" /></div>
          <div className="form-group"><label className="form-label">Unit cost (₹)</label><input className="form-input" type="number" value={form.unit_cost} onChange={set('unit_cost')} /></div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Reorder level</label><input className="form-input" type="number" value={form.reorder_level} onChange={set('reorder_level')} /></div>
          <div className="form-group"><label className="form-label">Supplier</label><input className="form-input" value={form.supplier} onChange={set('supplier')} /></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Add item</button>
        </div>
      </form>
    );
  };

  return (
    <AppLayout title="Inventory">
      <div className="page-header">
        <div className="page-header-left"><h2>Inventory</h2><p>Manage seeds, fertilizers, equipment and more</p></div>
        <button className="btn btn-primary" onClick={() => setModal('create')}><Plus size={16} /> Add item</button>
      </div>
      <div className="filter-bar">
        {[['', 'All'], ...cats.map(c => [c, c.charAt(0).toUpperCase()+c.slice(1)])].map(([v, l]) => (
          <button key={v} className={`btn btn-sm ${catFilter === v ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setCatFilter(v)}>{l}</button>
        ))}
      </div>
      {loading ? <LoadingSpinner /> : (
        <div className="card"><div className="table-wrap"><table>
          <thead><tr><th>Item</th><th>Category</th><th>Quantity</th><th>Unit cost</th><th>Reorder level</th><th>Status</th><th>Supplier</th></tr></thead>
          <tbody>
            {items.length === 0 ? <tr><td colSpan={7}><EmptyState icon={Package} title="No inventory" desc="Add your first inventory item." /></td></tr>
              : items.map(item => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 500 }}>{item.item_name}</td>
                  <td><span className="badge badge-brown">{item.category}</span></td>
                  <td style={{ fontWeight: 600, color: parseFloat(item.quantity) <= parseFloat(item.reorder_level || 0) ? 'var(--red-500)' : 'inherit' }}>
                    {item.quantity} {item.unit}
                  </td>
                  <td>{item.unit_cost ? fmt(item.unit_cost) : '—'}</td>
                  <td>{item.reorder_level ? `${item.reorder_level} ${item.unit}` : '—'}</td>
                  <td>{parseFloat(item.quantity) <= parseFloat(item.reorder_level || 0) ? <span className="badge badge-red">Low stock</span> : <span className="badge badge-green">OK</span>}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{item.supplier || '—'}</td>
                </tr>
              ))}
          </tbody>
        </table></div></div>
      )}
      <Modal open={modal === 'create'} onClose={() => setModal(null)} title="Add inventory item">
        <ItemForm onClose={() => setModal(null)} />
      </Modal>
    </AppLayout>
  );
};

// ── LIVESTOCK ────────────────────────────────────
export const LivestockPage = () => {
  const { activeFarm } = useFarm();
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  const load = async () => {
    if (!activeFarm) return;
    setLoading(true);
    try { const res = await livestockAPI.getAll(activeFarm); setAnimals(res.data); }
    catch { toast.error('Failed'); } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [activeFarm]);

  const AnimalForm = ({ initial, onClose }) => {
    const [form, setForm] = useState(initial || { animal_type: 'Cow', breed: '', tag_number: '', gender: 'Female', date_of_birth: '', purchase_date: '', purchase_price: '', current_weight_kg: '', notes: '' });
    const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
    return (
      <form onSubmit={async e => {
        e.preventDefault();
        initial ? await livestockAPI.update(activeFarm, initial.id, form) : await livestockAPI.create(activeFarm, form);
        toast.success('Saved'); load(); onClose();
      }}>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Animal type *</label>
            <select className="form-select" value={form.animal_type} onChange={set('animal_type')}>
              {['Cow','Buffalo','Goat','Sheep','Pig','Poultry','Other'].map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Breed</label><input className="form-input" value={form.breed} onChange={set('breed')} /></div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Tag number</label><input className="form-input" value={form.tag_number} onChange={set('tag_number')} /></div>
          <div className="form-group"><label className="form-label">Gender</label>
            <select className="form-select" value={form.gender} onChange={set('gender')}>
              {['Male','Female'].map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Weight (kg)</label><input className="form-input" type="number" value={form.current_weight_kg} onChange={set('current_weight_kg')} /></div>
          <div className="form-group"><label className="form-label">Purchase price (₹)</label><input className="form-input" type="number" value={form.purchase_price} onChange={set('purchase_price')} /></div>
        </div>
        <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes} onChange={set('notes')} rows={2} /></div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save</button>
        </div>
      </form>
    );
  };

  return (
    <AppLayout title="Livestock">
      <div className="page-header">
        <div className="page-header-left"><h2>Livestock</h2><p>Manage your animals and health records</p></div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'create' })}><Plus size={16} /> Add animal</button>
      </div>
      {loading ? <LoadingSpinner /> : (
        <div className="card"><div className="table-wrap"><table>
          <thead><tr><th>Tag</th><th>Type</th><th>Breed</th><th>Gender</th><th>Weight</th><th>Health</th><th>Purchase price</th><th></th></tr></thead>
          <tbody>
            {animals.length === 0 ? <tr><td colSpan={8}><EmptyState icon={PiggyBank} title="No animals yet" desc="Add your first animal to start tracking." /></td></tr>
              : animals.map(a => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 600 }}>{a.tag_number || '—'}</td>
                  <td>{a.animal_type}</td>
                  <td>{a.breed || '—'}</td>
                  <td>{a.gender}</td>
                  <td>{a.current_weight_kg ? `${a.current_weight_kg} kg` : '—'}</td>
                  <td><Badge status={a.health_status} /></td>
                  <td>{a.purchase_price ? fmt(a.purchase_price) : '—'}</td>
                  <td><div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'edit', animal: a })}><Edit2 size={13} /></button>
                    <button className="btn btn-danger btn-sm" onClick={async () => { if (window.confirm('Remove animal?')) { await livestockAPI.delete(activeFarm, a.id); load(); } }}><Trash2 size={13} /></button>
                  </div></td>
                </tr>
              ))}
          </tbody>
        </table></div></div>
      )}
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.type === 'edit' ? 'Edit animal' : 'Add animal'}>
        {modal && <AnimalForm initial={modal.animal} onClose={() => setModal(null)} />}
      </Modal>
    </AppLayout>
  );
};

// ── FARM SETTINGS ─────────────────────────────────
export const FarmSettingsPage = () => {
  const { farms, activeFarm, setActiveFarm, loadFarms, farmDetails } = useFarm();
  const [tab, setTab] = useState('farms');
  const [modal, setModal] = useState(null);
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('worker');
  const [memberWage, setMemberWage] = useState('');

  const FarmForm = ({ initial, onClose }) => {
    const [form, setForm] = useState(initial || { name: '', location: '', latitude: '', longitude: '', total_area_acres: '', farm_type: 'mixed', description: '' });
    const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
    return (
      <form onSubmit={async e => {
        e.preventDefault();
        if (initial) { await farmsAPI.update(initial.id, form); toast.success('Farm updated'); }
        else { const res = await farmsAPI.create(form); setActiveFarm(res.data.id); toast.success('Farm created!'); }
        await loadFarms(); onClose();
      }}>
        <div className="form-group"><label className="form-label">Farm name *</label><input className="form-input" required value={form.name} onChange={set('name')} placeholder="Ravi's Green Farm" /></div>
        <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={form.location} onChange={set('location')} placeholder="Village, District, State" /></div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Latitude</label><input className="form-input" type="number" step="any" value={form.latitude} onChange={set('latitude')} placeholder="11.1271" /></div>
          <div className="form-group"><label className="form-label">Longitude</label><input className="form-input" type="number" step="any" value={form.longitude} onChange={set('longitude')} placeholder="78.6569" /></div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Total area (acres)</label><input className="form-input" type="number" step="0.01" value={form.total_area_acres} onChange={set('total_area_acres')} /></div>
          <div className="form-group"><label className="form-label">Farm type</label>
            <select className="form-select" value={form.farm_type} onChange={set('farm_type')}>
              {['mixed','crop','livestock','horticulture','organic'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={set('description')} rows={2} /></div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">{initial ? 'Update farm' : 'Create farm'}</button>
        </div>
      </form>
    );
  };

  const addMember = async (e) => {
    e.preventDefault();
    if (!activeFarm) return toast.error('Select a farm first');
    try {
      await farmsAPI.addMember(activeFarm, { email: memberEmail, role: memberRole, daily_wage: memberWage });
      toast.success('Member added!'); setMemberEmail(''); setMemberWage('');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  return (
    <AppLayout title="Farm Settings">
      <div className="page-header">
        <div className="page-header-left"><h2>Farm Settings</h2><p>Manage your farms, fields, and team</p></div>
        <button className="btn btn-primary" onClick={() => setModal('create')}><Plus size={16} /> New farm</button>
      </div>

      <div className="tabs">
        {['farms', 'members', 'fields'].map(t => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'farms' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {farms.map(f => (
            <div key={f.id} className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{f.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{f.location || 'No location set'}</div>
                </div>
                {activeFarm === f.id && <span className="badge badge-green">Active</span>}
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
                <span>🌾 {f.total_area_acres || '?'} acres</span>
                <span>👥 {f.member_count} members</span>
                <span>🌱 {f.active_crops} crops</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setActiveFarm(f.id)}>Switch to this farm</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'edit', farm: f })}><Edit2 size={13} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'members' && (
        <>
          <div className="card" style={{ padding: 20, marginBottom: 16 }}>
            <h4 style={{ marginBottom: 14 }}>Add team member</h4>
            <form onSubmit={addMember}>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Email *</label><input className="form-input" type="email" required value={memberEmail} onChange={e => setMemberEmail(e.target.value)} placeholder="worker@example.com" /></div>
                <div className="form-group"><label className="form-label">Role</label>
                  <select className="form-select" value={memberRole} onChange={e => setMemberRole(e.target.value)}>
                    {['worker','advisor'].map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase()+r.slice(1)}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Daily wage (₹)</label><input className="form-input" type="number" value={memberWage} onChange={e => setMemberWage(e.target.value)} /></div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm">Add member</button>
            </form>
          </div>
          <div className="card"><div className="table-wrap"><table>
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Farm role</th><th>Daily wage</th></tr></thead>
            <tbody>
              {(farmDetails?.members || []).map(m => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 500 }}>{m.name}</td>
                  <td>{m.email}</td>
                  <td>{m.phone || '—'}</td>
                  <td><span className="badge badge-blue">{m.farm_role}</span></td>
                  <td>{m.daily_wage ? fmt(m.daily_wage) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table></div></div>
        </>
      )}

      {tab === 'fields' && <FieldsTab farmId={activeFarm} />}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.type === 'edit' ? 'Edit farm' : 'Create new farm'}>
        {modal && <FarmForm initial={modal?.farm} onClose={() => setModal(null)} />}
      </Modal>
    </AppLayout>
  );
};

const FieldsTab = ({ farmId }) => {
  const [fields, setFields] = useState([]);
  const [modal, setModal] = useState(false);

  const load = async () => {
    if (!farmId) return;
    const res = await fieldsAPI.getAll(farmId);
    setFields(res.data);
  };

  useEffect(() => { load(); }, [farmId]);

  const FieldForm = ({ onClose }) => {
    const [form, setForm] = useState({ name: '', area_acres: '', soil_type: '', irrigation_type: '', notes: '' });
    const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
    return (
      <form onSubmit={async e => { e.preventDefault(); await fieldsAPI.create(farmId, form); toast.success('Field added'); load(); onClose(); }}>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Field name *</label><input className="form-input" required value={form.name} onChange={set('name')} placeholder="Field A, North Plot…" /></div>
          <div className="form-group"><label className="form-label">Area (acres)</label><input className="form-input" type="number" step="0.01" value={form.area_acres} onChange={set('area_acres')} /></div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Soil type</label>
            <select className="form-select" value={form.soil_type} onChange={set('soil_type')}>
              <option value="">Select</option>
              {['Clay','Loam','Sandy','Silt','Alluvial','Black','Red','Laterite'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Irrigation type</label>
            <select className="form-select" value={form.irrigation_type} onChange={set('irrigation_type')}>
              <option value="">Select</option>
              {['Drip','Sprinkler','Flood','Canal','Rainwater','Borewell'].map(i => <option key={i}>{i}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Add field</button>
        </div>
      </form>
    );
  };

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}><Plus size={14} /> Add field</button>
      </div>
      <div className="card"><div className="table-wrap"><table>
        <thead><tr><th>Field name</th><th>Area</th><th>Soil type</th><th>Irrigation</th><th></th></tr></thead>
        <tbody>
          {fields.length === 0 ? <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>No fields added yet</td></tr>
            : fields.map(f => (
              <tr key={f.id}>
                <td style={{ fontWeight: 500 }}>{f.name}</td>
                <td>{f.area_acres ? `${f.area_acres} acres` : '—'}</td>
                <td>{f.soil_type || '—'}</td>
                <td>{f.irrigation_type || '—'}</td>
                <td><button className="btn btn-danger btn-sm" onClick={async () => { await fieldsAPI.delete(farmId, f.id); load(); }}><Trash2 size={13} /></button></td>
              </tr>
            ))}
        </tbody>
      </table></div></div>
      <Modal open={modal} onClose={() => setModal(false)} title="Add field">
        <FieldForm onClose={() => setModal(false)} />
      </Modal>
    </>
  );
};
