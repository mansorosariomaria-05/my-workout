import { useState, useMemo } from 'react'
import { coincideNombre } from '../../data/exercises'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { getExerciseUnit } from '../../utils/exerciseUnit'
import { formatKg, formatNumber } from '../../utils/format'
import { exerciseRef } from '../../utils/progressStats'

const keyOf = (e) => (e ? exerciseRef(e)?.key ?? null : null)
// Todas las series del ejercicio en un workout (o null si no lo tiene).
const entryOf = (w, key) => {
  const entries = (w.exercises ?? []).filter(e => keyOf(e) === key)
  return entries.length ? { ...entries[0], sets: entries.flatMap(e => e.sets ?? []) } : null
}
const maxOf = (sets, field) => Math.max(0, ...(sets ?? []).map(s => Number(s[field]) || 0))

const CustomTooltip = ({ active, payload, formatValue }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-app-elevated border border-white/10 rounded-xl px-3 py-2 text-xs">
      <p className="text-app-muted">{payload[0]?.payload.label}</p>
      <p className="text-app-text font-medium">{formatValue(payload[0]?.value)}</p>
    </div>
  )
}

// `initialExerciseId`: abre directo la progresión de ese ejercicio (desde la tarjeta Fuerza de Progreso).
export default function ExerciseProgress({ workouts, initialExerciseId = '' }) {
  const [selected, setSelected]       = useState(initialExerciseId)
  const [query, setQuery]             = useState(() => {
    if (!initialExerciseId) return ''
    for (const w of workouts) {
      const e = entryOf(w, initialExerciseId)
      if (e) return e.name || initialExerciseId
    }
    return ''
  })
  const [showResults, setShowResults] = useState(false)

  const exercisesWithHistory = useMemo(() => {
    const seen = new Map()
    workouts.forEach(w => {
      w.exercises?.forEach(e => {
        const key = keyOf(e)
        if (key && !seen.has(key)) seen.set(key, e.name || key)
      })
    })
    return Array.from(seen.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [workouts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return exercisesWithHistory.slice(0, 5)
    return exercisesWithHistory.filter(e => coincideNombre(e, q)).slice(0, 5)
  }, [query, exercisesWithHistory])

  const handleSelect = (ex) => {
    setSelected(ex.id)
    setQuery(ex.name)
    setShowResults(false)
  }

  const handleClear = () => {
    setSelected('')
    setQuery('')
    setShowResults(false)
  }

  // Sesiones del ejercicio, de la más nueva a la más vieja (el orden de la lista).
  const sessions = useMemo(() => {
    if (!selected) return []
    return workouts
      .filter(w => w.type === 'fuerza')
      .map(w => ({ date: w.date, entry: entryOf(w, selected) }))
      .filter(s => s.entry)
  }, [selected, workouts])

  // Con peso se grafica el máximo en kg; si nunca tuvo, el máximo de repeticiones o segundos.
  const weighted = sessions.some(s => maxOf(s.entry.sets, 'weight') > 0)
  const unit = sessions.length ? getExerciseUnit(sessions[0].entry) : 'reps'
  const formatValue = (v) => (weighted ? formatKg(v) : `${formatNumber(v)} ${unit === 'secs' ? 'seg' : 'reps'}`)

  const chartData = sessions
    .map(s => ({ label: s.date, value: maxOf(s.entry.sets, weighted ? 'weight' : 'reps') }))
    .reverse()

  const pr = chartData.length ? Math.max(...chartData.map(d => d.value)) : 0

  // Most recent date the PR was achieved
  let prDate = ''
  for (let i = chartData.length - 1; i >= 0; i--) {
    if (chartData[i].value === pr) { prDate = chartData[i].label; break }
  }

  // Last session's sets summary for the selected exercise
  const lastSets = sessions[0]?.entry.sets ?? []
  const lastWeight = maxOf(lastSets, 'weight')
  const topSet = lastSets.find(s => Number(s.weight) === lastWeight) ?? lastSets[lastSets.length - 1]
  const lastSession = lastSets.length ? { count: lastSets.length, reps: topSet?.reps ?? 0, weight: lastWeight, unit } : null

  return (
    <div>
      <p className="text-app-muted text-xs mb-2">Análisis por ejercicio</p>

      {/* Search input */}
      <div className="relative mb-3">
        <div className="flex items-center gap-2 bg-app-bg border border-white/10 rounded-xl px-3 py-2.5">
          <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth={2} strokeLinecap="round">
            <circle cx={11} cy={11} r={8} />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={query}
            placeholder="Buscar ejercicio..."
            className="flex-1 bg-transparent text-app-text text-sm placeholder-app-muted/50 focus:outline-none"
            onChange={e => {
              setQuery(e.target.value)
              setShowResults(true)
              if (!e.target.value) setSelected('')
            }}
            onFocus={() => setShowResults(true)}
            onBlur={() => setTimeout(() => setShowResults(false), 150)}
          />
          {query && (
            <button onClick={handleClear} className="text-app-muted text-xs leading-none">✕</button>
          )}
        </div>

        {showResults && filtered.length > 0 && (
          <div className="absolute z-20 w-full top-full mt-1 border border-white/10 rounded-xl overflow-hidden max-h-44 overflow-y-auto"
            style={{ backgroundColor: '#1a1625' }}>
            {filtered.map(e => (
              <button
                key={e.id}
                className={`w-full text-left px-4 py-2.5 text-sm border-b border-white/5 last:border-0 ${
                  selected === e.id ? 'text-app-purple-light bg-app-purple/10' : 'text-app-text'
                }`}
                onMouseDown={() => handleSelect(e)}
              >
                {e.name}
              </button>
            ))}
          </div>
        )}

        {showResults && query.trim() && !filtered.length && (
          <div className="absolute z-20 w-full top-full mt-1 border border-white/10 rounded-xl px-4 py-4"
            style={{ backgroundColor: '#1a1625' }}>
            <p className="text-app-muted text-sm text-center break-words">Sin resultados para "{query}"</p>
          </div>
        )}
      </div>

      {/* Detail panel */}
      {selected && (
        <div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 mb-3">
            <div>
              <p className="text-app-muted text-[10px]">Última serie</p>
              <p className="text-app-text font-bold text-sm">
                {lastSession ? `${lastSession.count}×${formatNumber(lastSession.reps)}${lastSession.unit === 'secs' ? ' seg' : ''}${lastSession.weight > 0 ? ` · ${formatKg(lastSession.weight)}` : ''}` : '—'}
              </p>
            </div>
            <div>
              <p className="text-app-muted text-[10px]">PR histórico</p>
              <p className="font-bold text-sm" style={{ color: '#D4AF37' }}>
                🏆 {formatValue(pr)}
                {prDate && (
                  <span className="font-normal text-[10px] ml-1" style={{ color: '#6B7280' }}>
                    ({format(new Date(prDate + 'T12:00:00'), 'd MMM', { locale: es })})
                  </span>
                )}
              </p>
            </div>
          </div>

          {chartData.length >= 2 && (
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#9090A8', fontSize: 9 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => {
                    try { return format(new Date(v + 'T12:00:00'), 'd MMM', { locale: es }) } catch { return v }
                  }}
                />
                <YAxis tick={{ fill: '#9090A8', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={formatNumber} />
                <Tooltip content={<CustomTooltip formatValue={formatValue} />} />
                <ReferenceLine y={pr} stroke="#D4AF37" strokeDasharray="3 3" strokeOpacity={0.6} />
                <Line
                  type="monotone" dataKey="value" stroke="#40916C" strokeWidth={2}
                  dot={{ fill: '#40916C', r: 3 }} activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}

          {chartData.length < 2 && (
            <p className="text-app-muted text-sm text-center py-6">
              Necesitás al menos 2 sesiones para ver la progresión
            </p>
          )}
        </div>
      )}

      {!selected && !exercisesWithHistory.length && (
        <p className="text-app-muted text-sm text-center py-4">Sin historial de fuerza aún</p>
      )}
    </div>
  )
}
