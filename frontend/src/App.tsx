import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

type Vehicle = {
  id: string
  make: string
  model: string
  category: string
  price: number
  quantity: number
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'
  year?: number
  fuelType?: string
  transmission?: string
  imageUrl?: string
}

type User = { name: string; email: string; role: string }

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const storage = typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function' ? localStorage : null

function formatRequestError(error: unknown, fallback: string) {
  if (error instanceof TypeError && error.message.toLowerCase().includes('fetch')) {
    return `Cannot reach the DriveStock API at ${API_URL}. Start the backend with "npm run start:dev" from the backend folder.`
  }
  return error instanceof Error ? error.message : fallback
}

function App() {
  const [token, setToken] = useState(() => storage?.getItem('drivestock_token') || null)
  const [user, setUser] = useState<User | null>(() => {
    const stored = storage?.getItem('drivestock_user')
    return stored ? JSON.parse(stored) : null
  })
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [availability, setAvailability] = useState('')
  const [email, setEmail] = useState('aarav@example.com')
  const [password, setPassword] = useState('CustomerPass123!')
  const [name, setName] = useState('')
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [newVehicle, setNewVehicle] = useState({ make: '', model: '', category: 'SUV', price: '', quantity: '' })
  const [restockAmounts, setRestockAmounts] = useState<Record<string, string>>({})

  useEffect(() => {
    if (token) void loadVehicles(token)
  }, [token])

  async function loadVehicles(accessToken: string, search = query, selectedCategory = category, selectedAvailability = availability) {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (search) params.set('make', search)
      if (selectedCategory) params.set('category', selectedCategory)
      if (selectedAvailability) params.set('availability', selectedAvailability)
      const endpoint = params.size ? `${API_URL}/vehicles/search?${params}` : `${API_URL}/vehicles`
      const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${accessToken}` } })
      if (!response.ok) throw new Error('Unable to load inventory')
      const data = await response.json()
      setVehicles(data.items || [])
    } catch (requestError) {
      setError(formatRequestError(requestError, 'Unable to load inventory'))
    } finally {
      setLoading(false)
    }
  }

  async function login(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/auth/${authMode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authMode === 'register' ? { name, email, password } : { email, password }),
      })
      let data = await response.json()
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message[0] : data.message || `${authMode === 'login' ? 'Login' : 'Registration'} failed`)
      if (authMode === 'register') {
        const loginResponse = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })
        data = await loginResponse.json()
        if (!loginResponse.ok) throw new Error('Account created, but sign in failed')
      }
      storage?.setItem('drivestock_token', data.accessToken)
      storage?.setItem('drivestock_user', JSON.stringify(data.user))
      setToken(data.accessToken)
      setUser(data.user)
    } catch (requestError) {
      setError(formatRequestError(requestError, 'Login failed'))
    } finally {
      setLoading(false)
    }
  }

  async function purchase(vehicle: Vehicle) {
    if (!token) return
    setError('')
    setNotice('')
    try {
      const response = await fetch(`${API_URL}/vehicles/${vehicle.id}/purchase`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: 1 }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Purchase failed')
      setNotice(`${vehicle.make} ${vehicle.model} reserved successfully.`)
      await loadVehicles(token)
    } catch (requestError) {
      setError(formatRequestError(requestError, 'Purchase failed'))
    }
  }

  async function adminRequest(path: string, method: string, body?: object) {
    if (!token) return
    setError('')
    setNotice('')
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.message || 'Admin action failed')
    await loadVehicles(token)
    return data
  }

  async function createVehicle(event: FormEvent) {
    event.preventDefault()
    try {
      await adminRequest('/vehicles', 'POST', { ...newVehicle, price: Number(newVehicle.price), quantity: Number(newVehicle.quantity) })
      setNewVehicle({ make: '', model: '', category: 'SUV', price: '', quantity: '' })
      setNotice('Vehicle added to inventory.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to add vehicle')
    }
  }

  async function restock(vehicle: Vehicle) {
    const amount = Number(restockAmounts[vehicle.id])
    if (!Number.isFinite(amount) || amount <= 0) return setError('Enter a valid restock quantity')
    try {
      await adminRequest(`/vehicles/${vehicle.id}/restock`, 'POST', { quantity: amount })
      setRestockAmounts((current) => ({ ...current, [vehicle.id]: '' }))
      setNotice(`${vehicle.make} ${vehicle.model} restocked.`)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to restock vehicle')
    }
  }

  async function removeVehicle(vehicle: Vehicle) {
    try {
      await adminRequest(`/vehicles/${vehicle.id}`, 'DELETE')
      setNotice(`${vehicle.make} ${vehicle.model} removed from inventory.`)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to remove vehicle')
    }
  }

  function logout() {
    storage?.removeItem('drivestock_token')
    storage?.removeItem('drivestock_user')
    setToken(null)
    setUser(null)
    setVehicles([])
  }

  if (!token) {
    return (
      <main className="login-page">
        <div className="login-panel">
          <p className="eyebrow">DriveStock / Dealer access</p>
          <h1>{authMode === 'login' ? 'Find the right car. Keep the lot moving.' : 'Join the dealership network.'}</h1>
          <p className="lede">A live inventory desk for browsing stock and reserving vehicles in a few clicks.</p>
          <form onSubmit={login} className="login-form">
            {authMode === 'register' && <label>Full name<input type="text" value={name} onChange={(event) => setName(event.target.value)} minLength={2} required /></label>}
            <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            <button className="primary-button" disabled={loading}>{loading ? 'Please wait...' : authMode === 'login' ? 'Sign in to inventory' : 'Create customer account'}</button>
          </form>
          <button type="button" className="auth-switch" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setError('') }}>{authMode === 'login' ? 'New customer? Create an account' : 'Already registered? Sign in'}</button>
          {error && <p className="error-message">{error}</p>}
        </div>
      </main>
    )
  }

  const available = vehicles.reduce((sum, vehicle) => sum + vehicle.quantity, 0)
  const lowStock = vehicles.filter((vehicle) => vehicle.status === 'LOW_STOCK').length
  const activeFilter = category || availability

  return (
    <main className="dashboard-page">
      <div className="dashboard-shell">
        <header className="topbar"><div className="brandmark"><span className="brandmark-icon">DS</span><div><strong>DriveStock</strong><span>Inventory desk</span></div></div><div className="user-menu"><span className="user-avatar">{user?.name.slice(0, 1).toUpperCase()}</span><span className="user-name">{user?.name}</span><button type="button" onClick={logout} className="signout-button">Sign out</button></div></header>
        <section className="hero-banner"><div><p className="eyebrow">{user?.role === 'ADMIN' ? 'Operations overview' : 'Browse the lot'}</p><h1>Find your next <em>great drive.</em></h1><p>Explore hand-picked vehicles with live availability and transparent pricing.</p></div><div className="hero-stat"><span>Live inventory</span><strong>{vehicles.length} models</strong><small>Updated just now</small></div></section>
        <div className="metric-row"><div className="metric-card"><span className="metric-icon cyan">↗</span><div><small>Vehicle models</small><strong>{vehicles.length}</strong></div></div><div className="metric-card"><span className="metric-icon green">✓</span><div><small>Available units</small><strong>{available}</strong></div></div><div className="metric-card"><span className="metric-icon amber">!</span><div><small>Need attention</small><strong>{lowStock} low stock</strong></div></div></div>
        <div className="catalog-toolbar"><div><p className="eyebrow">The collection</p><h2>Available vehicles</h2></div><form className="inventory-search" onSubmit={(event) => { event.preventDefault(); if (token) void loadVehicles(token) }}><input aria-label="Search inventory" placeholder="Search make or model" value={query} onChange={(event) => setQuery(event.target.value)} /><button className="primary-button" type="submit">Search</button></form></div>
        <div className="filter-bar"><span className="filter-label">Filter by</span>{['', 'SUV', 'Sedan', 'Hatchback', 'Truck', 'EV'].map((item) => <button type="button" key={item || 'all'} className={`filter-chip ${category === item ? 'active' : ''}`} onClick={() => { setCategory(item); if (token) void loadVehicles(token, query, item, availability) }}>{item || 'All vehicles'}</button>)}<button type="button" className={`filter-chip ${availability === 'LOW_STOCK' ? 'active' : ''}`} onClick={() => { const next = availability === 'LOW_STOCK' ? '' : 'LOW_STOCK'; setAvailability(next); if (token) void loadVehicles(token, query, category, next) }}>Low stock</button>{activeFilter && <button type="button" className="clear-filter" onClick={() => { setCategory(''); setAvailability(''); if (token) void loadVehicles(token, query, '', '') }}>Clear</button>}</div>
        {notice && <p className="success-message">{notice}</p>}{error && <p className="error-message">{error}</p>}{loading && <p className="loading-message">Loading live inventory...</p>}
        {user?.role === 'ADMIN' && <section className="admin-panel"><div><p className="eyebrow">Admin controls</p><h2>Keep the lot healthy</h2></div><form onSubmit={createVehicle} className="admin-form"><input aria-label="Vehicle make" placeholder="Make" value={newVehicle.make} onChange={(event) => setNewVehicle({ ...newVehicle, make: event.target.value })} required /><input aria-label="Vehicle model" placeholder="Model" value={newVehicle.model} onChange={(event) => setNewVehicle({ ...newVehicle, model: event.target.value })} required /><select aria-label="Vehicle category" value={newVehicle.category} onChange={(event) => setNewVehicle({ ...newVehicle, category: event.target.value })}><option>SUV</option><option>Sedan</option><option>Hatchback</option><option>Truck</option><option>EV</option></select><input aria-label="Vehicle price" type="number" min="1" placeholder="Price" value={newVehicle.price} onChange={(event) => setNewVehicle({ ...newVehicle, price: event.target.value })} required /><input aria-label="Vehicle quantity" type="number" min="0" placeholder="Quantity" value={newVehicle.quantity} onChange={(event) => setNewVehicle({ ...newVehicle, quantity: event.target.value })} required /><button className="primary-button" disabled={loading}>Add vehicle</button></form></section>}
        {!loading && vehicles.length === 0 && <div className="empty-state"><strong>No vehicles found</strong><span>Try a different search or clear the active filters.</span></div>}
        <section className="vehicle-grid">{vehicles.map((vehicle) => <article key={vehicle.id} className="vehicle-card"><div className="vehicle-image-wrap"><img className="vehicle-image" src={vehicle.imageUrl || ''} alt={`${vehicle.make} ${vehicle.model}`} onError={(event) => { event.currentTarget.style.display = 'none' }} /><div className="vehicle-image-fallback">{vehicle.make.slice(0, 1)}{vehicle.model.slice(0, 1)}</div><span className={`status-pill ${vehicle.status.toLowerCase()}`}><span className="status-dot" />{vehicle.status.replace('_', ' ')}</span></div><div className="vehicle-content"><div className="vehicle-heading"><div><p className="vehicle-make">{vehicle.make}</p><h3>{vehicle.model}</h3></div><span className="vehicle-year">{vehicle.year || 'N/A'}</span></div><p className="vehicle-specs">{vehicle.category} <span /> {vehicle.transmission || 'Automatic'} <span /> {vehicle.fuelType || 'Petrol'}</p><div className="vehicle-footer"><div><small>Starting from</small><strong>₹{vehicle.price.toLocaleString('en-IN')}</strong></div>{user?.role === 'ADMIN' ? <div className="admin-actions"><input aria-label={`Restock ${vehicle.make} ${vehicle.model}`} type="number" min="1" placeholder="+" value={restockAmounts[vehicle.id] || ''} onChange={(event) => setRestockAmounts({ ...restockAmounts, [vehicle.id]: event.target.value })} /><button type="button" onClick={() => void restock(vehicle)} className="small-action green-action">Restock</button><button type="button" onClick={() => void removeVehicle(vehicle)} className="small-action delete-action">Delete</button></div> : <button type="button" disabled={vehicle.status === 'OUT_OF_STOCK'} onClick={() => void purchase(vehicle)} className="purchase-button">{vehicle.status === 'OUT_OF_STOCK' ? 'Unavailable' : 'Reserve vehicle →'}</button>}</div></div></article>)}</section>
      </div>
    </main>
  )
}

export default App
