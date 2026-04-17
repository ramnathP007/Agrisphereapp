import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { Sprout, ListTodo, Users, DollarSign, TrendingUp, AlertCircle } from 'lucide-react';
import { farmsAPI, advisoryAPI } from '../services/api';
import { useFarm } from '../context/AppContext';
import { AppLayout, LoadingSpinner, Badge } from '../components/layout/Layout';
import { format } from 'date-fns';

const StatCard = ({ label, value, sub, icon: Icon, accent }) => (
  <div className="stat-card" style={{ '--accent': accent }}>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
    {sub && <div className="stat-sub">{sub}</div>}
    {Icon && <div className="stat-icon"><Icon size={48} /></div>}
  </div>
);

export const DashboardPage = () => {
  const { activeFarm, activeFarmObj } = useFarm();
  const [data, setData] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeFarm) { setLoading(false); return; }
    setLoading(true);
    Promise.all([
      farmsAPI.getDashboard(activeFarm),
      advisoryAPI.getWeather(activeFarm).catch(() => null),
    ]).then(([dash, wx]) => {
      setData(dash.data);
      setWeather(wx?.data || null);
    }).finally(() => setLoading(false));
  }, [activeFarm]);

  if (loading) return <AppLayout title="Dashboard"><LoadingSpinner text="Loading dashboard…" /></AppLayout>;

  if (!activeFarm) return (
    <AppLayout title="Dashboard">
      <div className="empty-state">
        <Sprout size={48} />
        <h3>No farm selected</h3>
        <p>Create your first farm in Farm Settings to get started.</p>
      </div>
    </AppLayout>
  );

  const cropMap = Object.fromEntries((data?.crops || []).map(c => [c.status, parseInt(c.count)]));
  const taskMap = Object.fromEntries((data?.tasks || []).map(t => [t.status, parseInt(t.count)]));
  const finance = data?.finance || {};

  const wdCurrent = weather?.current;
  const wdDaily = weather?.daily;

  return (
    <AppLayout title="Dashboard">
      <div className="page-header">
        <div className="page-header-left">
          <h2>{activeFarmObj?.name || 'Farm Dashboard'}</h2>
          <p>{activeFarmObj?.location} · {activeFarmObj?.total_area_acres} acres · {activeFarmObj?.farm_type} farming</p>
        </div>
        {wdCurrent && (
          <div style={{ background: 'var(--sky-100)', border: '1px solid #bae6fd', borderRadius: 10, padding: '10px 16px', fontSize: '0.88rem', color: 'var(--sky-500)', display: 'flex', gap: 16, alignItems: 'center' }}>
            <span style={{ fontSize: '1.4rem' }}>⛅</span>
            <div>
              <strong>{Math.round(wdCurrent.temperature_2m)}°C</strong>
              <div style={{ fontSize: '0.75rem' }}>Humidity {wdCurrent.relative_humidity_2m}% · Wind {Math.round(wdCurrent.wind_speed_10m)} km/h</div>
            </div>
          </div>
        )}
      </div>

      {/* Stat cards */}
      <div className="stat-grid">
        <StatCard label="Active Crops" value={cropMap.active || 0}
          sub={`${cropMap.planned || 0} planned · ${cropMap.harvested || 0} harvested`}
          icon={Sprout} accent="var(--green-500)" />
        <StatCard label="Pending Tasks" value={taskMap.pending || 0}
          sub={`${taskMap.in_progress || 0} in progress · ${taskMap.completed || 0} done`}
          icon={ListTodo} accent="var(--amber-500)" />
        <StatCard label="Workers Today" value={data?.attendance?.present || 0}
          sub={`${data?.attendance?.absent || 0} absent`}
          icon={Users} accent="var(--sky-500)" />
        <StatCard
          label="Monthly Revenue"
          value={`₹${parseFloat(finance.total_income || 0).toLocaleString('en-IN')}`}
          sub={`Expenses: ₹${parseFloat(finance.total_expense || 0).toLocaleString('en-IN')}`}
          icon={DollarSign}
          accent={parseFloat(finance.total_income || 0) >= parseFloat(finance.total_expense || 0) ? 'var(--green-500)' : 'var(--red-500)'}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Monthly finance chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Income vs Expenses</span>
            <TrendingUp size={16} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div className="card-body" style={{ paddingTop: 12 }}>
            {data?.monthly_finance?.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.monthly_finance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v) => `₹${parseFloat(v).toLocaleString('en-IN')}`} />
                  <Bar dataKey="income" fill="var(--green-400)" radius={[4,4,0,0]} name="Income" />
                  <Bar dataKey="expense" fill="var(--amber-400)" radius={[4,4,0,0]} name="Expense" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding: 30 }}>No finance data yet</div>
            )}
          </div>
        </div>

        {/* 7-day weather */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">7-Day Forecast</span>
          </div>
          <div className="card-body" style={{ paddingTop: 12 }}>
            {wdDaily ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
                {wdDaily.time.slice(0, 7).map((day, i) => (
                  <div key={day} style={{ textAlign: 'center', padding: '8px 4px', background: 'var(--surface-2)', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {i === 0 ? 'Today' : format(new Date(day), 'EEE')}
                    </div>
                    <div style={{ fontSize: '1.2rem', margin: '4px 0' }}>
                      {wdDaily.precipitation_sum[i] > 5 ? '🌧' : wdDaily.temperature_2m_max[i] > 35 ? '☀️' : '⛅'}
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{Math.round(wdDaily.temperature_2m_max[i])}°</div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--sky-500)' }}>{wdDaily.precipitation_sum[i]}mm</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 30 }}>
                <AlertCircle size={32} />
                <p>Set farm coordinates to see weather</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent tasks */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <span className="card-title">Recent Tasks</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Assigned to</th>
                <th>Scheduled</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.recent_tasks?.length > 0 ? data.recent_tasks.map(t => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 500 }}>{t.title}</td>
                  <td>{t.assigned_to_name || '—'}</td>
                  <td>{t.scheduled_date ? format(new Date(t.scheduled_date), 'dd MMM yyyy') : '—'}</td>
                  <td><Badge status={t.priority} /></td>
                  <td><Badge status={t.status} /></td>
                </tr>
              )) : (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 30 }}>No tasks yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
};
