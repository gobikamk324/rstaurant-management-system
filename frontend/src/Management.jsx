import React, { useEffect, useMemo, useState } from 'react';
import api, { imageUrl } from './managementApi';
import Profile from './Profile';
import Customers from './Customers';
import CustomerDetails from './CustomerDetails';
import Orders from './Orders';
import OrderDetails from './OrderDetails';
import Reservations from './Reservations';
import RolesPermissions from './RolesPermissions';
import { AccessDenied403, CashierDashboard, ManagerDashboard, StaffDashboard } from './RoleDashboards';
import Dashboard3DScene from './Dashboard3DScene';
import globalNotify from './toast';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Box,
  Boxes,
  CalendarCheck,
  Globe,
  KeyRound,
  LayoutDashboard,
  Menu,
  Package,
  PieChart,
  Plus,
  Radio,
  Shield,
  SlidersHorizontal,
  Store,
  TrendingUp,
  User,
  Users,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react';
import './management.css';
import './dashboard-dark.css';

const blankR = {
  name: '',
  description: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  cuisineType: '',
  openingTime: '',
  closingTime: '',
  isActive: true,
};
const blankF = {
  restaurant: '',
  name: '',
  description: '',
  category: '',
  price: '',
  isAvailable: true,
};
const blankFilters = { search: '', category: '', minPrice: '', maxPrice: '', available: '' };


const chartColors = ['#7c5dfa', '#ff9f7f', '#10b981', '#ec4899', '#a78bfa', '#fbbf24'];


function AvailabilityDonut({ available, unavailable }) {
  const total = available + unavailable;
  const percent = total ? Math.round((available / total) * 100) : 0;
  return <div className="chart-area donut-layout"><div className="donut-chart" style={{ background: `conic-gradient(#26b6a6 0 ${percent}%, #f4a261 ${percent}% 100%)` }}><div className="donut-hole"><strong>{percent}%</strong><small>Available</small></div></div><div className="donut-legend"><span><i className="legend-green" />Available <b>{available}</b></span><span><i className="legend-orange" />Unavailable <b>{unavailable}</b></span></div></div>;
}
function CategoryBars({ data }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return <div className="chart-area horizontal-bars">{data.map((item, index) => <div className="bar-row" key={item.name}><span title={item.name}>{item.name}</span><div className="bar-track"><i style={{ width: `${(item.value / max) * 100}%`, background: chartColors[index % chartColors.length] }} /></div><b>{item.value}</b></div>)}</div>;
}
function RestaurantBars({ data }) {
  const max = Math.max(1, ...data.map((item) => item.items));
  return <div className="chart-area restaurant-bars">{data.map((item) => <div className="restaurant-bar" key={item.name}><strong>{item.items}</strong><div className="restaurant-bar-track"><i style={{ height: `${Math.max(5, (item.items / max) * 100)}%` }} /></div><span title={item.name}>{item.name}</span></div>)}</div>;
}

function TiltCard({ className = '', children, ...props }) {
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg)');
  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTransform(`perspective(1000px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px)`);
  };
  const handleLeave = () => setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg)');
  return (
    <div
      className={`tilt-card-3d ${className}`}
      style={{ transform }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      {...props}
    >
      {children}
    </div>
  );
}

function DashboardOverview({ restaurants, foods, onNavigate }) {
  const [activeSubTab, setActiveSubTab] = useState('statistics');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const filteredFoods = selectedCategory === 'ALL'
    ? foods
    : foods.filter((f) => (f.category || 'Uncategorized') === selectedCategory);

  const activeRestaurants = restaurants.filter((item) => item.isActive).length;
  const availableFoods = filteredFoods.filter((item) => item.isAvailable).length;
  const unavailableFoods = filteredFoods.length - availableFoods;

  const availabilityPct = filteredFoods.length ? Math.round((availableFoods / filteredFoods.length) * 100) : 0;
  const activeVenuePct = restaurants.length ? Math.round((activeRestaurants / restaurants.length) * 100) : 0;
  const healthScore = restaurants.length || foods.length
    ? Math.round((availabilityPct * 0.6) + (activeVenuePct * 0.4))
    : 50;
  const healthLabel = healthScore >= 80 ? 'Optimal' : healthScore >= 50 ? 'Fair' : 'Needs Attention';

  const categoryMap = foods.reduce((acc, food) => {
    const key = food.category || 'Uncategorized';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const categoryData = Object.entries(categoryMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const topRestaurants = restaurants
    .map((r) => ({
      id: r._id,
      name: r.name,
      count: foods.filter((f) => f.restaurant?._id === r._id || f.restaurant === r._id).length,
      active: r.isActive,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const avgPrice = filteredFoods.length
    ? (filteredFoods.reduce((sum, f) => sum + (Number(f.price) || 0), 0) / filteredFoods.length).toFixed(2)
    : '0.00';

  const stats = [
    { label: 'Total Restaurants', value: restaurants.length, icon: <Zap size={18} />, tone: 'blue' },
    { label: 'Total Menu Items', value: filteredFoods.length, icon: <TrendingUp size={18} />, tone: 'green' },
    { label: 'Available Dishes', value: availableFoods, icon: <Boxes size={18} />, tone: 'purple' },
    { label: 'Unavailable Items', value: unavailableFoods, icon: <AlertTriangle size={18} />, tone: 'red' },
  ];

  return (
    <div className="dark-dash">
      <div className="dark-dash-header">
        <div className="dark-dash-title-wrap">
          <div className="dark-dash-logo"><Activity size={18} /></div>
          <div>
            <h2>Restora Operations Analyzer</h2>
            <p>Real-time restaurant monitoring, 3D topology, and menu analytics</p>
          </div>
        </div>
        <div className="dark-dash-actions">
          <button
            type="button"
            className={`dark-action-btn ${activeSubTab === '3d' ? 'active' : ''}`}
            onClick={() => setActiveSubTab(activeSubTab === '3d' ? 'statistics' : '3d')}
          >
            <Box size={15} /> {activeSubTab === '3d' ? 'Show Stats' : '3D View'}
          </button>
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('restaurants')}>
            <Plus size={15} /> Restaurant
          </button>
          <button type="button" className="dark-action-btn" onClick={() => onNavigate('foods')}>
            <Plus size={15} /> Food Item
          </button>
        </div>
      </div>

      <div className="dark-kpi-grid">
        {stats.map((item) => (
          <TiltCard className="dark-kpi-card" key={item.label}>
            <div className="dark-kpi-left">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
            <div className={`dark-kpi-icon ${item.tone}`}>{item.icon}</div>
          </TiltCard>
        ))}
      </div>

      <div className="dark-mid-row">
        <TiltCard className="dark-gauges-wrap">
          <div className="dark-gauge-item">
            <div
              className="dark-gauge-ring"
              style={{
                background: `conic-gradient(#3b82f6 0 ${availabilityPct}%, #1e222d ${availabilityPct}% 100%)`,
              }}
            >
              <span className="dark-gauge-dot" style={{ background: '#3b82f6', boxShadow: '0 0 8px #3b82f6' }} />
              <div className="dark-gauge-inner">
                <strong>{availabilityPct}%</strong>
                <small>{availableFoods} ready</small>
              </div>
            </div>
            <span className="dark-gauge-label">Menu Availability</span>
          </div>

          <div className="dark-gauge-item">
            <div
              className="dark-gauge-ring"
              style={{
                background: `conic-gradient(#10b981 0 ${activeVenuePct}%, #1e222d ${activeVenuePct}% 100%)`,
              }}
            >
              <span className="dark-gauge-dot" style={{ background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
              <div className="dark-gauge-inner">
                <strong>{activeVenuePct}%</strong>
                <small>{activeRestaurants} open</small>
              </div>
            </div>
            <span className="dark-gauge-label">Active Venues</span>
          </div>
        </TiltCard>

        <TiltCard className="dark-filter-card">
          <h3>Category Filters</h3>
          <div className="dark-filter-pills">
            <button
              type="button"
              className={`dark-pill tone-0 ${selectedCategory === 'ALL' ? 'selected' : ''}`}
              onClick={() => setSelectedCategory('ALL')}
            >
              ALL
            </button>
            {categoryData.slice(0, 7).map((cat, idx) => (
              <button
                type="button"
                key={cat.name}
                className={`dark-pill tone-${(idx + 1) % 6} ${selectedCategory === cat.name ? 'selected' : ''}`}
                onClick={() => setSelectedCategory(cat.name)}
              >
                {cat.name.toUpperCase()}
              </button>
            ))}
          </div>
        </TiltCard>
      </div>

      <div className="dark-tabs">
        <button
          type="button"
          className={`dark-tab-btn ${activeSubTab === 'statistics' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('statistics')}
        >
          Statistics
        </button>
        <button
          type="button"
          className={`dark-tab-btn ${activeSubTab === '3d' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('3d')}
        >
          3D Visualizer
        </button>
        <button
          type="button"
          className={`dark-tab-btn ${activeSubTab === 'stream' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('stream')}
        >
          Live Stream
        </button>
      </div>

      {activeSubTab === '3d' && (
        <Dashboard3DScene restaurants={restaurants} foods={filteredFoods} height={400} />
      )}

      {activeSubTab === 'stream' && (
        <TiltCard className="dark-panel">
          <div className="dark-panel-head">
            <Radio size={16} />
            <span>Recent Restaurant Activity</span>
          </div>
          <div className="dark-rank-list">
            {restaurants.length ? restaurants.slice(0, 6).map((item, idx) => (
              <div className="dark-rank-item" key={item._id}>
                <div className="dark-rank-left">
                  <span className="dark-rank-idx">{idx + 1}</span>
                  <span className="dark-rank-name">{item.name}</span>
                </div>
                <div className="dark-rank-right">
                  <span>{item.city || item.address || 'No location'}</span>
                  <span className={item.isActive ? 'dark-trend-up' : 'dark-trend-down'}>
                    {item.isActive ? '● Active' : '● Inactive'}
                  </span>
                </div>
              </div>
            )) : <p className="dark-score-note">No restaurants added yet.</p>}
          </div>
        </TiltCard>
      )}

      {activeSubTab === 'statistics' && (
        <>
          <div className="dark-3col-grid">
            <TiltCard className="dark-panel">
              <div className="dark-panel-head">
                <Shield size={16} />
                <span>Operations Health Score</span>
              </div>
              <div className="dark-score-row">
                <div>
                  <div className="dark-score-num">{healthScore}</div>
                  <div className="dark-score-status">{healthLabel}</div>
                </div>
                <div className="dark-shield-icon"><Shield size={28} /></div>
              </div>
              <div className="dark-progress-track">
                <div className="dark-progress-fill" style={{ width: `${healthScore}%` }} />
              </div>
              <p className="dark-score-note">
                Based on {unavailableFoods} unavailable items and {activeRestaurants} active venues
              </p>
            </TiltCard>

            <TiltCard className="dark-panel">
              <div className="dark-panel-head">
                <Globe size={16} />
                <span>Top Restaurants</span>
              </div>
              <div className="dark-rank-list">
                {topRestaurants.length ? topRestaurants.map((r, i) => (
                  <div className="dark-rank-item" key={r.id}>
                    <div className="dark-rank-left">
                      <span className="dark-rank-idx">{i + 1}</span>
                      <span className="dark-rank-name">{r.name}</span>
                    </div>
                    <div className="dark-rank-right">
                      <span>{r.count} items</span>
                      <span className={r.active ? 'dark-trend-up' : 'dark-trend-down'}>
                        {r.active ? '↗' : '↘'}
                      </span>
                    </div>
                  </div>
                )) : <p className="dark-score-note">No restaurants yet.</p>}
              </div>
            </TiltCard>

            <TiltCard className="dark-panel">
              <div className="dark-panel-head">
                <SlidersHorizontal size={16} />
                <span>Top Categories</span>
              </div>
              <div className="dark-rank-list">
                {categoryData.length ? categoryData.slice(0, 5).map((c, i) => (
                  <div className="dark-rank-item" key={c.name}>
                    <div className="dark-rank-left">
                      <span className="dark-rank-idx">{i + 1}</span>
                      <span className="dark-rank-name white">{c.name}</span>
                    </div>
                    <div className="dark-rank-right">
                      <span>{c.value} dishes</span>
                    </div>
                  </div>
                )) : <p className="dark-score-note">No categories yet.</p>}
              </div>
            </TiltCard>
          </div>

          <div className="dark-bottom-grid">
            <TiltCard className="dark-panel">
              <div className="dark-panel-head">
                <BarChart3 size={16} />
                <span>Operations Metrics</span>
              </div>
              <div className="dark-metric-rows">
                <div className="dark-metric-row"><span>Active Restaurants</span><strong>{activeRestaurants}</strong></div>
                <div className="dark-metric-row"><span>Total Menu Items</span><strong>{filteredFoods.length}</strong></div>
                <div className="dark-metric-row"><span>Available Dishes</span><strong>{availableFoods}</strong></div>
                <div className="dark-metric-row"><span>Avg Dish Price</span><strong>${avgPrice}</strong></div>
                <div className="dark-metric-row"><span>Total Categories</span><strong>{categoryData.length}</strong></div>
              </div>
            </TiltCard>

            <TiltCard className="dark-panel">
              <div className="dark-panel-head">
                <PieChart size={16} />
                <span>Category Distribution</span>
              </div>
              <div className="dark-dist-rows">
                {categoryData.length ? categoryData.slice(0, 4).map((c) => {
                  const pct = foods.length ? ((c.value / foods.length) * 100).toFixed(1) : '0.0';
                  return (
                    <div key={c.name}>
                      <div className="dark-dist-head">
                        <span>{c.name}</span>
                        <strong>{c.value} ({pct}%)</strong>
                      </div>
                      <div className="dark-dist-track">
                        <div className="dark-dist-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                }) : <p className="dark-score-note">Add menu items to see category distribution.</p>}
              </div>
            </TiltCard>
          </div>
        </>
      )}
    </div>
  );
}

const ROLE_TABS = {
  admin: ['dashboard', 'restaurants', 'foods', 'orders', 'order-detail', 'customers', 'customer-detail', 'reservations', 'staff-roles', 'roles-permissions', 'profile'],
  manager: ['dashboard', 'restaurants', 'foods', 'orders', 'order-detail', 'customers', 'customer-detail', 'reservations', 'profile'],
  staff: ['dashboard', 'add-order', 'orders', 'order-detail', 'customers', 'customer-detail', 'profile'],
  cashier: ['dashboard', 'orders', 'order-detail', 'customers', 'customer-detail', 'profile'],
  user: ['dashboard', 'restaurants', 'foods', 'orders', 'order-detail', 'customers', 'customer-detail', 'reservations', 'profile'],
};

const ROLE_LABELS = {
  admin: 'Administrator',
  manager: 'Restaurant Manager',
  staff: 'Kitchen Staff',
  cashier: 'Cashier',
  user: 'Staff Member',
};

function StaffRolesPanel({ onNotify }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [creating, setCreating] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data.users || []);
    } catch {
      onNotify?.('Could not load staff accounts.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const createUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/auth/users', newUser);
      setNewUser({ name: '', email: '', password: '', role: 'staff' });
      onNotify?.('User account created!', 'success');
      await loadUsers();
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not create user.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const updateRole = async (id, role) => {
    try {
      await api.patch(`/auth/users/${id}/role`, { role });
      setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, role } : u)));
      onNotify?.('User role updated!', 'success');
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not update role.', 'error');
    }
  };

  const toggleStatus = async (id, isActive) => {
    try {
      await api.patch(`/auth/users/${id}/status`, { isActive: !isActive });
      setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, isActive: !isActive } : u)));
      onNotify?.(`Account ${!isActive ? 'activated' : 'deactivated'}.`, 'info');
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not update status.', 'error');
    }
  };

  const deleteUser = async (id, name) => {
    if (!window.confirm(`Delete account for ${name}?`)) return;
    try {
      await api.delete(`/auth/users/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      onNotify?.('User account deleted.', 'warning');
    } catch (err) {
      onNotify?.(err.response?.data?.message || 'Could not delete user.', 'error');
    }
  };

  return (
    <section className="panel">
      <div className="heading">
        <div>
          <h2>User &amp; Role Management</h2>
          <p>Add Staff, Managers, or Cashiers and control their access.</p>
        </div>
        <span>{users.length} accounts</span>
      </div>
      <form onSubmit={createUser} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 18 }}>
        <input required placeholder="Full Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
        <input required type="email" placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
        <input required type="password" minLength={8} placeholder="Password (8+ chars)" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
        <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
          <option value="staff">Staff</option>
          <option value="cashier">Cashier</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin</option>
        </select>
        <button type="submit" className="btn-table-view" style={{ background: '#0d9488', color: '#fff' }} disabled={creating}>
          {creating ? 'Adding…' : '+ Add User'}
        </button>
      </form>
      {loading ? (
        <div className="skeleton-grid"><div className="skeleton-line" /><div className="skeleton-line" /></div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      value={u.role}
                      onChange={(e) => updateRole(u._id, e.target.value)}
                    >
                      <option value="admin">Administrator</option>
                      <option value="manager">Manager</option>
                      <option value="cashier">Cashier</option>
                      <option value="staff">Staff</option>
                    </select>
                  </td>
                  <td><span className="status-pill">{u.isActive !== false ? 'Active' : 'Inactive'}</span></td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn-table-view" onClick={() => toggleStatus(u._id, u.isActive !== false)}>
                      {u.isActive !== false ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" className="btn-table-edit" onClick={() => deleteUser(u._id, u.name)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Management({ user, portalRole, onUserUpdate, onLogout }) {
  const dbRole = user?.role || 'staff';
  const userRole = (dbRole === 'admin' || dbRole === 'user') && portalRole ? portalRole : dbRole;
  const allowedTabs = ROLE_TABS[userRole] || ROLE_TABS.staff;
  const can = (t) => allowedTabs.includes(t);

  const getTabFromPath = () => {
    const slug = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (slug && allowedTabs.includes(slug)) return slug;
    return allowedTabs[0] || 'orders';
  };

  const [tab, setTabState] = useState(getTabFromPath);
  const [dragActive, setDragActive] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const setTab = (nextTab) => {
    setTabState(nextTab);
    setMobileMenuOpen(false);
    const targetPath = `/${nextTab}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  useEffect(() => {
    const onPopState = () => setTabState(getTabFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [userRole]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState(null);

  const notify = (text, type = 'success') => {
    if (type === 'error') globalNotify.error(text);
    else if (type === 'warning') globalNotify.warning(text);
    else if (type === 'info') globalNotify.info(text);
    else globalNotify.success(text);
    setToast({ text, type });
    setTimeout(() => setToast(null), 3200);
  };
  const [restaurants, setRestaurants] = useState([]);
  const [foods, setFoods] = useState([]);
  const [rf, setRf] = useState(blankR);
  const [ff, setFf] = useState(blankF);
  const [rid, setRid] = useState('');
  const [fid, setFid] = useState('');
  const [image, setImage] = useState(null);
  const [msg, setMsg] = useState('');
  const [filters, setFilters] = useState(blankFilters);
  const filteredFoods = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return foods;
    return foods.filter((f) =>
      (f.name || '').toLowerCase().includes(q) ||
      (f.category || '').toLowerCase().includes(q) ||
      (f.description || '').toLowerCase().includes(q)
    );
  }, [foods, globalSearch]);

  const filteredRestaurants = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter((r) =>
      (r.name || '').toLowerCase().includes(q) ||
      (r.city || '').toLowerCase().includes(q) ||
      (r.cuisineType || '').toLowerCase().includes(q)
    );
  }, [restaurants, globalSearch]);

  const categories = useMemo(() => [...new Set(foods.map((food) => food.category))].sort(), [foods]);

  const loadR = async () => setRestaurants((await api.get('/restaurants')).data);
  const loadF = async () =>
    setFoods(
      (
        await api.get('/foods', {
          params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')),
        })
      ).data,
    );

  useEffect(() => {
    loadR().catch(() => setMsg('Backend connection failed. Check that the API and MongoDB are running.'));
  }, []);
  useEffect(() => {
    loadF().catch((error) => setMsg(error.response?.data?.message || 'Could not load menu'));
  }, [filters]);

  async function saveR(event) {
    event.preventDefault();
    if (rf.phone && !/^[0-9]{10}$/.test(rf.phone)) {
      window.alert('Phone number must contain exactly 10 digits');
      return;
    }

    try {
      if (rid) await api.put('/restaurants/' + rid, rf);
      else await api.post('/restaurants', rf);
      setRf(blankR);
      setRid('');
      await loadR();
      setMsg('Restaurant saved.');
    } catch (error) {
      setMsg(error.response?.data?.message || 'Save failed');
    }
  }

  async function saveF(event) {
    event.preventDefault();
    const data = new FormData();
    Object.entries(ff).forEach(([key, value]) => data.append(key, value));
    if (image) data.append('image', image);

    try {
      if (fid) await api.put('/foods/' + fid, data);
      else await api.post('/foods', data);
      setFf(blankF);
      setFid('');
      setImage(null);
      document.getElementById('foodfile').value = '';
      await loadF();
      setMsg('Food item saved.');
    } catch (error) {
      setMsg(error.response?.data?.message || 'Save failed');
    }
  }

  async function delR(id) {
    if (!confirm('Delete this restaurant and all its food items?')) return;
    await api.delete('/restaurants/' + id);
    await loadR();
    await loadF();
    setMsg('Restaurant deleted.');
  }

  async function delF(id) {
    if (!confirm('Delete this food item?')) return;
    await api.delete('/foods/' + id);
    await loadF();
    setMsg('Food item deleted.');
  }

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <div className="brand-left">
              <span className="brand-logo">R</span>
              <div className="brand-text">
                <b>RESTORA</b>
                <small>MANAGEMENT</small>
              </div>
            </div>
            <button
              type="button"
              className="mobile-close-btn"
              onClick={() => setMobileMenuOpen(false)}
              title="Close menu"
            >
              <X size={18} />
            </button>
          </div>

          <div className="sidebar-user-card">
            {user?.avatar ? (
              <img src={imageUrl(user.avatar)} alt={user.name} className="sidebar-user-avatar" />
            ) : (
              <div className="sidebar-user-avatar">{initials}</div>
            )}
            <strong>{user?.name || 'User'}</strong>
            <small>{ROLE_LABELS[userRole] || 'Staff Member'}</small>
          </div>

          {can('dashboard') && (
            <div className="nav-group">
              <span className="nav-group-label">MAIN</span>
              <button
                type="button"
                className={`nav-item ${tab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setTab('dashboard')}
              >
                <LayoutDashboard size={17} />
                <span className="nav-label">Overview</span>
              </button>
            </div>
          )}

          <div className="nav-group">
            <span className="nav-group-label">MANAGEMENT</span>
            {can('restaurants') && (
              <button
                type="button"
                className={`nav-item ${tab === 'restaurants' ? 'active' : ''}`}
                onClick={() => setTab('restaurants')}
              >
                <Store size={17} />
                <span className="nav-label">Restaurants</span>
              </button>
            )}
            {can('foods') && (
              <button
                type="button"
                className={`nav-item ${tab === 'foods' ? 'active' : ''}`}
                onClick={() => setTab('foods')}
              >
                <UtensilsCrossed size={17} />
                <span className="nav-label">Food Items</span>
              </button>
            )}
            {can('add-order') && (
              <button
                type="button"
                className={`nav-item ${tab === 'add-order' ? 'active' : ''}`}
                onClick={() => setTab('add-order')}
              >
                <Plus size={17} />
                <span className="nav-label">Add Order</span>
              </button>
            )}
            {can('orders') && (
              <button
                type="button"
                className={`nav-item ${tab === 'orders' || tab === 'order-detail' ? 'active' : ''}`}
                onClick={() => setTab('orders')}
              >
                <Package size={17} />
                <span className="nav-label">{userRole === 'cashier' ? 'Payment' : userRole === 'staff' ? 'Order List' : 'Orders'}</span>
              </button>
            )}
            {can('customers') && (
              <button
                type="button"
                className={`nav-item ${tab === 'customers' || tab === 'customer-detail' ? 'active' : ''}`}
                onClick={() => setTab('customers')}
              >
                <Users size={17} />
                <span className="nav-label">{userRole === 'cashier' ? 'Customer Details' : userRole === 'staff' ? 'Customer List' : 'Customers'}</span>
              </button>
            )}
            {can('reservations') && (
              <button
                type="button"
                className={`nav-item ${tab === 'reservations' ? 'active' : ''}`}
                onClick={() => setTab('reservations')}
              >
                <CalendarCheck size={17} />
                <span className="nav-label">Table Reservations</span>
              </button>
            )}
            {can('staff-roles') && (
              <button
                type="button"
                className={`nav-item ${tab === 'staff-roles' ? 'active' : ''}`}
                onClick={() => setTab('staff-roles')}
              >
                <Shield size={17} />
                <span className="nav-label">User Management</span>
              </button>
            )}
            {can('roles-permissions') && (
              <button
                type="button"
                className={`nav-item ${tab === 'roles-permissions' ? 'active' : ''}`}
                onClick={() => setTab('roles-permissions')}
              >
                <KeyRound size={17} />
                <span className="nav-label">Roles &amp; Permissions</span>
              </button>
            )}
          </div>
        </div>

        <div className="nav-group">
          <span className="nav-group-label">ACCOUNT</span>
          <button
            type="button"
            className={`nav-item ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <User size={17} />
            <span className="nav-label">My Profile</span>
          </button>
          <button type="button" className="nav-item logout" onClick={onLogout}>
            <span>↪</span>
            <span className="nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(true)}
            title="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div className="topbar-search" style={{ position: 'relative' }}>
            <input
              placeholder="Quick search restaurants, foods, orders, customers…"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
            {globalSearch.trim() && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: 6,
                  background: '#0f2038',
                  border: '1px solid rgba(20, 184, 166, 0.4)',
                  borderRadius: 10,
                  padding: 8,
                  zIndex: 50,
                  boxShadow: '0 12px 28px rgba(0,0,0,0.55)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  maxHeight: 280,
                  overflowY: 'auto',
                }}
              >
                {filteredRestaurants.slice(0, 4).map((r) => (
                  <button
                    key={`sr-${r._id}`}
                    type="button"
                    className="btn-table-view"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => { setTab('restaurants'); setGlobalSearch(''); }}
                  >
                    Restaurant: {r.name} {r.city ? `(${r.city})` : ''}
                  </button>
                ))}
                {filteredFoods.slice(0, 4).map((f) => (
                  <button
                    key={`sf-${f._id}`}
                    type="button"
                    className="btn-table-view"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => { setTab('foods'); setGlobalSearch(''); }}
                  >
                    Food: {f.name} ({f.category || 'Menu'})
                  </button>
                ))}
                {can('orders') && (
                  <button
                    type="button"
                    className="btn-table-view"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => { setTab('orders'); setGlobalSearch(''); }}
                  >
                    Search Orders for "{globalSearch}" →
                  </button>
                )}
                {can('customers') && (
                  <button
                    type="button"
                    className="btn-table-view"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => { setTab('customers'); setGlobalSearch(''); }}
                  >
                    Search Customers for "{globalSearch}" →
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="notif-btn"
              onClick={() => notify('All systems running smoothly!', 'success')}
              title="Notifications"
            >
              🔔
            </button>
            <button type="button" className="user-chip" onClick={() => setTab('profile')}>
              {user?.avatar ? (
                <img src={imageUrl(user.avatar)} alt={user.name} className="user-chip-avatar" />
              ) : (
                <span className="user-chip-avatar">{initials}</span>
              )}
              <span>{user?.name || 'User'}</span>
            </button>
          </div>
        </header>

        <div className="content-body">
          {msg && (
            <div className="message">
              {msg}
              <button type="button" onClick={() => setMsg('')}>×</button>
            </div>
          )}

          {tab === 'profile' ? (
            <Profile user={user} onUserUpdate={onUserUpdate} onLogout={onLogout} onNotify={notify} />
          ) : tab === 'orders' || tab === 'add-order' ? (
            <Orders
              restaurants={restaurants}
              foods={foods}
              cashierOnly={userRole === 'cashier'}
              onViewOrder={(id) => { setSelectedOrderId(id); setTab('order-detail'); }}
              onNotify={notify}
            />
          ) : tab === 'order-detail' ? (
            <OrderDetails
              orderId={selectedOrderId}
              onBack={() => setTab('orders')}
              onNotify={notify}
            />
          ) : tab === 'customers' ? (
            <Customers
              restaurants={restaurants}
              onViewCustomer={(id) => { setSelectedCustomerId(id); setTab('customer-detail'); }}
              onNotify={notify}
            />
          ) : tab === 'customer-detail' ? (
            <CustomerDetails
              customerId={selectedCustomerId}
              onBack={() => setTab('customers')}
              onOpenOrder={(id) => { setSelectedOrderId(id); setTab('order-detail'); }}
              onNotify={notify}
            />
          ) : tab === 'reservations' ? (
            <Reservations isAdmin={userRole === 'admin' || userRole === 'manager'} />
          ) : tab === 'roles-permissions' ? (
            <RolesPermissions />
          ) : tab === 'staff-roles' ? (
            <StaffRolesPanel onNotify={notify} />
          ) : !can(tab) ? (
            <AccessDenied403 role={ROLE_LABELS[userRole] || userRole} onGoHome={() => setTab('dashboard')} />
          ) : tab === 'dashboard' ? (
            userRole === 'manager' ? (
              <ManagerDashboard restaurants={filteredRestaurants} foods={filteredFoods} onNavigate={setTab} />
            ) : userRole === 'cashier' ? (
              <CashierDashboard foods={filteredFoods} onNavigate={setTab} />
            ) : userRole === 'staff' ? (
              <StaffDashboard foods={filteredFoods} onNavigate={setTab} />
            ) : (
              <DashboardOverview restaurants={filteredRestaurants} foods={filteredFoods} onNavigate={setTab} />
            )
          ) : tab === 'restaurants' ? (
            <section className="panel">
              <div className="heading">
                <div>
                  <h2>{rid ? 'Edit restaurant' : 'Add a restaurant'}</h2>
                  <p>Maintain outlet details and operating information.</p>
                </div>
                <span>{restaurants.length} records</span>
              </div>
              <form className="form" onSubmit={saveR}>
                {[
                  ['Restaurant name *', 'name'],
                  ['Cuisine type', 'cuisineType'],
                  ['Phone', 'phone'],
                  ['Email', 'email'],
                  ['City', 'city'],
                  ['Address *', 'address'],
                  ['Opening time', 'openingTime'],
                  ['Closing time', 'closingTime'],
                ].map(([label, key]) => (
                  <label key={key}>
                    {label}
                    <input
                      required={label.includes('*')}
                      type={
                        key.includes('Time')
                          ? 'time'
                          : key === 'email'
                            ? 'email'
                            : key === 'phone'
                              ? 'tel'
                              : 'text'
                      }
                      name={key}
                      placeholder={key === 'phone' ? 'Enter 10-digit phone number' : undefined}
                      value={rf[key]}
                      maxLength={key === 'phone' ? 10 : undefined}
                      pattern={key === 'phone' ? '[0-9]{10}' : undefined}
                      title={key === 'phone' ? 'Phone number must contain exactly 10 digits' : undefined}
                      onChange={(event) => {
                        const value =
                          key === 'phone' ? event.target.value.replace(/\D/g, '').slice(0, 10) : event.target.value;
                        setRf({ ...rf, [key]: value });
                      }}
                    />
                  </label>
                ))}
                <label className="wide">
                  Description
                  <textarea value={rf.description} onChange={(event) => setRf({ ...rf, description: event.target.value })} />
                </label>
                <label>
                  Status
                  <select
                    value={String(rf.isActive)}
                    onChange={(event) => setRf({ ...rf, isActive: event.target.value === 'true' })}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
                <div className="actions">
                  <button className="primary">{rid ? 'Update restaurant' : 'Add restaurant'}</button>
                  {rid && (
                    <button
                      type="button"
                      onClick={() => {
                        setRid('');
                        setRf(blankR);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>RESTAURANT</th>
                      <th>CUISINE</th>
                      <th>LOCATION</th>
                      <th>PHONE</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {restaurants.map((restaurant) => (
                      <tr key={restaurant._id}>
                        <td>
                          <b>{restaurant.name}</b>
                          <small>{restaurant.email}</small>
                        </td>
                        <td>{restaurant.cuisineType || '—'}</td>
                        <td>{restaurant.city || restaurant.address}</td>
                        <td>{restaurant.phone || '—'}</td>
                        <td>{restaurant.isActive ? 'Active' : 'Inactive'}</td>
                        <td>
                          <button
                            className="textbtn"
                            onClick={() => {
                              setRf({ ...restaurant });
                              setRid(restaurant._id);
                              window.scrollTo(0, 0);
                            }}
                          >
                            Edit
                          </button>
                          <button className="textbtn red" onClick={() => delR(restaurant._id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {!restaurants.length && (
                      <tr>
                        <td colSpan="6" className="empty">
                          No restaurants added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <>
              <section className="panel">
                <div className="heading">
                  <div>
                    <h2>{fid ? 'Edit food item' : 'Add a food item'}</h2>
                    <p>Create menu items, set prices and upload food photos.</p>
                  </div>
                </div>
                {!restaurants.length && (
                  <p className="warning">Add a restaurant first. Food items must belong to a restaurant.</p>
                )}
                <form className="form" onSubmit={saveF}>
                  <label>
                    Restaurant *
                    <select required value={ff.restaurant} onChange={(event) => setFf({ ...ff, restaurant: event.target.value })}>
                      <option value="">Choose restaurant</option>
                      {restaurants.map((restaurant) => (
                        <option key={restaurant._id} value={restaurant._id}>
                          {restaurant.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Food name *
                    <input required value={ff.name} onChange={(event) => setFf({ ...ff, name: event.target.value })} />
                  </label>
                  <label>
                    Category *
                    <input
                      required
                      placeholder="Main course, dessert..."
                      value={ff.category}
                      onChange={(event) => setFf({ ...ff, category: event.target.value })}
                    />
                  </label>
                  <label>
                    Price (₹) *
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={ff.price}
                      onChange={(event) => setFf({ ...ff, price: event.target.value })}
                    />
                  </label>
                  <label>
                    Food image (JPG/PNG/WEBP, max 5 MB)
                    <div
                      className={`dropzone-3d ${dragActive ? 'drag-active' : ''}`}
                      onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) setImage(file);
                      }}
                      onClick={() => document.getElementById('foodfile')?.click()}
                    >
                      <input
                        id="foodfile"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        style={{ display: 'none' }}
                        onChange={(event) => setImage(event.target.files[0] || null)}
                      />
                      {image && (
                        <img
                          src={URL.createObjectURL(image)}
                          alt="Food preview"
                          style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8, marginBottom: 6, border: '1px solid rgba(20, 184, 166, 0.45)' }}
                        />
                      )}
                      <strong>{image ? image.name : 'Drag & drop food image here, or click to browse'}</strong>
                      <span>{image ? `${(image.size / 1024).toFixed(1)} KB` : 'Supports JPG, PNG, WEBP'}</span>
                    </div>
                  </label>
                  <label>
                    Availability
                    <select
                      value={String(ff.isAvailable)}
                      onChange={(event) => setFf({ ...ff, isAvailable: event.target.value === 'true' })}
                    >
                      <option value="true">Available</option>
                      <option value="false">Not available</option>
                    </select>
                  </label>
                  <label className="wide">
                    Description
                    <textarea value={ff.description} onChange={(event) => setFf({ ...ff, description: event.target.value })} />
                  </label>
                  <div className="actions">
                    <button className="primary" disabled={!restaurants.length}>
                      {fid ? 'Update food item' : 'Add food item'}
                    </button>
                    {fid && (
                      <button
                        type="button"
                        onClick={() => {
                          setFid('');
                          setFf(blankF);
                          setImage(null);
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </section>
              <section className="panel">
                <div className="heading">
                  <div>
                    <h2>Menu catalogue</h2>
                    <p>Search and filter by category, price and availability.</p>
                  </div>
                  <span>{foods.length} items</span>
                </div>
                <div className="filters">
                  <input
                    placeholder="Search food name or description"
                    value={filters.search}
                    onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                  />
                  <select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>
                    <option value="">All categories</option>
                    {categories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="Min ₹"
                    value={filters.minPrice}
                    onChange={(event) => setFilters({ ...filters, minPrice: event.target.value })}
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max ₹"
                    value={filters.maxPrice}
                    onChange={(event) => setFilters({ ...filters, maxPrice: event.target.value })}
                  />
                  <select
                    value={filters.available}
                    onChange={(event) => setFilters({ ...filters, available: event.target.value })}
                  >
                    <option value="">All availability</option>
                    <option value="true">Available</option>
                    <option value="false">Unavailable</option>
                  </select>
                  <button onClick={() => setFilters(blankFilters)}>Clear</button>
                </div>
                <div className="cards">
                  {foods.map((food) => (
                    <article key={food._id}>
                      <div className="photo">
                        {food.image ? <img src={imageUrl(food.image)} alt={food.name} /> : <span>🍽️</span>}
                        <em className={food.isAvailable ? 'available' : 'unavailable'}>
                          {food.isAvailable ? 'Available' : 'Unavailable'}
                        </em>
                      </div>
                      <div className="foodbody">
                        <div className="meta">
                          <span>{food.category}</span>
                          <b>₹{Number(food.price).toFixed(2)}</b>
                        </div>
                        <h3>{food.name}</h3>
                        <p>{food.description || 'No description added.'}</p>
                        <small>{food.restaurant?.name || 'Restaurant'}</small>
                        <div className="cardactions">
                          <button
                            className="textbtn"
                            onClick={() => {
                              setFf({
                                restaurant: food.restaurant?._id || '',
                                name: food.name,
                                description: food.description || '',
                                category: food.category,
                                price: food.price,
                                isAvailable: food.isAvailable,
                              });
                              setFid(food._id);
                              window.scrollTo(0, 0);
                            }}
                          >
                            Edit
                          </button>
                          <button className="textbtn red" onClick={() => delF(food._id)}>
                            Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                  {!foods.length && (
                    <p className="empty">No matching food items. Add a food item or change your filters.</p>
                  )}
                </div>
              </section>
            </>
          )}
          <footer>RESTORA MANAGEMENT SUITE · REACT · EXPRESS · MONGODB</footer>
        </div>
      </div>
      {toast && <div className={`toast-banner ${toast.type}`}>{toast.text}</div>}
    </div>
  );
}
