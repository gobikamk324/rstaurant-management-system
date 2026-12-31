import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  List,
  Plus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import api from './api';
import notify from './toast';

const blankForm = {
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  date: new Date().toISOString().slice(0, 10),
  time: '19:00',
  guests: 2,
  tableNumber: 1,
  specialRequests: '',
  status: 'Pending',
};

const statusColors = {
  Pending: { bg: 'rgba(245, 158, 11, 0.16)', border: 'rgba(245, 158, 11, 0.5)', color: '#fbbf24' },
  Confirmed: { bg: 'rgba(16, 185, 129, 0.16)', border: 'rgba(16, 185, 129, 0.5)', color: '#34d399' },
  Cancelled: { bg: 'rgba(239, 68, 68, 0.16)', border: 'rgba(239, 68, 68, 0.5)', color: '#f87171' },
  Completed: { bg: 'rgba(59, 130, 246, 0.16)', border: 'rgba(59, 130, 246, 0.5)', color: '#60a5fa' },
};

export default function Reservations({ isAdmin = false }) {
  const [reservations, setReservations] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    today: 0,
    confirmed: 0,
    pending: 0,
    cancelled: 0,
    availableTables: 12,
  });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'calendar'
  const [calendarRange, setCalendarRange] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [availability, setAvailability] = useState({ bookedTables: [], allAvailable: [] });
  const [viewItem, setViewItem] = useState(null);

  const loadReservations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reservations');
      setReservations(res.data.reservations || []);
      if (res.data.summary) setSummary(res.data.summary);
    } catch {
      notify.error('Could not load reservations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, []);

  useEffect(() => {
    if (!modalOpen || !form.date || !form.time) return;
    api
      .get('/reservations/availability', {
        params: { date: form.date, time: form.time, guests: form.guests },
      })
      .then((res) => setAvailability(res.data))
      .catch(() => {});
  }, [modalOpen, form.date, form.time, form.guests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        r.reservationId.toLowerCase().includes(q) ||
        String(r.tableNumber).includes(q)
      );
    });
  }, [reservations, search, statusFilter]);

  const calendarItems = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    return filtered.filter((r) => {
      if (calendarRange === 'daily') return r.date === todayStr;
      const diffDays = (new Date(r.date) - new Date(todayStr)) / (1000 * 60 * 60 * 24);
      if (calendarRange === 'weekly') return diffDays >= -1 && diffDays <= 7;
      return diffDays >= -7 && diffDays <= 31;
    });
  }, [filtered, calendarRange]);

  const openCreate = () => {
    setEditingId(null);
    setForm(blankForm);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditingId(r._id);
    setForm({
      customerName: r.customerName,
      customerPhone: r.customerPhone,
      customerEmail: r.customerEmail || '',
      date: r.date,
      time: r.time,
      guests: r.guests,
      tableNumber: r.tableNumber,
      specialRequests: r.specialRequests || '',
      status: r.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.customerPhone.trim()) {
      notify.warning('Validation error', 'Customer name and phone number are required.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/reservations/${editingId}`, form);
        notify.success('Reservation updated', `Table ${form.tableNumber} on ${form.date}`);
      } else {
        await api.post('/reservations', form);
        notify.success('Reservation created', `Booked Table ${form.tableNumber} for ${form.customerName}`);
      }
      setModalOpen(false);
      await loadReservations();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not save reservation.';
      if (err.response?.status === 409) {
        notify.warning('Table unavailable', msg);
      } else {
        notify.error('Reservation failed', msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status });
      if (status === 'Confirmed') notify.success('Reservation confirmed');
      else if (status === 'Cancelled') notify.warning('Reservation cancelled');
      else notify.info(`Reservation marked as ${status}`);
      await loadReservations();
    } catch (err) {
      notify.error('Status update failed', err.response?.data?.message || 'Table conflict detected.');
    }
  };

  const kpis = [
    { label: 'Total Reservations', value: summary.total, icon: <CalendarCheck size={18} /> },
    { label: "Today's Bookings", value: summary.today, icon: <Calendar size={18} /> },
    { label: 'Confirmed', value: summary.confirmed, icon: <CheckCircle2 size={18} /> },
    { label: 'Pending', value: summary.pending, icon: <Clock size={18} /> },
    { label: 'Cancelled', value: summary.cancelled, icon: <XCircle size={18} /> },
    { label: 'Available Tables', value: summary.availableTables, icon: <Users size={18} /> },
  ];

  const isTableBooked = availability.bookedTables?.includes(Number(form.tableNumber));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="reservations-page"
    >
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Table Reservations</h2>
          <p style={{ margin: '4px 0 0' }}>Manage table bookings, availability, and dining schedules.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn-table-view" onClick={() => setViewMode(viewMode === 'table' ? 'calendar' : 'table')}>
            {viewMode === 'table' ? <><Calendar size={15} /> Calendar View</> : <><List size={15} /> Table View</>}
          </button>
          <button type="button" className="btn-table-view" style={{ background: '#0d9488', color: '#fff' }} onClick={openCreate}>
            <Plus size={15} /> New Reservation
          </button>
        </div>
      </div>

      <div className="dark-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', marginBottom: 18 }}>
        {kpis.map((k, idx) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04 }}
            className="kpi-card"
            style={{ padding: 16, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <span style={{ fontSize: '0.78rem' }}>{k.label}</span>
              <strong style={{ display: 'block', fontSize: '1.4rem', marginTop: 4 }}>{k.value}</strong>
            </div>
            <div className="dark-kpi-icon blue">{k.icon}</div>
          </motion.div>
        ))}
      </div>

      <div className="table-card" style={{ borderRadius: 12, padding: 16 }}>
        <div className="table-toolbar" style={{ marginBottom: 14 }}>
          <input
            className="search-input"
            placeholder="Search by customer, phone, ID, or table…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="toolbar-filters">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Completed">Completed</option>
            </select>
            {viewMode === 'calendar' && (
              <select value={calendarRange} onChange={(e) => setCalendarRange(e.target.value)}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <div className="skeleton-grid">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        ) : viewMode === 'calendar' ? (
          <div className="kds-grid">
            {calendarItems.length ? calendarItems.map((r) => {
              const st = statusColors[r.status] || statusColors.Pending;
              return (
                <div key={r._id} className="kds-card" style={{ cursor: 'pointer' }} onClick={() => setViewItem(r)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{r.date} • {r.time}</strong>
                    <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: '0.72rem', background: st.bg, border: `1px solid ${st.border}`, color: st.color }}>
                      {r.status}
                    </span>
                  </div>
                  <span>{r.customerName} ({r.guests} guests)</span>
                  <small>Table #{r.tableNumber} • {r.customerPhone}</small>
                </div>
              );
            }) : <div className="empty-state">No reservations in this {calendarRange} range.</div>}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">No reservations found.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Guests</th>
                  <th>Table</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const st = statusColors[r.status] || statusColors.Pending;
                  return (
                    <tr key={r._id}>
                      <td><span className="id-chip">{r.reservationId}</span></td>
                      <td><strong>{r.customerName}</strong></td>
                      <td>{r.customerPhone}</td>
                      <td>{r.date}</td>
                      <td>{r.time}</td>
                      <td>{r.guests}</td>
                      <td><span className="id-chip">Table {r.tableNumber}</span></td>
                      <td>
                        <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600, background: st.bg, border: `1px solid ${st.border}`, color: st.color }}>
                          {r.status}
                        </span>
                      </td>
                      <td className="action-cell" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn-table-view" onClick={() => setViewItem(r)} title="View"><Eye size={14} /></button>
                        <button type="button" className="btn-table-edit" onClick={() => openEdit(r)} title="Edit"><Edit3 size={14} /></button>
                        {r.status === 'Pending' && (
                          <button type="button" className="btn-table-view" onClick={() => updateStatus(r._id, 'Confirmed')}>Confirm</button>
                        )}
                        {r.status !== 'Cancelled' && (
                          <button type="button" className="btn-table-edit" onClick={() => updateStatus(r._id, 'Cancelled')}>Cancel</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(3,10,22,0.72)', display: 'grid', placeItems: 'center', zIndex: 80, padding: 16 }}
          >
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onSubmit={handleSave}
              className="modal-card panel"
              style={{ width: '100%', maxWidth: 520, padding: 22, borderRadius: 14, display: 'grid', gap: 12 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>{editingId ? 'Edit Reservation' : 'New Table Reservation'}</h3>
                <button type="button" className="btn-table-view" onClick={() => setModalOpen(false)}><X size={16} /></button>
              </div>
              {isTableBooked && form.status === 'Confirmed' && (
                <div style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(245, 158, 11, 0.16)', border: '1px solid #fbbf24', color: '#fbbf24', fontSize: '0.82rem' }}>
                  Warning: Table {form.tableNumber} already has a confirmed booking around {form.time}.
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label>Customer Name *<input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} /></label>
                <label>Phone Number *<input required value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} /></label>
                <label>Email<input type="email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} /></label>
                <label>Guests<input type="number" min={1} max={30} value={form.guests} onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })} /></label>
                <label>Date *<input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
                <label>Time *<input type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></label>
                <label>Table Number (1–12)<input type="number" min={1} max={12} value={form.tableNumber} onChange={(e) => setForm({ ...form, tableNumber: Number(e.target.value) })} /></label>
                <label>Status
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} disabled={!isAdmin && editingId}>
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </label>
              </div>
              <label>Special Requests<textarea rows={2} value={form.specialRequests} onChange={(e) => setForm({ ...form, specialRequests: e.target.value })} /></label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn-table-edit" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-table-view" style={{ background: '#0d9488', color: '#fff' }} disabled={saving}>
                  {saving ? 'Saving…' : 'Save Reservation'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(3,10,22,0.72)', display: 'grid', placeItems: 'center', zIndex: 80, padding: 16 }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="modal-card panel"
              style={{ width: '100%', maxWidth: 420, padding: 22, borderRadius: 14, display: 'grid', gap: 10 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>Reservation {viewItem.reservationId}</h3>
                <button type="button" className="btn-table-view" onClick={() => setViewItem(null)}><X size={16} /></button>
              </div>
              <p><strong>Customer:</strong> {viewItem.customerName}</p>
              <p><strong>Phone:</strong> {viewItem.customerPhone}</p>
              {viewItem.customerEmail && <p><strong>Email:</strong> {viewItem.customerEmail}</p>}
              <p><strong>Date &amp; Time:</strong> {viewItem.date} at {viewItem.time}</p>
              <p><strong>Table:</strong> #{viewItem.tableNumber} ({viewItem.guests} guests)</p>
              <p><strong>Status:</strong> {viewItem.status}</p>
              {viewItem.specialRequests && <p><strong>Requests:</strong> {viewItem.specialRequests}</p>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
