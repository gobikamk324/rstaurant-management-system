import React, { useEffect, useMemo, useState } from 'react';
import { Package, Clock, ChefHat, CheckCircle2 } from 'lucide-react';
import api from './api';
import './orders.css';

export default function Orders({ restaurants = [], foods = [], cashierOnly = false, onViewOrder, onNotify }) {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, preparing: 0, completed: 0, cancelled: 0 });
  const [loading, setLoading] = useState(true);
  const [kdsMode, setKdsMode] = useState(false);
  const [livePolling, setLivePolling] = useState(true);
  const [payOrder, setPayOrder] = useState(null);
  const [payMode, setPayMode] = useState('UPI');
  const prevOrderCountRef = React.useRef(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [restaurantFilter, setRestaurantFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Create order drawer/modal
  const [createOpen, setCreateOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [restaurantId, setRestaurantId] = useState('');
  const [selectedItems, setSelectedItems] = useState({});
  const [taxRate, setTaxRate] = useState(5);
  const [additionalCharges, setAdditionalCharges] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [ordRes, cusRes] = await Promise.all([api.get('/orders'), api.get('/customers')]);
      setOrders(ordRes.data.orders || []);
      setSummary(ordRes.data.summary || summary);
      setCustomers(cusRes.data.customers || []);
    } catch {
      onNotify?.('Could not load orders.', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!livePolling) return;
    const timer = setInterval(async () => {
      try {
        const ordRes = await api.get('/orders');
        const nextOrders = ordRes.data.orders || [];
        if (prevOrderCountRef.current !== null && nextOrders.length > prevOrderCountRef.current) {
          onNotify?.('New order arrived!', 'success');
          try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            gain.gain.setValueAtTime(0.08, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.35);
          } catch {}
        }
        prevOrderCountRef.current = nextOrders.length;
        setOrders(nextOrders);
        if (ordRes.data.summary) setSummary(ordRes.data.summary);
      } catch {}
    }, 15000);
    return () => clearInterval(timer);
  }, [livePolling]);

  const restaurantFoods = useMemo(() => {
    if (!restaurantId) return [];
    return foods.filter((f) => String(f.restaurant?._id || f.restaurant) === String(restaurantId));
  }, [foods, restaurantId]);

  const orderTotals = useMemo(() => {
    let subtotal = 0;
    for (const food of restaurantFoods) {
      const qty = selectedItems[food._id] || 0;
      if (qty > 0) subtotal += Number(food.price) * qty;
    }
    const tax = Math.round((subtotal * Number(taxRate || 0)) / 100);
    const extra = Math.max(0, Number(additionalCharges) || 0);
    return { subtotal, tax, extra, grandTotal: subtotal + tax + extra };
  }, [restaurantFoods, selectedItems, taxRate, additionalCharges]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (restaurantFilter !== 'all') {
        const oid = String(o.restaurant?._id || o.restaurant || '');
        if (oid !== String(restaurantFilter)) return false;
      }
      if (dateFilter) {
        const d = new Date(o.createdAt).toISOString().slice(0, 10);
        if (d !== dateFilter) return false;
      }
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        (o.customer?.name || '').toLowerCase().includes(q) ||
        (o.restaurant?.name || '').toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter, restaurantFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  function setItemQty(foodId, delta) {
    setSelectedItems((prev) => {
      const next = Math.max(0, (prev[foodId] || 0) + delta);
      return { ...prev, [foodId]: next };
    });
  }

  async function handleCreateOrder(e) {
    e.preventDefault();
    const items = Object.entries(selectedItems)
      .filter(([, qty]) => qty > 0)
      .map(([foodId, quantity]) => ({ foodId, quantity }));

    if (!customerId || !restaurantId || items.length === 0) {
      onNotify?.('Select a customer, restaurant, and at least one food item.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.post('/orders', {
        customerId,
        restaurantId,
        items,
        taxRate: Number(taxRate || 0),
        additionalCharges: Number(additionalCharges || 0),
        notes
      });
      onNotify?.('Order created successfully!', 'success');
      setCreateOpen(false);
      setSelectedItems({});
      setNotes('');
      await loadData();
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not create order.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="orders-page">
      <div className="module-head">
        <div>
          <h2>Order Management</h2>
          <p>Track, create, and manage customer orders from kitchen to completion.</p>
        </div>
        <button type="button" className="btn-primary-gradient" onClick={() => setCreateOpen(true)}>
          + Create Order
        </button>
      </div>

      {!cashierOnly && (
        <div className="kpi-grid">
        <div className="kpi-card kpi-purple">
          <div className="kpi-icon"><Package size={20} /></div>
          <div>
            <span className="kpi-label">Total Orders</span>
            <strong className="kpi-value">{summary.total}</strong>
            <small>All recorded orders</small>
          </div>
        </div>
        <div className="kpi-card kpi-peach">
          <div className="kpi-icon"><Clock size={20} /></div>
          <div>
            <span className="kpi-label">Pending Orders</span>
            <strong className="kpi-value">{summary.pending}</strong>
            <small>Awaiting processing</small>
          </div>
        </div>
        <div className="kpi-card kpi-pink">
          <div className="kpi-icon"><ChefHat size={20} /></div>
          <div>
            <span className="kpi-label">Preparing</span>
            <strong className="kpi-value">{summary.preparing}</strong>
            <small>Being prepared</small>
          </div>
        </div>
        <div className="kpi-card kpi-mint">
          <div className="kpi-icon"><CheckCircle2 size={20} /></div>
          <div>
            <span className="kpi-label">Completed</span>
            <strong className="kpi-value">{summary.completed}</strong>
            <small>Successfully fulfilled</small>
          </div>
        </div>
      </div>
      )}

      <div className="table-card">
        <div className="table-toolbar">
          <input
            className="search-input"
            placeholder="Search by Order ID, customer, or restaurant…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <div className="toolbar-filters">
            <select value={restaurantFilter} onChange={(e) => { setRestaurantFilter(e.target.value); setPage(1); }}>
              <option value="all">All Restaurants</option>
              {restaurants.map((r) => (
                <option key={r._id} value={r._id}>{r.name}</option>
              ))}
            </select>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Preparing">Preparing</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
            />
            {!cashierOnly && (
              <button
                type="button"
                className="btn-table-view"
                onClick={() => setKdsMode((v) => !v)}
              >
                {kdsMode ? 'Table View' : 'KDS Board'}
              </button>
            )}
            <button
              type="button"
              className="btn-table-view"
              onClick={() => setLivePolling((v) => !v)}
              title="Toggle 15s live order polling"
            >
              {livePolling ? '● Live (15s)' : '○ Paused'}
            </button>
            <button
              type="button"
              className="btn-table-view"
              onClick={() => {
                const rows = [
                  ['Order ID', 'Customer', 'Restaurant', 'Items', 'Total', 'Status'],
                  ...filtered.map((o) => [
                    o.orderId,
                    o.customer?.name || '',
                    o.restaurant?.name || '',
                    o.items?.length || 0,
                    o.totalAmount,
                    o.status,
                  ]),
                ];
                const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'orders-export.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Export CSV
            </button>
          </div>
        </div>

        {loading ? (
          <div className="skeleton-grid">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        ) : kdsMode ? (
          <div className="kds-grid">
            {['Pending', 'Preparing', 'Completed'].map((colStatus) => {
              const colOrders = filtered.filter((o) => o.status === colStatus);
              const nextStatus = colStatus === 'Pending' ? 'Preparing' : colStatus === 'Preparing' ? 'Completed' : null;
              return (
                <div className="kds-col" key={colStatus}>
                  <h3><span>{colStatus}</span><span>{colOrders.length}</span></h3>
                  {colOrders.map((ord) => (
                    <div className="kds-card" key={ord._id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <strong>#{ord.orderId}</strong>
                        <span>₹{ord.totalAmount}</span>
                      </div>
                      <small>{ord.customer?.name || 'Guest'} • {ord.restaurant?.name || 'Main'}</small>
                      {nextStatus && (
                        <button
                          type="button"
                          className="btn-table-view"
                          onClick={async () => {
                            try {
                              await api.patch(`/orders/${ord._id}/status`, { status: nextStatus });
                              setOrders((prev) => prev.map((x) => (x._id === ord._id ? { ...x, status: nextStatus } : x)));
                              onNotify?.(`Order #${ord.orderId} moved to ${nextStatus}`, 'success');
                            } catch {
                              onNotify?.('Could not update order status.', 'error');
                            }
                          }}
                        >
                          Move to {nextStatus} →
                        </button>
                      )}
                    </div>
                  ))}
                  {colOrders.length === 0 && <small>No {colStatus.toLowerCase()} orders</small>}
                </div>
              );
            })}
          </div>
        ) : paginated.length === 0 ? (
          <div className="empty-state">No orders found.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Restaurant</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((ord) => (
                    <tr key={ord._id}>
                      <td><span className="id-chip">{ord.orderId}</span></td>
                      <td><strong>{ord.customer?.name || '—'}</strong></td>
                      <td><span className="id-chip">{ord.restaurant?.name || '—'}</span></td>
                      <td><span className="count-pill">{ord.items?.length || 0}</span></td>
                      <td><strong>₹{ord.totalAmount}</strong></td>
                      <td>
                        <span className={`order-badge status-${ord.status.toLowerCase()}`}>
                          {ord.status}
                        </span>
                      </td>
                      <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn-table-view" onClick={() => onViewOrder(ord._id)}>
                          View Details
                        </button>
                        <button
                          type="button"
                          className="btn-table-view"
                          style={{ background: '#0d9488', color: '#fff' }}
                          onClick={() => { setPayOrder(ord); setPayMode(ord.paymentMethod || 'UPI'); }}
                        >
                          Pay / QR
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="pagination-bar">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Prev</button>
                <span>Page {page} of {totalPages}</span>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next →</button>
              </div>
            )}
          </>
        )}
      </div>

      {createOpen && (
        <div className="modal-backdrop" onClick={() => setCreateOpen(false)}>
          <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Create New Order</h3>
              <button type="button" className="modal-close" onClick={() => setCreateOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateOrder} className="modal-form">
              <div className="form-two-col">
                <label>
                  Select Customer
                  <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
                    <option value="">Choose customer…</option>
                    {customers.map((c) => (
                      <option key={c._id} value={c._id}>{c.name} ({c.phone})</option>
                    ))}
                  </select>
                </label>
                <label>
                  Select Restaurant
                  <select
                    value={restaurantId}
                    onChange={(e) => { setRestaurantId(e.target.value); setSelectedItems({}); }}
                    required
                  >
                    <option value="">Choose restaurant…</option>
                    {restaurants.map((r) => (
                      <option key={r._id} value={r._id}>{r.name}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="order-food-picker">
                <span className="picker-label">Select Food Items</span>
                {!restaurantId ? (
                  <p className="muted-text">Please select a restaurant to view its menu.</p>
                ) : restaurantFoods.length === 0 ? (
                  <p className="muted-text">No food items found for this restaurant.</p>
                ) : (
                  <div className="picker-list">
                    {restaurantFoods.map((food) => {
                      const qty = selectedItems[food._id] || 0;
                      return (
                        <div key={food._id} className="picker-item">
                          <div>
                            <strong>{food.name}</strong>
                            <small>₹{food.price} · {food.category || 'General'}</small>
                          </div>
                          <div className="qty-controls">
                            <button type="button" onClick={() => setItemQty(food._id, -1)}>−</button>
                            <span>{qty}</span>
                            <button type="button" onClick={() => setItemQty(food._id, 1)}>+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="form-two-col">
                <label>
                  Tax (%)
                  <input type="number" min="0" max="50" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
                </label>
                <label>
                  Additional Charges (₹)
                  <input type="number" min="0" value={additionalCharges} onChange={(e) => setAdditionalCharges(e.target.value)} />
                </label>
              </div>

              <div className="order-summary-box">
                <div><span>Food Total</span><strong>₹{orderTotals.subtotal}</strong></div>
                <div><span>Tax ({taxRate}%)</span><strong>₹{orderTotals.tax}</strong></div>
                <div><span>Additional Charges</span><strong>₹{orderTotals.extra}</strong></div>
                <div className="grand-total"><span>Grand Total</span><strong>₹{orderTotals.grandTotal}</strong></div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-soft-purple" onClick={() => setCreateOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary-gradient" disabled={saving}>
                  {saving ? 'Creating…' : 'Place Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {payOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(3,10,22,0.75)', display: 'grid', placeItems: 'center', zIndex: 90, padding: 16 }}>
          <div className="modal-card panel" style={{ width: '100%', maxWidth: 420, padding: 22, borderRadius: 14, display: 'grid', gap: 12, textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Collect Payment — #{payOrder.orderId}</h3>
              <button type="button" className="btn-table-view" onClick={() => setPayOrder(null)}>✕</button>
            </div>
            <p style={{ margin: 0 }}>Amount Due: <strong>₹{payOrder.totalAmount}</strong></p>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
              {['UPI', 'Card', 'Cash', 'NetBanking'].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="btn-table-view"
                  style={payMode === m ? { background: '#0d9488', color: '#fff' } : {}}
                  onClick={() => setPayMode(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            {payMode !== 'Cash' && (
              <div style={{ background: '#ffffff', padding: 10, borderRadius: 10, width: 'fit-content', margin: '0 auto' }}>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`restora://pay?mode=${payMode}&order=${payOrder.orderId}&amount=${payOrder.totalAmount}`)}`}
                  alt={`${payMode} QR Code`}
                  width={150}
                  height={150}
                />
              </div>
            )}
            <small>Scan {payMode} QR or confirm {payMode} payment</small>
            <button
              type="button"
              className="btn-table-view"
              style={{ background: '#0d9488', color: '#fff', padding: '10px 14px' }}
              onClick={async () => {
                try {
                  await api.patch(`/orders/${payOrder._id}/status`, { status: 'Completed' });
                  setOrders((prev) => prev.map((x) => (x._id === payOrder._id ? { ...x, status: 'Completed', paymentStatus: 'Paid', paymentMethod: payMode } : x)));
                  onNotify?.(`Payment of ₹${payOrder.totalAmount} received via ${payMode}!`, 'success');
                  setPayOrder(null);
                } catch {
                  onNotify?.('Could not process payment.', 'error');
                }
              }}
            >
              Confirm {payMode} Payment
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
