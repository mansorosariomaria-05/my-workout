import WeeklyStreakCard, { BestStreaksBack, STREAK_CARD_HEIGHT } from '../progreso/WeeklyStreakCard'

// ─── Anillo "Esta semana" + racha ────────────────────────────────────────────
const STATS_CARD_HEIGHT = STREAK_CARD_HEIGHT
const DORADO = '#F5C842'

// anillo: anilloSemana() (utils/weekPlan/inicioPlan.js). Con plan: sesiones planificadas hechas / planificadas (sin la
// extra); completo → número dorado con 🏅 (y ⭐ si también hizo la extra). Sin plan: días entrenados sobre el objetivo
// semanal del perfil, con los colores de siempre.
export default function AnilloSemana({ anillo, streakCard }) {
  const { valor, total } = anillo
  const maxDays = Math.max(1, total)
  const radius = 30
  const circ = 2 * Math.PI * radius
  const dash = circ - (Math.min(valor, maxDays) / maxDays) * circ

  const ratio = valor / maxDays
  const ringColor = valor === 0 ? 'rgba(255,255,255,0.1)'
    : anillo.conPlan ? (anillo.completo ? DORADO : '#9B7FD4')
    : ratio < 0.5 ? '#E05252'
    : ratio < 0.75 ? '#D49A3A'
    : ratio < 1 ? '#4A9EDB'
    : ratio === 1 ? '#40916C'
    : DORADO

  const dayMessage = anillo.conPlan
    ? (anillo.completo ? `¡Semana completa! 🏅${anillo.extra ? ' ⭐' : ''}` : null)
    : valor > maxDays ? '¡Esta semana fue ideal! ⭐'
    : valor === maxDays ? '¡Semana óptima! ✅'
    : null

  return (
    <div className="flex gap-3 mx-4">

      {/* Card izquierda — anillo de la semana */}
      <div className="relative flex-1 min-w-0 py-3 px-3 rounded-2xl border border-white/[0.06] flex flex-col items-center justify-center" style={{ backgroundColor: '#1a1625', height: STATS_CARD_HEIGHT }}>
        <span className="absolute top-1.5 left-2.5 text-[9px] text-app-muted">Esta semana</span>
        <div className="relative w-20 h-20 mb-1">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
            <circle
              cx="36" cy="36" r={radius} fill="none"
              stroke={ringColor} strokeWidth="5"
              strokeDasharray={circ}
              strokeDashoffset={valor === 0 ? circ : dash}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.4s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {anillo.conPlan ? (
              <span className="font-bold leading-none" style={{ color: ringColor }} data-anillo={anillo.completo ? 'dorado' : 'normal'}>
                <span className="text-3xl">{valor}</span><span className="text-sm text-app-muted">/{total}</span>
              </span>
            ) : (
              <span className="text-4xl font-bold leading-none" style={{ color: ringColor }}>{valor}</span>
            )}
            <span className="text-[9px] text-app-muted mt-0.5">{anillo.conPlan ? 'sesiones' : 'días'}</span>
          </div>
        </div>
        {dayMessage && (
          <p className="text-[10px] font-medium text-center leading-tight" style={{ color: ringColor }}>{dayMessage}</p>
        )}
      </div>
      {/* Card derecha — "Racha semanal", se da vuelta al tocarla (dorso: mejores rachas) */}
      <div className="flex-1 min-w-0">
        <WeeklyStreakCard
          current={streakCard.current}
          encendido={streakCard.encendido ?? true}
          flipLabel="Ver tus mejores rachas"
          back={<BestStreaksBack ranking={streakCard.ranking} total={streakCard.total} />}
          height={STATS_CARD_HEIGHT}
        />
      </div>

    </div>
  )
}
