import React, { useEffect, useMemo, useState } from 'react';
import api, { imageUrl } from './api';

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

export default function App() {
  const [tab, setTab] = useState('foods');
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

  return (
    <div className="layout">
      <aside>
        <div className="logo">
          <i>R</i>
          <div>
            <b>Restaurants</b>
            <small>MANAGEMENT SUITE</small>
          </div>
        </div>
        <label>WORKSPACE</label>
        <button className={tab === 'foods' ? 'sel' : ''} onClick={() => setTab('foods')}>
          ▦ &nbsp; Food Items
        </button>
        <button className={tab === 'restaurants' ? 'sel' : ''} onClick={() => setTab('restaurants')}>
          ⌂ &nbsp; Restaurants
        </button>
        <div className="aside-note">
          <b>Restaurant operations</b>
          <p>Manage outlets, menus and food availability from one place.</p>
        </div>
        <small className="aside-bottom">RESTAURANT ADMIN</small>
      </aside>
      <main>
        <header>
          <div>
            <small>OVERVIEW / {tab.toUpperCase()}</small>
            <h1>{tab === 'foods' ? 'Food item management' : 'Restaurant management'}</h1>
          </div>
          <span className="user">● &nbsp; Administrator</span>
        </header>
        {msg && (
          <div className="message">
            {msg}
            <button onClick={() => setMsg('')}>×</button>
          </div>
        )}
        <div className="stats">
          <div>
            <small>Restaurants</small>
            <strong>{restaurants.length}</strong>
          </div>
          <div>
            <small>Food items in results</small>
            <strong>{foods.length}</strong>
          </div>
          <div>
            <small>Available items</small>
            <strong>{foods.filter((food) => food.isAvailable).length}</strong>
          </div>
        </div>

        {tab === 'restaurants' ? (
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
      </main>
    </div>
  );
}
