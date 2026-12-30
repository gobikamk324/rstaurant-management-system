import React, { useEffect, useState } from 'react';
import api from './api';
import './customers.css';

export default function CustomerDetails({ customerId, onBack, onOpenOrder, onNotify }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!customerId) return;
    setLoading(true);
    api.get(`/customers/${customerId}`)
      .then((res) => setData(res.data))
      .catch(() => onNotify?.('Could not load customer details.', 'error'))
      .finally(() => setLoading(false));
  }, [customerId]);

  if (loading) return <div className="empty-state">Loading customer profile…</div>;
  if (!data?.customer) return <div className="empty-state">Customer not found.</div>;

  const { customer, orders = [], favouriteItems = [] } = data;

  return (
    <div className="customers-page">
      <div className="module-head">
        <div>
          <button type="button" className="btn-back" onClick={onBack}>← Back to Customers</button>
          <h2>{customer.name}</h2>
          <p>Customer ID: <strong>{customer.customerId}</strong></p>
        </div>
        <span className={`status-pill ${customer.status}`}>
          {customer.status === 'active' ? '● Active Customer' : '● Inactive Customer'}
        </span>
      </div>

      <div className="customer-detail-grid">
        <section className="detail-card">
          <h4>Personal Details</h4>
          <div className="detail-list">
            <div><span>Phone</span><strong>{customer.phone}</strong></div>
            <div><span>Email</span><strong>{customer.email || 'Not provided'}</strong></div>
            <div><span>Address</span><strong>{customer.address || 'Not provided'}</strong></div>
            <div><span>Total Orders</span><strong>{customer.totalOrders}</strong></div>
            <div><span>Total Spent</span><strong>₹{customer.totalSpent || 0}</strong></div>
          </div>
        </section>

        <section className="detail-card">
          <h4>Favourite Items</h4>
          {favouriteItems.length === 0 ? (
            <p className="muted-text">No food items ordered yet.</p>
          ) : (
            <div className="fav-list">
              {favouriteItems.map((item) => (
                <div key={item.name} className="fav-row">
                  <span>{item.name}</span>
                  <strong>{item.quantity}x (₹{item.spent})</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="table-card">
        <div className="detail-card-head">
          <h4>Purchase History &amp; Recent Activity</h4>
          <small>Click any order to view full order details</small>
        </div>
        {orders.length === 0 ? (
          <div className="empty-state">No orders placed by this customer yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Restaurant</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord._id} className="clickable-row" onClick={() => onOpenOrder(ord._id)}>
                    <td><span className="id-chip">{ord.orderId}</span></td>
                    <td>{ord.restaurant?.name || '—'}</td>
                    <td>{ord.items?.length || 0}</td>
                    <td><strong>₹{ord.totalAmount}</strong></td>
                    <td><span className={`order-badge status-${ord.status.toLowerCase()}`}>{ord.status}</span></td>
                    <td>{new Date(ord.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
