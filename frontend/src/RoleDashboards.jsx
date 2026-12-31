import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Plus,
  Receipt,
  ShieldAlert,
  Store,
  Users,
  UtensilsCrossed,
} from 'lucide-react';

export function AccessDenied403({ role, onGoHome }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="panel"
      style={{ padding: 36, textAlign: 'center', maxWidth: 480, margin: '40px auto' }}
    >
      <ShieldAlert size={48} style={{ color: '#2dd4bf', margin: '0 auto 12px' }} />
      <h2 style={{ margin: '0 0 8px' }}>403 — Access Denied</h2>
      <p style={{ margin: '0 0 18px' }}>
        Your current role (<strong>{role}</strong>) does not have permission to view this page.
      </p>
      <button type="button" className="btn-table-view" style={{ background: '#0d9488', color: '#fff' }} onClick={onGoHome}>
        Return to My Dashboard
      </button>
    </motion.div>
  );
}

export function ManagerDashboard({ restaurants = [], foods = [], onNavigate }) {
  const unavailable = foods.filter((f) => !f.isAvailable).length;
  const kpis = [
    { label: 'Active Restaurants', value: restaurants.filter((r) => r.isActive).length, icon: <Store size={18} /> },
    { label: 'Total Menu Items', value: foods.length, icon: <UtensilsCrossed size={18} /> },
    { label: 'Low / Out of Stock', value: unavailable, icon: <AlertTriangle size={18} /> },
    { label: 'Available Dishes', value: foods.length - unavailable, icon: <CheckCircle2 size={18} /> },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="dark-dash">
      <div className="dark-dash-header">
        <div className="dark-dash-title-wrap">
          <div className="dark-dash-logo"><Store size={18} /></div>
          <div>
            <h2>Manager Operations Dashboard</h2>
            <p>Monitor restaurant operations, menu availability, orders, and reservations</p>
          </div>
        </div>
        <div className="dark-dash-actions">
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('foods')}>Manage Menu</button>
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('orders')}>View Orders</button>
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('reservations')}>Reservations</button>
        </div>
      </div>

      <div className="dark-kpi-grid">
        {kpis.map((k) => (
          <div className="tilt-card-3d dark-kpi-card" key={k.label}>
            <div className="dark-kpi-left">
              <span>{k.label}</span>
              <strong>{k.value}</strong>
            </div>
            <div className="dark-kpi-icon blue">{k.icon}</div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function CashierDashboard({ foods = [], onNavigate }) {
  const kpis = [
    { label: 'Menu Items Ready', value: foods.filter((f) => f.isAvailable).length, icon: <UtensilsCrossed size={18} /> },
    { label: 'POS Terminal', value: 'Online', icon: <CreditCard size={18} /> },
    { label: 'Billing & Receipts', value: 'Active', icon: <Receipt size={18} /> },
    { label: 'Customer Lookup', value: 'Ready', icon: <Users size={18} /> },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="dark-dash">
      <div className="dark-dash-header">
        <div className="dark-dash-title-wrap">
          <div className="dark-dash-logo"><CreditCard size={18} /></div>
          <div>
            <h2>Cashier POS &amp; Billing Dashboard</h2>
            <p>Create customer orders, process payments, and manage table reservations</p>
          </div>
        </div>
        <div className="dark-dash-actions">
          <button type="button" className="dark-action-btn active" onClick={() => onNavigate('orders')}>
            <Plus size={15} /> New Order / POS
          </button>
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('customers')}>Customers</button>
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('reservations')}>Reservations</button>
        </div>
      </div>

      <div className="dark-kpi-grid">
        {kpis.map((k) => (
          <div className="tilt-card-3d dark-kpi-card" key={k.label}>
            <div className="dark-kpi-left">
              <span>{k.label}</span>
              <strong>{k.value}</strong>
            </div>
            <div className="dark-kpi-icon green">{k.icon}</div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function StaffDashboard({ foods = [], onNavigate }) {
  const kpis = [
    { label: 'Available Dishes', value: foods.filter((f) => f.isAvailable).length, icon: <ChefHat size={18} /> },
    { label: 'Out of Stock', value: foods.filter((f) => !f.isAvailable).length, icon: <Clock size={18} /> },
    { label: 'Kitchen Queue', value: 'Live', icon: <CheckCircle2 size={18} /> },
    { label: 'Table Readiness', value: 'Active', icon: <Users size={18} /> },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="dark-dash">
      <div className="dark-dash-header">
        <div className="dark-dash-title-wrap">
          <div className="dark-dash-logo"><ChefHat size={18} /></div>
          <div>
            <h2>Staff Kitchen &amp; Floor Dashboard</h2>
            <p>Track assigned orders, food preparation status, and table readiness</p>
          </div>
        </div>
        <div className="dark-dash-actions">
          <button type="button" className="dark-action-btn active" onClick={() => onNavigate('orders')}>
            Open KDS / Orders
          </button>
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('foods')}>Food Availability</button>
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('reservations')}>Table Status</button>
        </div>
      </div>

      <div className="dark-kpi-grid">
        {kpis.map((k) => (
          <div className="tilt-card-3d dark-kpi-card" key={k.label}>
            <div className="dark-kpi-left">
              <span>{k.label}</span>
              <strong>{k.value}</strong>
            </div>
            <div className="dark-kpi-icon purple">{k.icon}</div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
