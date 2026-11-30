import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useWorkouts } from '../../hooks/useWorkouts'
import { useStreak } from '../../hooks/useStreak'
import { useWeekAnswer } from '../../hooks/useWeekAnswer'
import {
  listStreaks, describeCut, listEmptyWeeks, paginate, weekReasonLabel,
  formatWeeks, formatStreakRange, formatDayMonth, formatDayMonthYear,
} from '../../utils/streakView'
import { sundayOf } from '../../utils/weeks'
import Modal from '../ui/Modal'
import WeekReasonButtons from '../ui/WeekReasonButtons'
import WeeklyStreakCard, { MonthSummaryBack } from './WeeklyStreakCard'
import { ProgressCard, SectionTitle } from './ProgressUI'

const Badge = ({ children }) => (
  <span className="inline-block rounded-full bg-app-purple/25 text-app-purple-light text-[10px] px-2 py-0.5 whitespace-nowrap">
    {children}
  </span>
)

function StreakRow({ row, onFix }) {
  const cut = describeCut(row)
  return (
    <li className={`rounded-xl px-3 py-2.5 border ${row.esRecord ? 'border-app-purple/50 bg-app-purple/10' : 'border-white/[0.06]'}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="text-sm text-app-text">
          <span className="font-bold">{formatWeeks(row.semanas)}</span>
          {' · '}<span className="whitespace-nowrap">{formatStreakRange(row.inicio, row.fin)}</span>
        </p>
        {row.enCurso && <Badge>en curso</Badge>}
        {row.esRecord && <Badge>🏆 récord</Badge>}
      </div>
      {cut && (cut.editable ? (
        <button type="button" onClick={() => onFix(cut.week)}
          className="mt-1 w-full flex items-center justify-between gap-2 py-1 text-left text-xs text-app-muted hover:text-app-text">
          <span>{cut.text}</span>
          <ChevronRight size={14} className="shrink-0 text-app-purple-light" />
        </button>
      ) : (
        <p className="mt-1 py-1 text-xs text-app-muted">{cut.text}</p>
      ))}
    </li>
  )
}

// Desplegable (cerrado por defecto) con todas las semanas sin entrenar, sin límite de antigüedad.
function EmptyWeeks({ weeks, onEdit }) {
  const [open, setOpen] = useState(false)
  const [pages, setPages] = useState(1)
  const { visible, hasMore } = paginate(weeks, pages)

  return (
    <div className="mt-3 border-t border-white/[0.06] pt-1">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 py-2.5 text-left text-sm font-medium text-app-text">
        <span>Todas las semanas sin entrenar</span>
        <ChevronDown size={16} className={`shrink-0 text-app-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (!weeks.length ? (
        <p className="py-2 text-xs text-app-muted">No tenés semanas sin entrenar.</p>
      ) : (
        <>
          <ul className="divide-y divide-white/[0.06]">
            {visible.map(({ monday, motivo }) => (
              <li key={monday}>
                <button type="button" onClick={() => onEdit(monday)}
                  className="w-full flex items-center justify-between gap-2 py-2.5 text-left text-xs">
                  <span className="text-app-text">Semana del {formatDayMonthYear(monday)}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    <span className={motivo ? 'text-app-purple-light' : 'text-app-muted'}>{weekReasonLabel(motivo)}</span>
                    <ChevronRight size={14} className="text-app-muted" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {hasMore && (
            <button type="button" onClick={() => setPages(p => p + 1)}
              className="mt-2 w-full py-2.5 rounded-xl bg-app-elevated text-app-muted text-sm border border-white/10">
              Ver más
            </button>
          )}
        </>
      ))}
    </div>
  )
}

// Progreso: tarjeta de racha (frente igual al de Inicio, dorso "Este mes") e historial de rachas, desde donde se
// corrige el motivo de cualquier semana sin entrenar. No depende del selector de período.
export default function StreakSection() {
  const { workouts, getMonthSummary } = useWorkouts()
  const { streak, today, semanasJustificadas } = useStreak()
  const { busy, failed, answer, resetAnswer } = useWeekAnswer()
  const [editing, setEditing] = useState(null) // lunes de la semana que se está corrigiendo

  const rows = listStreaks(streak, today)
  const emptyWeeks = useMemo(
    () => listEmptyWeeks(workouts, semanasJustificadas, today),
    [workouts, semanasJustificadas, today],
  )

  const closeSelector = () => {
    if (busy) return // se está guardando
    resetAnswer()
    setEditing(null)
  }

  const pick = async (motivo) => {
    if (await answer(editing, motivo)) setEditing(null)
  }

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Tu racha</SectionTitle>
        <WeeklyStreakCard
          current={streak.current}
          record={streak.record}
          flipLabel="Ver el resumen del mes"
          back={<MonthSummaryBack month={getMonthSummary()} />}
        />
      </div>

      <div>
        <SectionTitle>Historial de rachas</SectionTitle>
        <ProgressCard>
          {rows.length ? (
            <ul className="space-y-2">
              {rows.map(row => <StreakRow key={row.inicio} row={row} onFix={setEditing} />)}
            </ul>
          ) : (
            <p className="text-sm text-app-muted">
              Todavía no tenés rachas. Entrená 3 días en una semana para empezar la primera.
            </p>
          )}
          <EmptyWeeks weeks={emptyWeeks} onEdit={setEditing} />
        </ProgressCard>
      </div>

      <Modal isOpen={!!editing} onClose={closeSelector} title="¿Qué pasó esa semana?">
        {editing && (
          <div className="space-y-4">
            <p className="text-app-muted text-sm">
              Semana del {formatDayMonth(editing)} al {formatDayMonthYear(sundayOf(editing))}
            </p>
            <WeekReasonButtons
              onPick={pick}
              disabled={busy}
              failed={failed}
              selected={semanasJustificadas?.[editing] ?? null}
            />
          </div>
        )}
      </Modal>
    </div>
  )
}
