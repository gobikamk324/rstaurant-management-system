import React, { useEffect, useState } from 'react';
import api from './api';
import './orders.css';

const WORKFLOW_STEPS = ['Pending', 'Preparing', 'Completed'];

export default function OrderDetails({ orderId, onBack, onNotify }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  async function loadOrder() {
    if (!orderId) return;
    setLoading(true);
    try {
      const res = await api.get(`/orders/${orderId}`);
      setOrder(res.data.order);
    } catch {
      onNotify?.('Could not load order details.', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  async function updateOrder(payload) {
    setUpdating(true);
    try {
      const res = await api.patch(`/orders/${order._id}/status`, payload);
      setOrder(res.data.order);
      onNotify?.('Order updated!', 'success');
    } catch {
      onNotify?.('Could not update order.', 'error');
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <div className="empty-state">Loading order details…</div>;
  if (!order) return <div className="empty-state">Order not found.</div>;

  return (
    <div className="orders-page">
      <div className="module-head">
        <div>
          <button type="button" className="btn-back" onClick={onBack}>← Back to Orders</button>
          <h2>Order {order.orderId}</h2>
          <p>Placed on {new Date(order.createdAt).toLocaleString('en-IN')}</p>
        </div>
        <div className="order-head-badges">
          <span className={`order-badge status-${order.status.toLowerCase()}`}>{order.status}</span>
          <span className={`payment-badge pay-${order.paymentStatus}`}>
            Payment: {order.paymentStatus.toUpperCase()}
          </span>
        </div>
      </div>

      <div className="order-workflow-card">
        <h4>Order Workflow &amp; Actions</h4>
        <div className="workflow-steps">
          {WORKFLOW_STEPS.map((step) => {
            const active = order.status === step;
            return (
              <button
                key={step}
                type="button"
                disabled={updating || order.status === 'Cancelled'}
                className={`workflow-btn ${active ? 'active' : ''}`}
                onClick={() => updateOrder({ status: step })}
              >
                {step}
              </button>
            );
          })}
          {order.status !== 'Cancelled' && order.status !== 'Completed' && (
            <button
              type="button"
              disabled={updating}
              className="workflow-btn cancel"
              onClick={() => updateOrder({ status: 'Cancelled' })}
            >
              Cancel Order
            </button>
          )}
          <button
            type="button"
            disabled={updating || order.paymentStatus === 'paid'}
            className="workflow-btn paid"
            onClick={() => updateOrder({ paymentStatus: 'paid' })}
          >
            {order.paymentStatus === 'paid' ? '✓ Paid' : 'Mark as Paid'}
          </button>
        </div>
      </div>

      <div className="customer-detail-grid">
        <section className="detail-card">
          <h4>Customer Information</h4>
          <div className="detail-list">
            <div><span>Name</span><strong>{order.customer?.name || '—'}</strong></div>
            <div><span>Customer ID</span><strong>{order.customer?.customerId || '—'}</strong></div>
            <div><span>Phone</span><strong>{order.customer?.phone || '—'}</strong></div>
            <div><span>Email</span><strong>{order.customer?.email || '—'}</strong></div>
          </div>
        </section>

        <section className="detail-card">
          <h4>Restaurant Details</h4>
          <div className="detail-list">
            <div><span>Restaurant</span><strong>{order.restaurant?.name || '—'}</strong></div>
            <div><span>Address</span><strong>{order.restaurant?.address || '—'}</strong></div>
            <div><span>Phone</span><strong>{order.restaurant?.phone || '—'}</strong></div>
          </div>
        </section>
      </div>

      <section className="table-card">
        <h4>Ordered Food Items</h4>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td><strong>{item.name}</strong></td>
                  <td>₹{item.price}</td>
                  <td>{item.quantity}</td>
                  <td><strong>₹{item.subtotal}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="order-summary-box" style={{ marginTop: 16 }}>
          <div><span>Subtotal</span><strong>₹{order.subtotal}</strong></div>
          <div><span>Tax</span><strong>₹{order.tax}</strong></div>
          <div><span>Additional Charges</span><strong>₹{order.additionalCharges}</strong></div>
          <div className="grand-total"><span>Total Bill</span><strong>₹{order.totalAmount}</strong></div>
        </div>
      </section>

      <section className="detail-card">
        <h4>Order Status History</h4>
        <div className="history-timeline">
          {(order.statusHistory || []).map((entry, idx) => (
            <div key={idx} className="history-item">
              <span className="history-dot" />
              <div>
                <strong>{entry.status}</strong>
                <p>{entry.note}</p>
                <small>{new Date(entry.changedAt).toLocaleString('en-IN')}</small>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
