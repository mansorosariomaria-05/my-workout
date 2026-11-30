import { useMemo } from 'react'
import { SectionTitle } from './ProgressUI'
import { SessionCard } from '../historial/SessionList'
import { computeSessionList } from '../../utils/historyView'

const RECENT = 5

// Las últimas sesiones (las mismas tarjetas de la pestaña Historial) y el acceso a la lista completa.
export default function RecentSessions({ workouts, onOpenHistory }) {
  const sessions = useMemo(() => computeSessionList(workouts).slice(0, RECENT), [workouts])
  if (!sessions.length) return null

  return (
    <div>
      <SectionTitle>Últimas sesiones</SectionTitle>
      <div className="space-y-2">
        {sessions.map(({ workout, hasPR }, i) => <SessionCard key={workout.id ?? `${workout.date}-${i}`} workout={workout} hasPR={hasPR} />)}
      </div>
      <button type="button" onClick={onOpenHistory}
        className="mt-3 w-full rounded-xl bg-app-elevated py-2.5 text-sm font-medium text-app-purple-light">
        Ver historial completo
      </button>
    </div>
  )
}
