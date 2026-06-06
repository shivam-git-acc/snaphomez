import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useUser } from '../context/UserContext'

const PLACEHOLDER = 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=1200&q=80'

function ScoreBar({ label, value, color = 'indigo' }) {
  if (value == null) return null
  const pct = Math.round(Math.min(100, Math.max(0, value)))
  const colorMap = {
    indigo: 'bg-indigo-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
  }
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-600 mb-1">
        <span className="font-medium">{label}</span>
        <span>{pct}/100</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${colorMap[color]}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function HouseDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, logout } = useUser()

  const [house, setHouse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
  const [scheduled, setScheduled] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (msg, color = 'indigo') => {
    setToast({ msg, color })
    setTimeout(() => setToast(null), 2500)
  }

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get(`/api/houses/${id}`)
        setHouse(data)
        // Log CLICK interaction
        api.post('/api/interactions', {
          user_id: user.id,
          house_id: data.id,
          action_type: 'CLICK',
        }).catch(() => {})
      } catch {
        navigate('/', { replace: true })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, user.id, navigate])

  async function handleSave() {
    if (saved) return
    try {
      await api.post('/api/interactions', {
        user_id: user.id, house_id: house.id, action_type: 'SAVE',
      })
      setSaved(true)
      showToast('House saved!', 'indigo')
    } catch { showToast('Could not save.', 'red') }
  }

  async function handleSchedule() {
    if (scheduled || house?.status === 'BOOKED') return
    try {
      await api.post('/api/bookings', { user_id: user.id, house_id: house.id })
      setScheduled(true)
      setHouse(prev => ({ ...prev, status: 'BOOKED' }))
      showToast('Showing scheduled! We\'ll be in touch.', 'emerald')
    } catch (err) {
      if (err.response?.status === 409) {
        setHouse(prev => ({ ...prev, status: 'BOOKED' }))
        showToast('This property was just booked.', 'amber')
      } else {
        showToast('Could not schedule.', 'red')
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <svg className="animate-spin w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      </div>
    )
  }

  if (!house) return null

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-100 px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-screen-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-indigo-600 font-medium px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Listings
            </button>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <span className="font-bold text-slate-900">SnapHomeZ</span>
          </div>
        </div>
      </nav>

      <main className="max-w-screen-xl mx-auto px-6 py-8">
        {/* Hero section */}
        <div className="lg:grid lg:grid-cols-5 lg:gap-8 space-y-6 lg:space-y-0">

          {/* Image — 3/5 width */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl overflow-hidden h-72 lg:h-[480px] bg-slate-200">
              <img
                src={house.image_url || PLACEHOLDER}
                alt={house.title}
                className="w-full h-full object-cover"
                onError={e => { e.target.src = PLACEHOLDER }}
              />
            </div>
          </div>

          {/* Details — 2/5 width */}
          <div className="lg:col-span-2 flex flex-col gap-5">

            {/* Price + status */}
            <div className="flex items-start justify-between">
              <div>
                <p className="text-3xl font-bold text-slate-900">
                  {house.price != null ? `$${Number(house.price).toLocaleString()}` : 'Price TBD'}
                </p>
                {house.status === 'BOOKED' ? (
                  <span className="inline-block mt-2 text-xs font-semibold bg-rose-100 text-rose-600 px-2.5 py-1 rounded-full">
                    Already Booked
                  </span>
                ) : (
                  <span className="inline-block mt-2 text-xs font-semibold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">
                    Available
                  </span>
                )}
              </div>
            </div>

            {/* Title */}
            <h1 className="text-xl font-bold text-slate-900 leading-snug">{house.title}</h1>

            {/* Location */}
            <div className="flex items-center gap-1.5 text-slate-600 text-sm">
              <svg className="w-4 h-4 text-indigo-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
              {[house.city, house.state].filter(Boolean).join(', ') || 'Location TBD'}
            </div>

            <hr className="border-slate-100" />

            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Bedrooms', value: house.bedrooms, icon: '🛏' },
                { label: 'Bathrooms', value: house.bathrooms, icon: '🛁' },
                { label: 'Sqft', value: house.sqft != null ? Number(house.sqft).toLocaleString() : null, icon: '📐' },
              ].map(({ label, value, icon }) => (
                <div key={label} className="bg-slate-50 rounded-xl p-3 text-center">
                  <p className="text-xl mb-0.5">{icon}</p>
                  <p className="text-sm font-bold text-slate-900">{value ?? '—'}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            {/* Lat/Lon */}
            {(house.latitude != null || house.longitude != null) && (
              <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-50 rounded-xl px-3 py-2.5">
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
                {house.latitude?.toFixed(4)}, {house.longitude?.toFixed(4)}
              </div>
            )}

            <hr className="border-slate-100" />

            {/* Scores */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Neighborhood Scores</p>
              <ScoreBar label="School District" value={house.school_score} color="indigo" />
              <ScoreBar label="Walkability" value={house.walkability_score} color="emerald" />
              <ScoreBar label="Crime (lower = safer)" value={house.crime_score ? 100 - house.crime_score : null} color="amber" />
            </div>

            <hr className="border-slate-100" />

            {/* Action buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                className={`flex-1 py-3 text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2 ${
                  saved
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <svg className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                {saved ? 'Saved' : 'Save Home'}
              </button>

              {scheduled ? (
                <button
                  disabled
                  className="flex-1 py-3 text-sm font-semibold rounded-xl bg-emerald-600 text-white flex items-center justify-center gap-2 cursor-default"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Showing Scheduled
                </button>
              ) : house.status === 'BOOKED' ? (
                <button
                  disabled
                  className="flex-1 py-3 text-sm font-semibold rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                  Already Booked
                </button>
              ) : (
                <button
                  onClick={handleSchedule}
                  className="flex-1 py-3 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Schedule Showing
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        {house.description && (
          <div className="mt-8 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-3">About this home</h2>
            <p className="text-slate-600 text-sm leading-relaxed">{house.description}</p>
          </div>
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-lg text-white text-sm font-medium ${
          toast.color === 'red' ? 'bg-red-500' :
          toast.color === 'emerald' ? 'bg-emerald-600' : 'bg-indigo-600'
        }`}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
