import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { ProgressCard, Delta } from './ProgressUI'
import ExerciseProgress from './ExerciseProgress'
import Modal from '../ui/Modal'
import { computeDelta } from '../../utils/delta'
import { formatKg } from '../../utils/format'
import { STRENGTH_TOP, RECORD_COLOR, strengthHeadline, setSummary, describeChange } from '../../utils/strengthProgress'

export function ExerciseRow({ row, onOpen }) {
  const change = describeChange(row)
  return (
    <button type="button" onClick={() => onOpen(row)}
      className="flex w-full items-center gap-3 border-t border-white/[0.06] py-2.5 text-left active:bg-white/[0.03]">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium text-app-text">{row.name}</span>
          {row.record && (
            <span className="shrink-0 rounded-full border px-1.5 text-[10px] font-semibold leading-4"
              style={{ color: RECORD_COLOR, borderColor: `${RECORD_COLOR}66` }}>
              Récord
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-xs text-app-muted">
          {row.reference && `${setSummary(row.reference, row.metric)} → `}{setSummary(row.current, row.metric)}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-sm font-semibold" style={{ color: change.color }}>{change.main}</span>
        {change.sub && <span className="block text-[11px] text-app-muted">{change.sub}</span>}
      </span>
    </button>
  )
}

// Tarjeta "Fuerza": en cuántos ejercicios mejoraste y una fila por ejercicio. Tocar una fila abre su progresión.
// strength: computeStrengthProgress()
export default function StrengthCard({ strength, workouts }) {
  const [expanded, setExpanded] = useState(false)
  const [open, setOpen] = useState(null) // fila abierta en el detalle
  const { exercises, sessions, deloadSessions, comparable, compared, volume } = strength
  const rows = expanded ? exercises : exercises.slice(0, STRENGTH_TOP)
  const showVolume = volume.current > 0 || volume.previous > 0

  return (
    <ProgressCard>
      <h3 className="text-base font-semibold text-app-text">💪 Fuerza</h3>

      {!sessions ? (
        <p className="mt-2 text-sm leading-relaxed text-app-muted">
          {deloadSessions
            ? 'En este período solo registraste sesiones de descarga, que no se comparan.'
            : 'No registraste fuerza en este período.'}
        </p>
      ) : (
        <>
          <p className="mt-2 text-lg font-bold leading-snug text-app-text">{strengthHeadline(strength)}</p>
          {compared > 0 && (
            <p className="mt-0.5 text-xs text-app-muted">
              Tu mejor serie del período vs. {comparable ? 'la última vez antes' : 'tu primera vez'}
            </p>
          )}

          {rows.length > 0 && (
            <div className="mt-3">
              {rows.map(r => <ExerciseRow key={r.key} row={r} onOpen={setOpen} />)}
            </div>
          )}

          {showVolume && (
            <p className="flex flex-wrap items-baseline gap-x-2 border-t border-white/[0.06] pt-2.5 text-xs text-app-muted">
              <span>Volumen por sesión: {formatKg(volume.current ?? 0)}</span>
              {comparable && <Delta delta={computeDelta(volume.current, volume.previous, { decimals: 0 })} format={formatKg} />}
            </p>
          )}

          {exercises.length > STRENGTH_TOP && (
            <button type="button" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}
              className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-app-elevated py-2.5 text-sm font-medium text-app-purple-light">
              {expanded ? 'Ver menos' : 'Ver todos los ejercicios'}
              <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />
            </button>
          )}
        </>
      )}

      <Modal isOpen={!!open} onClose={() => setOpen(null)} title={open?.name ?? 'Progreso por ejercicio'}>
        {open && <ExerciseProgress workouts={workouts} initialExerciseId={open.key} />}
      </Modal>
    </ProgressCard>
  )
}
