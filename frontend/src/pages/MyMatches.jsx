import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useUser } from '../context/UserContext'

const PLACEHOLDER = 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600&q=80'

function MatchScoreBadge({ score }) {
  const pct = Math.round(score * 100)
  const color =
    pct >= 80 ? 'bg-emerald-500' :
    pct >= 60 ? 'bg-indigo-500' :
    pct >= 40 ? 'bg-amber-500' : 'bg-slate-400'
  return (
    <span className={`${color} text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm`}>
      {pct}% match
    </span>
  )
}

function MatchCard({ alert, onSave, onSchedule, savedIds, scheduledIds }) {
  const navigate = useNavigate()
  const { house, similarity_score } = alert
  const saved = savedIds.has(house.id)
  const scheduled = scheduledIds.has(house.id)

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      <div
        className="relative h-52 bg-slate-100 cursor-pointer overflow-hidden"
        onClick={() => navigate(`/houses/${house.id}`)}
      >
        <img
          src={house.image_url || PLACEHOLDER}
          alt={house.title}
          className="w-full h-full object-cover"
          onError={e => { e.target.src = PLACEHOLDER }}
        />
        <div className="absolute top-3 left-3">
          <MatchScoreBadge score={similarity_score ?? 0} />
        </div>
        {saved && (
          <div className="absolute top-3 right-3">
            <span className="text-xs font-semibold bg-white/90 backdrop-blur text-indigo-600 px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
              </svg>
              Saved
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col flex-1 p-4 gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-xl font-bold text-slate-900">
            {house.price != null ? `$${Number(house.price).toLocaleString()}` : 'Price TBD'}
          </span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
            house.status === 'BOOKED'
              ? 'bg-rose-100 text-rose-600'
              : 'bg-emerald-100 text-emerald-700'
          }`}>
            {house.status === 'BOOKED' ? 'Booked' : 'Available'}
          </span>
        </div>

        <h3
          className="text-sm font-semibold text-slate-800 leading-snug cursor-pointer hover:text-indigo-600 transition-colors line-clamp-2"
          onClick={() => navigate(`/houses/${house.id}`)}
        >
          {house.title}
        </h3>

        <div className="flex items-center gap-1 text-sm text-slate-500">
          <svg className="w-3.5 h-3.5 text-indigo-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
          </svg>
          <span className="truncate">{[house.city, house.state].filter(Boolean).join(', ') || 'Location TBD'}</span>
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-600 pt-0.5">
          <span>{house.bedrooms ?? '?'} bd</span>
          <span className="text-slate-200">|</span>
          <span>{house.bathrooms ?? '?'} ba</span>
          {house.sqft && (
            <>
              <span className="text-slate-200">|</span>
              <span>{Number(house.sqft).toLocaleString()} sqft</span>
            </>
          )}
        </div>

        <div className="flex-1" />

        <div className="flex gap-2 pt-2 border-t border-slate-50">
          <button
            onClick={() => onSave(house)}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5 ${
              saved
                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <svg className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            {saved ? 'Saved' : 'Save'}
          </button>

          <button
            onClick={() => navigate(`/houses/${house.id}`)}
            className="flex-1 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition flex items-center justify-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Details
          </button>

          {scheduled ? (
            <button disabled className="flex-1 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white flex items-center justify-center gap-1.5 cursor-default">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Scheduled
            </button>
          ) : house.status === 'BOOKED' ? (
            <button disabled className="flex-1 py-2 text-xs font-semibold rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center gap-1.5 cursor-not-allowed">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              Already Booked
            </button>
          ) : (
            <button
              onClick={() => onSchedule(house)}
              className="flex-1 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition flex items-center justify-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Schedule
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden animate-pulse">
      <div className="h-52 bg-slate-200" />
      <div className="p-4 space-y-3">
        <div className="h-5 bg-slate-200 rounded w-2/3" />
        <div className="h-4 bg-slate-100 rounded w-full" />
        <div className="h-4 bg-slate-100 rounded w-1/2" />
        <div className="flex gap-2 pt-2">
          <div className="flex-1 h-8 bg-slate-100 rounded-xl" />
          <div className="flex-1 h-8 bg-slate-100 rounded-xl" />
          <div className="flex-1 h-8 bg-slate-100 rounded-xl" />
        </div>
      </div>
    </div>
  )
}

const BADGE = {
  NORMAL: 'bg-slate-100 text-slate-600',
  PREMIUM: 'bg-amber-100 text-amber-700',
}

export default function MyMatches() {
  const { user, logout } = useUser()
  const navigate = useNavigate()

  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [savedIds, setSavedIds] = useState(new Set())
  const [scheduledIds, setScheduledIds] = useState(new Set())
  const [toast, setToast] = useState(null)

  const showToast = (msg, color = 'indigo') => {
    setToast({ msg, color })
    setTimeout(() => setToast(null), 2500)
  }

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/api/alerts/me', { params: { user_id: user.id } })
        setAlerts(data)
      } catch {
        showToast('Failed to load matches.', 'red')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user.id])

  async function handleSave(house) {
    if (savedIds.has(house.id)) return
    try {
      await api.post('/api/interactions', {
        user_id: user.id, house_id: house.id, action_type: 'SAVE',
      })
      setSavedIds(prev => new Set([...prev, house.id]))
      showToast('House saved!', 'indigo')
    } catch { showToast('Could not save house.', 'red') }
  }

  function markHouseBooked(houseId) {
    setAlerts(prev => prev.map(a =>
      a.house.id === houseId ? { ...a, house: { ...a.house, status: 'BOOKED' } } : a
    ))
  }

  async function handleSchedule(house) {
    if (scheduledIds.has(house.id) || house.status === 'BOOKED') return
    try {
      await api.post('/api/bookings', { user_id: user.id, house_id: house.id })
      setScheduledIds(prev => new Set([...prev, house.id]))
      markHouseBooked(house.id)
      showToast('Showing scheduled!', 'emerald')
    } catch (err) {
      if (err.response?.status === 409) {
        markHouseBooked(house.id)
        showToast('This property was just booked.', 'amber')
      } else {
        showToast('Could not schedule showing.', 'red')
      }
    }
  }

  function handleLogout() { logout(); navigate('/login') }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navbar */}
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
            <button onClick={() => navigate('/')}
              className="text-sm text-slate-600 font-medium px-3 py-1.5 rounded-lg hover:bg-slate-50 transition">
              Browse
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

      {/* Content */}
      <main className="flex-1 max-w-screen-xl mx-auto w-full px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 bg-indigo-100 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Matched For You</h1>
          </div>
          <p className="text-sm text-slate-500 ml-12">
            Houses that match your preference profile, sorted by best match.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-slate-700 mb-2">No matches yet</h2>
            <p className="text-sm text-slate-400 max-w-sm">
              When new houses are listed that match your preferences, they'll appear here.
              Start browsing and saving houses to build your preference profile.
            </p>
            <button
              onClick={() => navigate('/')}
              className="mt-6 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition"
            >
              Browse Listings
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-400 mb-5">
              {alerts.length} {alerts.length === 1 ? 'match' : 'matches'} found
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {alerts.map(alert => (
                <MatchCard
                  key={alert.id}
                  alert={alert}
                  onSave={handleSave}
                  onSchedule={handleSchedule}
                  savedIds={savedIds}
                  scheduledIds={scheduledIds}
                />
              ))}
            </div>
          </>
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
