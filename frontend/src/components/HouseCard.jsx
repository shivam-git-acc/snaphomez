import { useNavigate } from 'react-router-dom'

const PLACEHOLDER = 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600&q=80'

export default function HouseCard({ house, onSave, onSchedule, savedIds = new Set(), scheduledIds = new Set() }) {
  const navigate = useNavigate()
  const saved = savedIds.has(house.id)
  const scheduled = scheduledIds.has(house.id)

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      {/* Image */}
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
        {/* Status badge — shouldn't appear since we hide BOOKED, but defensive */}
        <div className="absolute top-3 left-3">
          <span className="text-xs font-semibold bg-emerald-500 text-white px-2.5 py-1 rounded-full shadow-sm">
            Available
          </span>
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

      {/* Body */}
      <div className="flex flex-col flex-1 p-4 gap-2">
        {/* Price */}
        <div className="flex items-baseline justify-between">
          <span className="text-xl font-bold text-slate-900">
            {house.price != null ? `$${Number(house.price).toLocaleString()}` : 'Price TBD'}
          </span>
        </div>

        {/* Title */}
        <h3
          className="text-sm font-semibold text-slate-800 leading-snug cursor-pointer hover:text-indigo-600 transition-colors line-clamp-2"
          onClick={() => navigate(`/houses/${house.id}`)}
        >
          {house.title}
        </h3>

        {/* Location */}
        <div className="flex items-center gap-1 text-sm text-slate-500">
          <svg className="w-3.5 h-3.5 text-indigo-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
          </svg>
          <span className="truncate">{[house.city, house.state].filter(Boolean).join(', ') || 'Location TBD'}</span>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-3 text-sm text-slate-600 pt-0.5">
          <span className="flex items-center gap-1">
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            {house.bedrooms ?? '?'} bd
          </span>
          <span className="text-slate-200">|</span>
          <span className="flex items-center gap-1">
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {house.bathrooms ?? '?'} ba
          </span>
          {house.sqft && (
            <>
              <span className="text-slate-200">|</span>
              <span className="flex items-center gap-1">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
                {Number(house.sqft).toLocaleString()} sqft
              </span>
            </>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Actions */}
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

          <button
            onClick={() => onSchedule(house)}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5 ${
              scheduled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {scheduled ? 'Scheduled' : 'Schedule'}
          </button>
        </div>
      </div>
    </div>
  )
}
