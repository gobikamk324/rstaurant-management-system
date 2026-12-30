import React, { useEffect, useMemo, useState } from 'react';
import api, { imageUrl } from './managementApi';
import Profile from './Profile';
import Customers from './Customers';
import CustomerDetails from './CustomerDetails';
import Orders from './Orders';
import OrderDetails from './OrderDetails';
import './management.css';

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

function DashboardOverview({ restaurants, foods, onNavigate }) {
  const activeRestaurants = restaurants.filter((item) => item.isActive).length;
  const availableFoods = foods.filter((item) => item.isAvailable).length;
  const unavailableFoods = foods.length - availableFoods;
  const categoryMap = foods.reduce((acc, food) => {
    const key = food.category || 'Uncategorized';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const categoryData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));
  const restaurantData = restaurants.slice(0, 7).map((restaurant) => ({
    name: restaurant.name.length > 16 ? `${restaurant.name.slice(0, 16)}…` : restaurant.name,
    items: foods.filter((food) => food.restaurant?._id === restaurant._id || food.restaurant === restaurant._id).length,
  }));
  const availabilityData = [
    { name: 'Available', value: availableFoods },
    { name: 'Unavailable', value: unavailableFoods },
  ];
  const stats = [
    { label: 'Total restaurants', value: restaurants.length, note: `${activeRestaurants} active`, icon: '🏬', tone: 'blue' },
    { label: 'Total food items', value: foods.length, note: 'Across all restaurants', icon: '🍽️', tone: 'purple' },
    { label: 'Available food', value: availableFoods, note: 'Ready to serve', icon: '✓', tone: 'green' },
    { label: 'Unavailable food', value: unavailableFoods, note: 'Currently not available', icon: '!', tone: 'orange' },
  ];
  return (
    <div className="dashboard-overview">
      <div className="dashboard-welcome">
        <div><span className="eyebrow">MANAGEMENT SNAPSHOT</span><h2>Your restaurant operations at a glance</h2><p>Live totals calculated from your restaurant and food records.</p></div>
        <span className="welcome-icon">✦</span>
      </div>
      <div className="dashboard-kpis">
        {stats.map((item) => <article className={`kpi-card ${item.tone}`} key={item.label}>
          <div className="kpi-top"><span>{item.label}</span><i>{item.icon}</i></div>
          <strong>{item.value}</strong><small>{item.note}</small>
        </article>)}
      </div>
      <div className="dashboard-actions">
        <button onClick={() => onNavigate('restaurants')}>＋ Add / manage restaurant</button>
        <button onClick={() => onNavigate('foods')}>＋ Add / manage food item</button>
      </div>
      <div className="dashboard-charts">
        <section className="panel chart-panel">
          <div className="heading"><div><h2>Food availability</h2><p>Available compared with unavailable menu items.</p></div><span>{foods.length} items</span></div>
          {foods.length ? <AvailabilityDonut available={availableFoods} unavailable={unavailableFoods} /> : <div className="chart-empty">Add food items to see availability statistics.</div>}
        </section>
        <section className="panel chart-panel">
          <div className="heading"><div><h2>Food by category</h2><p>Number of menu items in each category.</p></div><span>{categoryData.length} categories</span></div>
          {categoryData.length ? <CategoryBars data={categoryData} /> : <div className="chart-empty">Food category data will appear here.</div>}
        </section>
        <section className="panel chart-panel chart-wide">
          <div className="heading"><div><h2>Restaurant-wise food items</h2><p>Menu size for the first seven restaurants.</p></div><span>{restaurants.length} restaurants</span></div>
          {restaurants.length ? <RestaurantBars data={restaurantData} /> : <div className="chart-empty">Add restaurants to compare their menu sizes.</div>}
        </section>
      </div>
      <section className="panel dashboard-latest">
        <div className="heading"><div><h2>Recently added restaurants</h2><p>Latest restaurant records in your system.</p></div><button className="textbtn" onClick={() => onNavigate('restaurants')}>View all →</button></div>
        {restaurants.length ? restaurants.slice(0, 5).map((item) => <div className="recent-row" key={item._id}><span className="recent-avatar">{(item.name || 'R').slice(0,1).toUpperCase()}</span><div><b>{item.name}</b><small>{item.city || item.address || 'Location not added'}</small></div><em className={item.isActive ? 'status-active' : 'status-inactive'}>{item.isActive ? 'Active' : 'Inactive'}</em></div>) : <div className="chart-empty">No restaurants added yet. Use the quick action above to create your first restaurant.</div>}
      </section>
    </div>
  );
}

export default function Management({ user, onUserUpdate, onLogout }) {
  const [tab, setTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState(null);

  const notify = (text, type = 'success') => {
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
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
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
              className="collapse-btn"
              onClick={() => setSidebarCollapsed((v) => !v)}
              title="Toggle sidebar"
            >
              {sidebarCollapsed ? '›' : '‹'}
            </button>
          </div>

          <div className="sidebar-user-card">
            {user?.avatar ? (
              <img src={imageUrl(user.avatar)} alt={user.name} className="sidebar-user-avatar" />
            ) : (
              <div className="sidebar-user-avatar">{initials}</div>
            )}
            <strong>{user?.name || 'User'}</strong>
            <small>{user?.role === 'admin' ? 'Administrator' : 'Staff Member'}</small>
          </div>

          <div className="nav-group">
            <span className="nav-group-label">MAIN</span>
            <button
              type="button"
              className={`nav-item ${tab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setTab('dashboard')}
            >
              <span>◫</span>
              <span className="nav-label">Overview</span>
            </button>
          </div>

          <div className="nav-group">
            <span className="nav-group-label">MANAGEMENT</span>
            <button
              type="button"
              className={`nav-item ${tab === 'restaurants' ? 'active' : ''}`}
              onClick={() => setTab('restaurants')}
            >
              <span>⌂</span>
              <span className="nav-label">Restaurants</span>
            </button>
            <button
              type="button"
              className={`nav-item ${tab === 'foods' ? 'active' : ''}`}
              onClick={() => setTab('foods')}
            >
              <span>🍽️</span>
              <span className="nav-label">Food Items</span>
            </button>
            <button
              type="button"
              className={`nav-item ${tab === 'orders' || tab === 'order-detail' ? 'active' : ''}`}
              onClick={() => setTab('orders')}
            >
              <span>📦</span>
              <span className="nav-label">Orders</span>
            </button>
            <button
              type="button"
              className={`nav-item ${tab === 'customers' || tab === 'customer-detail' ? 'active' : ''}`}
              onClick={() => setTab('customers')}
            >
              <span>👥</span>
              <span className="nav-label">Customers</span>
            </button>
          </div>
        </div>

        <div className="nav-group">
          <span className="nav-group-label">ACCOUNT</span>
          <button
            type="button"
            className={`nav-item ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <span>👤</span>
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
          <div className="topbar-search">
            <input
              placeholder="Quick search…"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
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
          ) : tab === 'orders' ? (
            <Orders
              restaurants={restaurants}
              foods={foods}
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
          ) : tab === 'dashboard' ? (
            <DashboardOverview restaurants={restaurants} foods={foods} onNavigate={setTab} />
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
                  <input
                    id="foodfile"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setImage(event.target.files[0] || null)}
                  />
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
