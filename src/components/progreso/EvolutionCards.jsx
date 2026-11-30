import { useState } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { ProgressCard, SectionTitle, Delta, Sparkline } from './ProgressUI'
import StrengthBlock from './StrengthBlock'
import BodyBlock, { EFFORT_LEVELS } from './BodyBlock'
import { computeDelta } from '../../utils/delta'
import { formatKg, formatKm, formatNumber, formatScore } from '../../utils/format'
import { formatPace } from '../../utils/cardio'
import { TYPE_COLORS } from '../../utils/workoutTypes'

function EvolutionCard({ title, empty, emptyText, action, onAction, expanded, children }) {
  const Icon = expanded === undefined ? ChevronRight : ChevronDown
  return (
    <ProgressCard>
      <h3 className="text-base font-semibold text-app-text">{title}</h3>
      {empty ? <p className="mt-2 text-sm leading-relaxed text-app-muted">{emptyText}</p> : children}
      <button type="button" onClick={onAction} aria-expanded={expanded}
        className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-app-elevated py-2.5 text-sm font-medium text-app-purple-light">
        {action}
        <Icon size={16} className={expanded ? 'rotate-180' : ''} />
      </button>
    </ProgressCard>
  )
}

// Número protagonista con su comparación al costado.
function Main({ value, unit, delta, format }) {
  return (
    <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className="text-3xl font-bold leading-none text-app-text">{value}</span>
      {unit && <span className="text-xs text-app-muted">{unit}</span>}
      <Delta delta={delta} format={format} />
    </div>
  )
}

function Line({ label, value, delta, format, note }) {
  return (
    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-sm text-app-text">
      <span className="text-app-muted">{label}</span>
      <span className="font-semibold">{value}</span>
      <Delta delta={delta} format={format} />
      {note && <span className="text-xs text-app-muted">{note}</span>}
    </p>
  )
}

// "Evolución del rendimiento": Fuerza, Cardio y Bienestar del período, apiladas. Cada una abre su detalle.
// overview: computePeriodOverview() · series: computeSeries() · body: computeBodySummary() · ranking: computeStrengthRanking().rows
export default function EvolutionCards({ overview, series, body, ranking, workouts, today, period, suggestDeload, onOpenRunning }) {
  const [open, setOpen] = useState({ strength: false, body: false })
  const toggle = (key) => setOpen(o => ({ ...o, [key]: !o[key] }))
  const { strength, cardio, comparable } = overview
  const compare = (m, options) => (comparable ? computeDelta(m.current, m.previous, options) : null)
  const level = body.level ? EFFORT_LEVELS[body.level] : null

  return (
    <div>
      <SectionTitle>Evolución del rendimiento</SectionTitle>
      <div className="space-y-3">

        <EvolutionCard title="💪 Fuerza" empty={!strength.sessions}
          emptyText="Sin sesiones de fuerza en este período. Cuando cargues una, vas a ver acá tu volumen y tus récords."
          action={open.strength ? 'Ocultar fuerza' : 'Ver fuerza'} onAction={() => toggle('strength')} expanded={open.strength}>
          <p className="mt-2 text-[11px] uppercase tracking-wide text-app-muted">Volumen total</p>
          <Main value={formatKg(strength.volume.current)} delta={compare(strength.volume)} format={formatKg} />
          <Line label="Récords de peso" value={formatNumber(strength.records.current)} delta={compare(strength.records)} format={formatNumber} />
          <Sparkline points={series.volume} type="bars" color={TYPE_COLORS.fuerza} label="Volumen de fuerza a lo largo del período" />
        </EvolutionCard>
        {open.strength && <StrengthBlock rows={ranking} workouts={workouts} today={today} />}

        <EvolutionCard title="🏃 Cardio" empty={!cardio.runs}
          emptyText="Sin carreras en este período. ¡Cuando salgas a correr, vas a ver tu progreso acá!"
          action="Ver cardio" onAction={onOpenRunning}>
          <p className="mt-2 text-[11px] uppercase tracking-wide text-app-muted">
            {formatNumber(cardio.runs)} {cardio.runs === 1 ? 'carrera' : 'carreras'}
          </p>
          <Main value={formatKm(cardio.km.current)} delta={compare(cardio.km)} format={formatKm} />
          <Line label="Ritmo promedio" value={formatPace(cardio.pace.current)}
            delta={cardio.fewRunsForPace ? null : compare(cardio.pace, { lowerIsBetter: true, decimals: 0 })}
            format={(sec) => `${formatNumber(sec)} s/km`}
            note={comparable && cardio.fewRunsForPace ? 'pocas carreras para comparar' : null} />
          <Sparkline points={series.km} color={TYPE_COLORS.cardio} label="Kilómetros a lo largo del período" />
        </EvolutionCard>

        <EvolutionCard title="🌿 Bienestar" empty={!level}
          emptyText="Todavía no hay suficientes registros de esfuerzo en este período. Es opcional: marcalo al terminar un entrenamiento."
          action={open.body ? 'Ocultar bienestar' : 'Ver bienestar'} onAction={() => toggle('body')} expanded={open.body}>
          {level && (
            <>
              <p className="mt-2 text-[11px] uppercase tracking-wide text-app-muted">Esfuerzo promedio</p>
              <div className="flex items-center gap-2">
                <Main value={formatScore(body.avg)}
                  delta={comparable ? computeDelta(body.avg, body.previous, { lowerIsBetter: true }) : null} format={formatScore} />
                <span className={`mt-2 rounded-full px-2.5 py-1 text-xs font-semibold ${level.chip}`}>{level.label}</span>
              </div>
              {body.level === 'alto' && suggestDeload && (
                <p className="mt-2 text-xs text-app-amber">Podría ser buen momento para una semana más liviana</p>
              )}
              <Sparkline points={body.weekly.map(w => ({ key: w.weekStart, value: w.avg }))} label="Esfuerzo semanal" />
            </>
          )}
        </EvolutionCard>
        {open.body && <BodyBlock body={body} period={period} suggestDeload={suggestDeload} />}
      </div>
    </div>
  )
}
