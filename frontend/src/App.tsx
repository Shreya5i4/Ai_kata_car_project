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

function App() {
  const [token, setToken] = useState(() => storage?.getItem('drivestock_token') || null)
  const [user, setUser] = useState<User | null>(() => {
    const stored = storage?.getItem('drivestock_user')
    return stored ? JSON.parse(stored) : null
  })
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [query, setQuery] = useState('')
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

  async function loadVehicles(accessToken: string, search = '') {
    setLoading(true)
    setError('')
    try {
      const endpoint = search
        ? `${API_URL}/vehicles/search?make=${encodeURIComponent(search)}&model=${encodeURIComponent(search)}`
        : `${API_URL}/vehicles`
      const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${accessToken}` } })
      if (!response.ok) throw new Error('Unable to load inventory')
      const data = await response.json()
      setVehicles(data.items || [])
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load inventory')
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
      setError(requestError instanceof Error ? requestError.message : 'Login failed')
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
      await loadVehicles(token, query)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Purchase failed')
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
    await loadVehicles(token, query)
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

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5 border-b border-slate-800 pb-6">
          <div>
            <p className="eyebrow">DriveStock / Live inventory</p>
            <h1 className="mt-2 text-4xl font-bold text-white">Smart dealership inventory</h1>
            <p className="mt-2 text-slate-400">Welcome back, {user?.name}</p>
          </div>
          <button type="button" onClick={logout} className="rounded-full border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-cyan-400 hover:text-cyan-300">Sign out</button>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5"><p className="text-sm text-slate-400">Vehicle models</p><p className="mt-3 text-3xl font-semibold text-white">{vehicles.length}</p></div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5"><p className="text-sm text-slate-400">Available stock</p><p className="mt-3 text-3xl font-semibold text-emerald-400">{available}</p></div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5"><p className="text-sm text-slate-400">Low stock</p><p className="mt-3 text-3xl font-semibold text-amber-400">{lowStock}</p></div>
        </div>

        <form className="inventory-search" onSubmit={(event) => { event.preventDefault(); if (token) void loadVehicles(token, query) }}>
          <input aria-label="Search inventory" placeholder="Search by make or model" value={query} onChange={(event) => setQuery(event.target.value)} />
          <button className="primary-button" type="submit">Search stock</button>
        </form>
        {notice && <p className="success-message">{notice}</p>}
        {error && <p className="error-message">{error}</p>}
        {loading && <p className="mt-8 text-slate-400">Loading live inventory...</p>}
        {user?.role === 'ADMIN' && (
          <section className="admin-panel">
            <div><p className="eyebrow">Admin controls</p><h2 className="mt-1 text-2xl font-semibold text-white">Keep the lot healthy</h2></div>
            <form onSubmit={createVehicle} className="admin-form">
              <input aria-label="Vehicle make" placeholder="Make" value={newVehicle.make} onChange={(event) => setNewVehicle({ ...newVehicle, make: event.target.value })} required />
              <input aria-label="Vehicle model" placeholder="Model" value={newVehicle.model} onChange={(event) => setNewVehicle({ ...newVehicle, model: event.target.value })} required />
              <select aria-label="Vehicle category" value={newVehicle.category} onChange={(event) => setNewVehicle({ ...newVehicle, category: event.target.value })}><option>SUV</option><option>Sedan</option><option>Hatchback</option><option>Truck</option><option>EV</option></select>
              <input aria-label="Vehicle price" type="number" min="1" placeholder="Price" value={newVehicle.price} onChange={(event) => setNewVehicle({ ...newVehicle, price: event.target.value })} required />
              <input aria-label="Vehicle quantity" type="number" min="0" placeholder="Quantity" value={newVehicle.quantity} onChange={(event) => setNewVehicle({ ...newVehicle, quantity: event.target.value })} required />
              <button className="primary-button" disabled={loading}>Add vehicle</button>
            </form>
          </section>
        )}
        <section className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {vehicles.map((vehicle) => (
            <article key={vehicle.id} className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5 transition hover:border-cyan-500/60 hover:shadow-lg hover:shadow-cyan-900/20">
              <div className="mb-4 h-36 rounded-xl bg-gradient-to-br from-cyan-500/25 via-slate-800 to-slate-950 bg-cover bg-center" style={{ backgroundImage: vehicle.imageUrl ? `url(${vehicle.imageUrl})` : undefined }} />
              <div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-semibold text-white">{vehicle.make} {vehicle.model}</h2><p className="mt-1 text-sm text-slate-400">{vehicle.year || 'Year n/a'} • {vehicle.category} • {vehicle.transmission || 'Transmission n/a'} • {vehicle.fuelType || 'Fuel n/a'}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${vehicle.status === 'IN_STOCK' ? 'bg-emerald-500/20 text-emerald-300' : vehicle.status === 'LOW_STOCK' ? 'bg-amber-500/20 text-amber-300' : 'bg-red-500/20 text-red-300'}`}>{vehicle.status}</span></div>
              <div className="mt-5 flex items-center justify-between"><p className="text-2xl font-bold text-cyan-300">₹{vehicle.price.toLocaleString('en-IN')}</p>{user?.role === 'ADMIN' ? <div className="flex items-center gap-2"><input aria-label={`Restock ${vehicle.make} ${vehicle.model}`} className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-sm" type="number" min="1" placeholder="+" value={restockAmounts[vehicle.id] || ''} onChange={(event) => setRestockAmounts({ ...restockAmounts, [vehicle.id]: event.target.value })} /><button type="button" onClick={() => void restock(vehicle)} className="rounded-lg bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950">Restock</button><button type="button" onClick={() => void removeVehicle(vehicle)} className="rounded-lg border border-red-500/50 px-3 py-2 text-sm text-red-300">Delete</button></div> : <button type="button" disabled={vehicle.status === 'OUT_OF_STOCK'} onClick={() => void purchase(vehicle)} className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400">{vehicle.status === 'OUT_OF_STOCK' ? 'Out of Stock' : 'Purchase'}</button>}</div>
            </article>
          ))}
        </section>
      </div>
    </main>
  )
}

export default App
