import React, { useEffect, useMemo, useState } from 'react';
import api from './api';
import './customers.css';

const emptyForm = { name: '', phone: '', email: '', address: '', status: 'active' };

export default function Customers({ restaurants = [], onViewCustomer, onNotify }) {
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({
    totalCustomers: 0,
    newCustomers: 0,
    repeatCustomers: 0,
    activeCustomers: 0
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState('all');
  const [restaurantFilter, setRestaurantFilter] = useState('all');
  const [sortOrders, setSortOrders] = useState('desc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadCustomers() {
    setLoading(true);
    try {
      const res = await api.get('/customers');
      setCustomers(res.data.customers || []);
      setSummary(res.data.summary || summary);
    } catch {
      onNotify?.('Could not load customers.', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (activityFilter === 'active' && c.status !== 'active') return false;
        if (activityFilter === 'inactive' && c.status !== 'inactive') return false;
        if (activityFilter === 'repeat' && c.totalOrders < 2) return false;
        if (restaurantFilter !== 'all') {
          const cid = String(c.restaurant?._id || c.restaurant || '');
          if (cid !== String(restaurantFilter)) return false;
        }
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.customerId.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortOrders === 'desc' ? b.totalOrders - a.totalOrders : a.totalOrders - b.totalOrders
      );
  }, [customers, search, activityFilter, restaurantFilter, sortOrders]);

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(customer) {
    setEditingId(customer._id);
    setForm({
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
      status: customer.status || 'active'
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/customers/${editingId}`, form);
        onNotify?.('Customer updated successfully!', 'success');
      } else {
        await api.post('/customers', form);
        onNotify?.('Customer added successfully!', 'success');
      }
      setModalOpen(false);
      await loadCustomers();
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not save customer.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="customers-page">
      <div className="module-head">
        <div>
          <h2>Customer Management</h2>
          <p>Store customer profiles, track repeat visits, and view order history.</p>
        </div>
        <button type="button" className="btn-primary-gradient" onClick={openAdd}>
          + Add Customer
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card kpi-purple">
          <div className="kpi-icon">👥</div>
          <div>
            <span className="kpi-label">Total Customers</span>
            <strong className="kpi-value">{summary.totalCustomers}</strong>
            <small>All registered</small>
          </div>
        </div>
        <div className="kpi-card kpi-peach">
          <div className="kpi-icon">✨</div>
          <div>
            <span className="kpi-label">New Customers</span>
            <strong className="kpi-value">{summary.newCustomers}</strong>
            <small>Last 30 days</small>
          </div>
        </div>
        <div className="kpi-card kpi-mint">
          <div className="kpi-icon">🔁</div>
          <div>
            <span className="kpi-label">Repeat Customers</span>
            <strong className="kpi-value">{summary.repeatCustomers}</strong>
            <small>2+ orders placed</small>
          </div>
        </div>
        <div className="kpi-card kpi-pink">
          <div className="kpi-icon">⚡</div>
          <div>
            <span className="kpi-label">Active Customers</span>
            <strong className="kpi-value">{summary.activeCustomers}</strong>
            <small>Currently active</small>
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-toolbar">
          <input
            className="search-input"
            placeholder="Search by name, phone, or ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="toolbar-filters">
            <select value={restaurantFilter} onChange={(e) => setRestaurantFilter(e.target.value)}>
              <option value="all">All Restaurants</option>
              {restaurants.map((r) => (
                <option key={r._id} value={r._id}>{r.name}</option>
              ))}
            </select>
            <select value={activityFilter} onChange={(e) => setActivityFilter(e.target.value)}>
              <option value="all">All Customers</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
              <option value="repeat">Repeat Customers</option>
            </select>
            <select value={sortOrders} onChange={(e) => setSortOrders(e.target.value)}>
              <option value="desc">Orders: High → Low</option>
              <option value="asc">Orders: Low → High</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading customers…</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">No customers match your filter.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer ID</th>
                  <th>Name</th>
                  <th>Restaurant</th>
                  <th>Phone</th>
                  <th>Total Orders</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c._id}>
                    <td><span className="id-chip">{c.customerId}</span></td>
                    <td><strong>{c.name}</strong></td>
                    <td><span className="id-chip">{c.restaurant?.name || 'All / Unassigned'}</span></td>
                    <td>{c.phone}</td>
                    <td><span className="count-pill">{c.totalOrders}</span></td>
                    <td>
                      <span className={`status-pill ${c.status}`}>
                        {c.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="action-cell">
                      <button type="button" className="btn-table-view" onClick={() => onViewCustomer(c._id)}>
                        View
                      </button>
                      <button type="button" className="btn-table-edit" onClick={() => openEdit(c)}>
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{editingId ? 'Edit Customer' : 'Add New Customer'}</h3>
              <button type="button" className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSave} className="modal-form">
              <label>
                Customer Name
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter customer name"
                  required
                />
              </label>
              <label>
                Phone Number
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Enter mobile number"
                  required
                />
              </label>
              <label>
                Email Address
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Enter email"
                />
              </label>
              <label>
                Address
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Enter address"
                />
              </label>
              <label>
                Customer Status
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              <div className="modal-actions">
                <button type="button" className="btn-soft-purple" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary-gradient" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Update Customer' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
