import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { toDateStr } from '../../utils/dates'
import Modal from '../ui/Modal'
import { WorkoutDetailBlock, entrenamientosDelDia } from './DiaDetalle'

// Semana del Inicio: los días con un tilde verde en los que hubo algún entrenamiento (fuerza, cardio, clase o tabata).
// Las flechas pasan a semanas anteriores; al tocar un día con tilde se abre el detalle.
const DAY_LABELS    = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const MONTH_SHORT   = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
const MONTH_FULL_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

const capitalize = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s

function getMondayOffset(offset) {
  const now = new Date()
  const day  = now.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const mon  = new Date(now)
  mon.setDate(now.getDate() + diff + offset * 7)
  mon.setHours(0, 0, 0, 0)
  return mon
}

export default function WeekCalendar({ workouts }) {
  const [offset, setOffset] = useState(0)
  const [selectedDate, setSelectedDate] = useState(null)
  const today   = toDateStr(new Date())
  const monday  = getMondayOffset(offset)

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })

  const sunday = days[6]
  const headerStr = monday.getDate() + ' ' + MONTH_SHORT[monday.getMonth()] +
    ' — ' + sunday.getDate() + ' ' + MONTH_SHORT[sunday.getMonth()]
  const monthName = MONTH_FULL_ES[monday.getMonth()]

  const selectedWorkouts = selectedDate ? entrenamientosDelDia(workouts, selectedDate) : []
  const modalTitle = selectedDate
    ? capitalize(format(parseISO(selectedDate + 'T12:00:00'), "EEEE d 'de' MMMM", { locale: es }))
    : ''

  return (
    <>
      <div className="mx-4 px-2 py-2 border border-white/[0.06]" style={{ background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', borderRadius: '16px' }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-1.5">
          <button
            type="button"
            aria-label="Semana anterior"
            onClick={() => setOffset(o => o - 1)}
            className="text-app-muted text-lg leading-none w-6 h-6 flex items-center justify-center"
          >‹</button>
          <span className="text-[10px]" style={{ color: '#94A3B8' }}>{monthName} · {headerStr}</span>
          <button
            type="button"
            aria-label="Semana siguiente"
            disabled={offset >= 0}
            onClick={() => { if (offset < 0) setOffset(o => o + 1) }}
            className={`text-lg leading-none w-6 h-6 flex items-center justify-center ${offset >= 0 ? 'opacity-20 cursor-default' : ''}`}
            style={{ color: '#94A3B8' }}
          >›</button>
        </div>

        {/* Day labels */}
        <div className="grid grid-cols-7 mb-0.5">
          {DAY_LABELS.map(d => (
            <div key={d} className="text-center text-[9px]" style={{ color: 'rgba(148,163,184,0.5)' }}>{d}</div>
          ))}
        </div>

        {/* Days row */}
        <div className="grid grid-cols-7">
          {days.map((day, i) => {
            const dateStr  = toDateStr(day)
            const dayWorkouts = entrenamientosDelDia(workouts, dateStr)
            const isToday  = dateStr === today
            const isFuture = dateStr > today
            const tappable = dayWorkouts.length > 0 && !isFuture

            const bgColor = tappable ? '#40916C' : 'transparent'

            return (
              <div key={i} className="flex flex-col items-center">
                <div className="aspect-square flex items-center justify-center w-full">
                  <button
                    type="button"
                    onClick={() => { if (tappable) setSelectedDate(dateStr) }}
                    disabled={!tappable}
                    data-dia={tappable ? 'entrenado' : 'vacio'}
                    aria-label={`${format(day, "EEEE d 'de' MMMM", { locale: es })}${tappable ? ': entrenaste' : ''}`}
                    style={{
                      backgroundColor: bgColor,
                      border: isToday ? '2px solid #7C5CBF' : 'none',
                    }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform ${
                      tappable ? 'cursor-pointer active:scale-90' : 'cursor-default'
                    }`}
                  >
                    {tappable ? (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <span className={`text-[10px] font-medium ${
                        isToday ? 'text-[#7C5CBF]' : isFuture ? 'text-app-text/20' : 'text-app-text/50'
                      }`}>{day.getDate()}</span>
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <Modal isOpen={!!selectedDate} onClose={() => setSelectedDate(null)} title={modalTitle}>
        <div className="space-y-3">
          {selectedWorkouts.map((w, i) => <WorkoutDetailBlock key={w.id ?? i} workout={w} />)}
        </div>
      </Modal>
    </>
  )
}
