import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Sprout, ListTodo, Users, DollarSign,
  Package, ShoppingCart, CloudSun, Bot, Building2, LogOut,
  Bell, Menu, X, PiggyBank, Leaf
} from 'lucide-react';
import { useAuth, useFarm } from '../../context/AppContext';

const navItems = [
  { group: 'Overview', items: [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  ]},
  { group: 'Farm Operations', items: [
    { path: '/crops', label: 'Crops', icon: Sprout },
    { path: '/tasks', label: 'Field Tasks', icon: ListTodo },
    { path: '/livestock', label: 'Livestock', icon: PiggyBank },
    { path: '/inventory', label: 'Inventory', icon: Package },
  ]},
  { group: 'People & Finance', items: [
    { path: '/labour', label: 'Labour', icon: Users },
    { path: '/finance', label: 'Finance', icon: DollarSign },
  ]},
  { group: 'Market & AI', items: [
    { path: '/marketplace', label: 'Marketplace', icon: ShoppingCart },
    { path: '/weather', label: 'Weather', icon: CloudSun },
    { path: '/advisory', label: 'AI Advisory', icon: Bot },
  ]},
  { group: 'Settings', items: [
    { path: '/farm-settings', label: 'Farm Settings', icon: Building2 },
  ]},
];

export const Sidebar = ({ open, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { farms, activeFarm, setActiveFarm } = useFarm();

  const handleNav = (path) => {
    navigate(path);
    onClose?.();
  };

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <h1>🌿 AgriSphere</h1>
        <span>Farm Management Platform</span>
      </div>

      {farms.length > 0 && (
        <div className="sidebar-farm-select">
          <select value={activeFarm || ''} onChange={e => setActiveFarm(e.target.value)}>
            {farms.map(f => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      )}

      <nav className="sidebar-nav">
        {navItems.map(group => (
          <div key={group.group}>
            <div className="nav-section-label">{group.group}</div>
            {group.items.map(({ path, label, icon: Icon }) => (
              <button
                key={path}
                className={`nav-item ${location.pathname === path ? 'active' : ''}`}
                onClick={() => handleNav(path)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.5)', marginBottom: 10 }}>
          <div style={{ fontWeight: 600, color: 'rgba(255,255,255,0.75)' }}>{user?.name}</div>
          <div>{user?.role}</div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={logout}
          style={{ color: 'rgba(255,255,255,0.5)', width: '100%', justifyContent: 'flex-start' }}>
          <LogOut size={14} /> Sign out
        </button>
      </div>
    </aside>
  );
};

export const AppLayout = ({ children, title }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { farms } = useFarm();

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {sidebarOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,0.3)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="main-content">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button className="btn btn-ghost btn-sm"
              style={{ display: 'none' }}
              onClick={() => setSidebarOpen(true)}>
              <Menu size={18} />
            </button>
            <span className="topbar-title">{title}</span>
          </div>

          <div className="topbar-actions">
            {farms.length === 0 && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                No farms yet — create one in Farm Settings
              </span>
            )}
            <button className="btn btn-ghost btn-sm" onClick={() => setNotifOpen(!notifOpen)}>
              <Bell size={16} />
            </button>
          </div>
        </header>

        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
};

export const Modal = ({ open, onClose, title, children, footer }) => {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

export const LoadingSpinner = ({ text }) => (
  <div className="loading-wrap">
    <div className="spinner" />
    {text && <span>{text}</span>}
  </div>
);

export const EmptyState = ({ icon: Icon, title, desc, action }) => (
  <div className="empty-state">
    {Icon && <Icon size={48} />}
    <h3>{title}</h3>
    <p>{desc}</p>
    {action}
  </div>
);

export const Badge = ({ status }) => {
  const map = {
    active: ['badge-green', 'Active'],
    planned: ['badge-blue', 'Planned'],
    harvested: ['badge-brown', 'Harvested'],
    failed: ['badge-red', 'Failed'],
    completed: ['badge-green', 'Completed'],
    in_progress: ['badge-amber', 'In Progress'],
    pending: ['badge-gray', 'Pending'],
    cancelled: ['badge-red', 'Cancelled'],
    present: ['badge-green', 'Present'],
    absent: ['badge-red', 'Absent'],
    half_day: ['badge-amber', 'Half Day'],
    healthy: ['badge-green', 'Healthy'],
    sick: ['badge-red', 'Sick'],
    under_treatment: ['badge-amber', 'Treatment'],
    deceased: ['badge-gray', 'Deceased'],
    income: ['badge-green', 'Income'],
    expense: ['badge-red', 'Expense'],
    high: ['badge-red', 'High'],
    medium: ['badge-amber', 'Medium'],
    low: ['badge-blue', 'Low'],
    urgent: ['badge-red', 'Urgent'],
    'in-stock': ['badge-green', 'In Stock'],
    'low-stock': ['badge-amber', 'Low Stock'],
    delivered: ['badge-green', 'Delivered'],
    confirmed: ['badge-blue', 'Confirmed'],
    shipped: ['badge-amber', 'Shipped'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return <span className={`badge ${cls}`}>{label}</span>;
};
