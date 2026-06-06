import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useUser } from '../context/UserContext'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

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

const EMPTY_FORM = {
  title: '', description: '', image_url: '',
  city: '', state: '',
  latitude: '', longitude: '',
  price: '', sqft: '',
  bedrooms: '', bathrooms: '',
  school_score: '', walkability_score: '', crime_score: '',
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toApiPayload(form) {
  const num = (v) => v === '' ? null : Number(v)
  return {
    title: form.title,
    description: form.description || null,
    image_url: form.image_url || null,
    city: form.city || null,
    state: form.state || null,
    latitude: num(form.latitude),
    longitude: num(form.longitude),
    price: num(form.price),
    sqft: num(form.sqft),
    bedrooms: form.bedrooms === '' ? null : parseInt(form.bedrooms, 10),
    bathrooms: num(form.bathrooms),
    school_score: num(form.school_score),
    walkability_score: num(form.walkability_score),
    crime_score: num(form.crime_score),
  }
}

function houseToForm(h) {
  const s = (v) => v == null ? '' : String(v)
  return {
    title: s(h.title), description: s(h.description), image_url: s(h.image_url),
    city: s(h.city), state: s(h.state),
    latitude: s(h.latitude), longitude: s(h.longitude),
    price: s(h.price), sqft: s(h.sqft),
    bedrooms: s(h.bedrooms), bathrooms: s(h.bathrooms),
    school_score: s(h.school_score),
    walkability_score: s(h.walkability_score),
    crime_score: s(h.crime_score),
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatusBadge({ status }) {
  return status === 'AVAILABLE'
    ? <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">Available</span>
    : <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">Booked</span>
}

function Field({ label, name, form, onChange, type = 'text', placeholder = '' }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input
        name={name}
        type={type}
        value={form[name]}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
      />
    </div>
  )
}

function ScoreField({ label, name, form, onChange }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">
        {label} <span className="text-slate-400 font-normal">(0–100)</span>
      </label>
      <input
        name={name}
        type="number"
        min="0" max="100" step="0.1"
        value={form[name]}
        onChange={onChange}
        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// House Form Panel (slide-over)
// ---------------------------------------------------------------------------

function HouseFormPanel({ editTarget, onClose, onSaved }) {
  const isEdit = Boolean(editTarget)
  const [form, setForm] = useState(isEdit ? houseToForm(editTarget) : { ...EMPTY_FORM })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.title.trim()) { setError('Title is required.'); return }
    setLoading(true)
    setError('')
    try {
      const payload = toApiPayload(form)
      if (isEdit) {
        await api.put(`/api/admin/houses/${editTarget.id}`, payload)
      } else {
        await api.post('/api/admin/houses', payload)
      }
      onSaved()
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/40" onClick={onClose} />

      {/* Panel */}
      <div className="w-full max-w-lg bg-white shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            {isEdit ? 'Edit House' : 'Add New House'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <Field label="Title *" name="title" form={form} onChange={handleChange} placeholder="3BR Home in Austin" />

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              placeholder="Spacious home with modern finishes..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition resize-none"
            />
          </div>

          <Field label="Image URL" name="image_url" form={form} onChange={handleChange} placeholder="https://..." />

          <div className="grid grid-cols-2 gap-3">
            <Field label="City" name="city" form={form} onChange={handleChange} placeholder="Austin" />
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">State</label>
              <select
                name="state"
                value={form.state}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white"
              >
                <option value="">Select…</option>
                {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Latitude" name="latitude" type="number" form={form} onChange={handleChange} placeholder="30.2672" />
            <Field label="Longitude" name="longitude" type="number" form={form} onChange={handleChange} placeholder="-97.7431" />
          </div>

          <div className="pt-1 pb-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Property Details</p>
            <p className="text-xs text-slate-400 mt-0.5">These fields are used to compute the house similarity vector.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Price ($)" name="price" type="number" form={form} onChange={handleChange} placeholder="450000" />
            <Field label="Sqft" name="sqft" type="number" form={form} onChange={handleChange} placeholder="2000" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Bedrooms" name="bedrooms" type="number" form={form} onChange={handleChange} placeholder="3" />
            <Field label="Bathrooms" name="bathrooms" type="number" form={form} onChange={handleChange} placeholder="2.5" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <ScoreField label="School Score" name="school_score" form={form} onChange={handleChange} />
            <ScoreField label="Walkability" name="walkability_score" form={form} onChange={handleChange} />
            <ScoreField label="Crime Score" name="crime_score" form={form} onChange={handleChange} />
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-xl hover:bg-slate-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Saving…
              </>
            ) : isEdit ? 'Save Changes' : 'Add House'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Admin Page
// ---------------------------------------------------------------------------

export default function Admin() {
  const { user, logout } = useUser()
  const navigate = useNavigate()
  const [houses, setHouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [panel, setPanel] = useState(null) // null | 'add' | House object (edit)
  const [bookingId, setBookingId] = useState(null)

  const fetchHouses = useCallback(async () => {
    try {
      const { data } = await api.get('/api/admin/houses')
      setHouses(data)
    } catch {
      setError('Failed to load houses.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchHouses() }, [fetchHouses])

  async function handleBook(house) {
    setBookingId(house.id)
    try {
      const { data } = await api.patch(`/api/admin/houses/${house.id}/book`)
      setHouses(prev => prev.map(h => h.id === data.id ? data : h))
    } catch {
      setError('Failed to mark as booked.')
    } finally {
      setBookingId(null)
    }
  }

  function handlePanelSaved() {
    setPanel(null)
    fetchHouses()
  }

  function handleLogout() { logout(); navigate('/login') }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-100 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <div>
              <span className="font-bold text-slate-900">SnapHomeZ</span>
              <span className="ml-2 text-xs font-medium bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">Admin</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="text-sm text-slate-500 hover:text-slate-900 font-medium px-3 py-1.5 rounded-lg hover:bg-slate-50 transition">
              ← Home
            </button>
            <button onClick={handleLogout} className="text-sm text-slate-500 hover:text-red-600 font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 transition">
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">House Listings</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {houses.length} {houses.length === 1 ? 'property' : 'properties'} · Vectors auto-recomputed on save
            </p>
          </div>
          <button
            onClick={() => setPanel('add')}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition shadow-sm shadow-indigo-200"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add House
          </button>
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-24 text-slate-400">
              <svg className="animate-spin w-6 h-6 mr-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Loading…
            </div>
          ) : houses.length === 0 ? (
            <div className="text-center py-24">
              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <p className="text-slate-500 font-medium">No listings yet</p>
              <p className="text-slate-400 text-sm mt-1">Click "Add House" to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Property</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Location</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Price</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Bed/Bath</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Scores</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {houses.map(h => (
                    <tr key={h.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {h.image_url ? (
                            <img src={h.image_url} alt="" className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0" />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                              <svg className="w-5 h-5 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                              </svg>
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium text-slate-900 leading-tight">{h.title}</p>
                            {h.sqft && <p className="text-xs text-slate-400 mt-0.5">{Number(h.sqft).toLocaleString()} sqft</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-slate-700">{[h.city, h.state].filter(Boolean).join(', ') || '—'}</p>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className="text-sm font-semibold text-slate-900">
                          {h.price != null ? `$${Number(h.price).toLocaleString()}` : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className="text-sm text-slate-600">
                          {h.bedrooms ?? '?'}bd · {h.bathrooms ?? '?'}ba
                        </span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                          <span title="School">🎓 {h.school_score ?? '—'}</span>
                          <span title="Walk">🚶 {h.walkability_score ?? '—'}</span>
                          <span title="Crime">🔒 {h.crime_score ?? '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <StatusBadge status={h.status} />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setPanel(h)}
                            className="px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 border border-indigo-200 rounded-lg transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleBook(h)}
                            disabled={h.status === 'BOOKED' || bookingId === h.id}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {bookingId === h.id ? '…' : 'Book'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Slide-over panel */}
      {panel && (
        <HouseFormPanel
          editTarget={panel === 'add' ? null : panel}
          onClose={() => setPanel(null)}
          onSaved={handlePanelSaved}
        />
      )}
    </div>
  )
}
