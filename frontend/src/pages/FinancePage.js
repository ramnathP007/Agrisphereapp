import React, { useEffect, useState } from 'react';
import { Plus, TrendingUp, TrendingDown, Trash2, Edit2 } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';
import { financeAPI } from '../services/api';
import { useFarm } from '../context/AppContext';
import { AppLayout, Modal, LoadingSpinner, Badge } from '../components/layout/Layout';
import { format } from 'date-fns';

const EXPENSE_CATS = ['Labour', 'Seeds', 'Fertilizer', 'Pesticide', 'Equipment', 'Fuel', 'Irrigation', 'Transport', 'Other'];
const INCOME_CATS = ['Crop Sale', 'Livestock Sale', 'Milk/Egg', 'Government Subsidy', 'Other'];
const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'UPI', 'Cheque', 'Credit'];

const fmt = v => `₹${parseFloat(v || 0).toLocaleString('en-IN')}`;

const PIE_COLORS = ['#3a7d32','#4caf50','#66bb6a','#a5d6a7','#ff8f00','#ffa726','#e53935','#0288d1'];

const TxForm = ({ initial, onSave, onClose }) => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [form, setForm] = useState(initial || {
    transaction_type: 'expense', category: '', amount: '', description: '',
    payment_method: 'Cash', transaction_date: today
  });
  const [saving, setSaving] = useState(false);
  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await onSave(form); onClose(); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const cats = form.transaction_type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Type *</label>
          <select className="form-select" value={form.transaction_type}
            onChange={e => setForm(p => ({ ...p, transaction_type: e.target.value, category: '' }))}>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Category *</label>
          <select className="form-select" required value={form.category} onChange={set('category')}>
            <option value="">Select category</option>
            {cats.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Amount (₹) *</label>
          <input className="form-input" type="number" required min="1" step="0.01"
            value={form.amount} onChange={set('amount')} placeholder="0.00" />
        </div>
        <div className="form-group">
          <label className="form-label">Date *</label>
          <input className="form-input" type="date" required value={form.transaction_date} onChange={set('transaction_date')} />
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Payment method</label>
          <select className="form-select" value={form.payment_method} onChange={set('payment_method')}>
            {PAYMENT_METHODS.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <input className="form-input" value={form.description} onChange={set('description')} placeholder="Brief note" />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Update' : 'Add transaction'}
        </button>
      </div>
    </form>
  );
};

export const FinancePage = () => {
  const { activeFarm } = useFarm();
  const [txns, setTxns] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [tab, setTab] = useState('transactions');

  const load = async () => {
    if (!activeFarm) return;
    setLoading(true);
    try {
      const [tr, sm] = await Promise.all([
        financeAPI.getAll(activeFarm, typeFilter ? { type: typeFilter } : {}),
        financeAPI.getSummary(activeFarm),
      ]);
      setTxns(tr.data);
      setSummary(sm.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [activeFarm, typeFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    await financeAPI.delete(activeFarm, id);
    toast.success('Deleted');
    load();
  };

  const pieData = (summary?.by_category || [])
    .filter(c => c.transaction_type === 'expense')
    .map(c => ({ name: c.category, value: parseFloat(c.total) }));

  return (
    <AppLayout title="Finance">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Finance</h2>
          <p>Track income, expenses and profitability</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ type: 'create' })}>
          <Plus size={16} /> Add transaction
        </button>
      </div>

      {/* Summary strip */}
      {summary?.summary && (
        <div className="stat-grid" style={{ marginBottom: 24 }}>
          <div className="stat-card" style={{ '--accent': 'var(--green-500)' }}>
            <div className="stat-label">Annual income</div>
            <div className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--green-700)' }}>
              {fmt(summary.summary.total_income)}
            </div>
          </div>
          <div className="stat-card" style={{ '--accent': 'var(--red-500)' }}>
            <div className="stat-label">Annual expenses</div>
            <div className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--red-500)' }}>
              {fmt(summary.summary.total_expense)}
            </div>
          </div>
          <div className="stat-card" style={{ '--accent': parseFloat(summary.summary.net_profit) >= 0 ? 'var(--green-500)' : 'var(--red-500)' }}>
            <div className="stat-label">Net profit</div>
            <div className="stat-value" style={{ fontSize: '1.5rem', color: parseFloat(summary.summary.net_profit) >= 0 ? 'var(--green-700)' : 'var(--red-500)' }}>
              {fmt(summary.summary.net_profit)}
            </div>
          </div>
        </div>
      )}

      <div className="tabs">
        {['transactions', 'analytics'].map(t => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'analytics' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
          <div className="card">
            <div className="card-header"><span className="card-title">Monthly trend</span></div>
            <div className="card-body" style={{ paddingTop: 12 }}>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={summary?.monthly || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={v => fmt(v)} />
                  <Line type="monotone" dataKey="income" stroke="var(--green-500)" strokeWidth={2} dot={false} name="Income" />
                  <Line type="monotone" dataKey="expense" stroke="var(--amber-500)" strokeWidth={2} dot={false} name="Expense" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><span className="card-title">Expense breakdown</span></div>
            <div className="card-body" style={{ paddingTop: 12 }}>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90}
                      dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}>
                      {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => fmt(v)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : <div className="empty-state" style={{ padding: 30 }}>No expense data</div>}
            </div>
          </div>
        </div>
      )}

      {tab === 'transactions' && (
        <>
          <div className="filter-bar">
            {[['', 'All'], ['income', 'Income'], ['expense', 'Expense']].map(([v, l]) => (
              <button key={v} className={`btn btn-sm ${typeFilter === v ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTypeFilter(v)}>{l}</button>
            ))}
          </div>

          {loading ? <LoadingSpinner /> : (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th>Method</th><th style={{ textAlign: 'right' }}>Amount</th><th></th></tr>
                  </thead>
                  <tbody>
                    {txns.length === 0 ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>No transactions yet</td></tr>
                    ) : txns.map(t => (
                      <tr key={t.id}>
                        <td>{format(new Date(t.transaction_date), 'dd MMM yyyy')}</td>
                        <td>
                          {t.transaction_type === 'income'
                            ? <span style={{ color: 'var(--green-700)', display: 'flex', alignItems: 'center', gap: 4 }}><TrendingUp size={13} /> Income</span>
                            : <span style={{ color: 'var(--red-500)', display: 'flex', alignItems: 'center', gap: 4 }}><TrendingDown size={13} /> Expense</span>}
                        </td>
                        <td>{t.category}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t.description || '—'}</td>
                        <td>{t.payment_method}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: t.transaction_type === 'income' ? 'var(--green-700)' : 'var(--red-500)' }}>
                          {t.transaction_type === 'income' ? '+' : '−'}{fmt(t.amount)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'edit', tx: t })}><Edit2 size={13} /></button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)}><Trash2 size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)}
        title={modal?.type === 'edit' ? 'Edit transaction' : 'Add transaction'}>
        {modal && (
          <TxForm
            initial={modal.tx}
            onSave={modal.type === 'edit'
              ? async data => { await financeAPI.update(activeFarm, modal.tx.id, data); toast.success('Updated'); load(); }
              : async data => { await financeAPI.create(activeFarm, data); toast.success('Added'); load(); }}
            onClose={() => setModal(null)}
          />
        )}
      </Modal>
    </AppLayout>
  );
};
