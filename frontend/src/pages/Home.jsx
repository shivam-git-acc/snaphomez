import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useUser } from '../context/UserContext'
import HouseCard from '../components/HouseCard'

const BADGE = {
  NORMAL: 'bg-slate-100 text-slate-600',
  PREMIUM: 'bg-amber-100 text-amber-700',
}

const EMPTY_FILTERS = {
  city: '', state: '', min_price: '', max_price: '', min_bedrooms: '', min_sqft: '',
}

const US_STATES = [
  'Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut',
  'Delaware','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa',
  'Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan',
  'Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada',
  'New Hampshire','New Jersey','New Mexico','New York','North Carolina',
  'North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island',
  'South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont',
  'Virginia','Washington','West Virginia','Wisconsin','Wyoming',
]

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden animate-pulse">
      <div className="h-52 bg-slate-200" />
      <div className="p-4 space-y-3">
        <div className="h-5 bg-slate-200 rounded w-2/3" />
        <div className="h-4 bg-slate-100 rounded w-full" />
        <div className="h-4 bg-slate-100 rounded w-1/2" />
        <div className="h-4 bg-slate-100 rounded w-3/4" />
        <div className="flex gap-2 pt-2">
          <div className="flex-1 h-8 bg-slate-100 rounded-xl" />
          <div className="flex-1 h-8 bg-slate-100 rounded-xl" />
          <div className="flex-1 h-8 bg-slate-100 rounded-xl" />
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const { user, logout } = useUser()
  const navigate = useNavigate()

  const [houses, setHouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [applied, setApplied] = useState(EMPTY_FILTERS)
  const [savedIds, setSavedIds] = useState(new Set())
  const [scheduledIds, setScheduledIds] = useState(new Set())
  const [toast, setToast] = useState(null)

  const showToast = (msg, color = 'indigo') => {
    setToast({ msg, color })
    setTimeout(() => setToast(null), 2500)
  }

  const fetchHouses = useCallback(async (f = EMPTY_FILTERS) => {
    setLoading(true)
    try {
      const params = {}
      if (f.city) params.city = f.city
      if (f.state) params.state = f.state
      if (f.min_price) params.min_price = Number(f.min_price)
      if (f.max_price) params.max_price = Number(f.max_price)
      if (f.min_bedrooms) params.min_bedrooms = Number(f.min_bedrooms)
      if (f.min_sqft) params.min_sqft = Number(f.min_sqft)
      const { data } = await api.get('/api/houses', { params })
      setHouses(data)
    } catch {
      showToast('Failed to load listings.', 'red')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchHouses() }, [fetchHouses])

  function handleFilterChange(e) {
    setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleApply() {
    setApplied(filters)
    fetchHouses(filters)
  }

  function handleClear() {
    setFilters(EMPTY_FILTERS)
    setApplied(EMPTY_FILTERS)
    fetchHouses(EMPTY_FILTERS)
  }

  async function handleSave(house) {
    if (savedIds.has(house.id)) return
    try {
      await api.post('/api/interactions', {
        user_id: user.id,
        house_id: house.id,
        action_type: 'SAVE',
      })
      setSavedIds(prev => new Set([...prev, house.id]))
      showToast('House saved!', 'indigo')
    } catch {
      showToast('Could not save house.', 'red')
    }
  }

  async function handleSchedule(house) {
    if (scheduledIds.has(house.id)) return
    try {
      await api.post('/api/bookings', { user_id: user.id, house_id: house.id })
      setScheduledIds(prev => new Set([...prev, house.id]))
      // Booked houses disappear from the listing — remove immediately
      setHouses(prev => prev.filter(h => h.id !== house.id))
      showToast('Showing scheduled! House removed from listings.', 'emerald')
    } catch (err) {
      if (err.response?.status === 409) {
        // Someone else just booked it — remove it from the list too
        setHouses(prev => prev.filter(h => h.id !== house.id))
        showToast('This property was just booked by someone else.', 'amber')
      } else {
        showToast('Could not schedule showing.', 'red')
      }
    }
  }

  function handleLogout() { logout(); navigate('/login') }

  const hasActiveFilters = Object.values(applied).some(Boolean)

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* ─── Navbar ─── */}
      <nav className="bg-white border-b border-slate-100 px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-screen-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <span className="font-bold text-slate-900 text-lg tracking-tight">SnapHomeZ</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 hidden md:block">{user?.username}</span>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${BADGE[user?.account_type] ?? BADGE.NORMAL}`}>
              {user?.account_type === 'PREMIUM' ? '⭐ Premium' : '🏠 Normal'}
            </span>
            <button onClick={() => navigate('/matches')}
              className="text-sm text-indigo-600 font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              My Matches
            </button>
            <button onClick={() => navigate('/admin')}
              className="text-sm text-indigo-600 font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition">
              Admin
            </button>
            <button onClick={handleLogout}
              className="text-sm text-slate-500 font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 hover:text-red-600 transition">
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* ─── Body ─── */}
      <div className="flex flex-1 max-w-screen-xl mx-auto w-full">

        {/* ─── Sidebar ─── */}
        <aside className="hidden lg:flex flex-col w-72 shrink-0 border-r border-slate-100 bg-white px-5 py-6 gap-5 sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto">
          <div>
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Filters</h2>

            {/* City */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">City</label>
              <input
                name="city"
                value={filters.city}
                onChange={handleFilterChange}
                placeholder="e.g. Austin"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>

            {/* State */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">State</label>
              <select
                name="state"
                value={filters.state}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white"
              >
                <option value="">Any state</option>
                {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Price range */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Price Range</label>
              <div className="flex gap-2">
                <input
                  name="min_price"
                  type="number"
                  value={filters.min_price}
                  onChange={handleFilterChange}
                  placeholder="Min $"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                />
                <input
                  name="max_price"
                  type="number"
                  value={filters.max_price}
                  onChange={handleFilterChange}
                  placeholder="Max $"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                />
              </div>
            </div>

            {/* Bedrooms */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Min Bedrooms</label>
              <select
                name="min_bedrooms"
                value={filters.min_bedrooms}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white"
              >
                <option value="">Any</option>
                {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}+</option>)}
              </select>
            </div>

            {/* Min sqft */}
            <div className="mb-6">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Min Sqft</label>
              <input
                name="min_sqft"
                type="number"
                value={filters.min_sqft}
                onChange={handleFilterChange}
                placeholder="e.g. 1500"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>

            <button
              onClick={handleApply}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition mb-2"
            >
              Apply Filters
            </button>
            {hasActiveFilters && (
              <button
                onClick={handleClear}
                className="w-full py-2.5 border border-slate-200 text-slate-500 hover:bg-slate-50 text-sm font-medium rounded-xl transition"
              >
                Clear All
              </button>
            )}
          </div>

          {/* User info */}
          <div className="mt-auto pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-400">Signed in as</p>
            <p className="text-sm font-medium text-slate-700 mt-0.5">{user?.username}</p>
            {user?.preferred_city && (
              <p className="text-xs text-slate-400 mt-1">📍 {user.preferred_city}, {user.preferred_state}</p>
            )}
          </div>
        </aside>

        {/* ─── Main content ─── */}
        <main className="flex-1 px-6 py-6 min-w-0">
          {/* Header row */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {hasActiveFilters ? 'Filtered Results' : 'Available Homes'}
              </h1>
              {!loading && (
                <p className="text-sm text-slate-500 mt-0.5">
                  {houses.length} {houses.length === 1 ? 'listing' : 'listings'} found
                </p>
              )}
            </div>
            {hasActiveFilters && (
              <button
                onClick={handleClear}
                className="text-sm text-indigo-600 hover:underline font-medium"
              >
                Clear filters
              </button>
            )}
          </div>

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : houses.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <p className="text-slate-600 font-semibold text-lg">No listings found</p>
              <p className="text-slate-400 text-sm mt-1 max-w-xs">
                {hasActiveFilters ? 'Try adjusting your filters.' : 'No available homes yet. Check back soon.'}
              </p>
              {hasActiveFilters && (
                <button onClick={handleClear} className="mt-4 text-sm text-indigo-600 font-medium hover:underline">
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {houses.map(h => (
                <HouseCard
                  key={h.id}
                  house={h}
                  onSave={handleSave}
                  onSchedule={handleSchedule}
                  savedIds={savedIds}
                  scheduledIds={scheduledIds}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ─── Toast ─── */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-lg text-white text-sm font-medium transition-all ${
          toast.color === 'red' ? 'bg-red-500' :
          toast.color === 'emerald' ? 'bg-emerald-600' : 'bg-indigo-600'
        }`}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
