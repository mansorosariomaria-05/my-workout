import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { SectionTitle } from './ProgressUI'
import { TrophyRoom } from '../inicio/Logros'
import { getAchievements } from '../../services/db'
import { ACHIEVEMENTS_META } from '../../utils/achievements'
import { lastAchievement } from '../../utils/progressOverview'
import { textoGenero } from '../../utils/genero'

// Tarjeta de logros de Progreso: el último desbloqueado y el acceso a todos los trofeos. Solo lee data/achievements.
export default function AchievementsCard({ uid, workouts, genero }) {
  const [achieved, setAchieved] = useState(null) // null = cargando
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    if (!uid) return
    let active = true
    getAchievements(uid)
      .then(data => { if (active) setAchieved(data ?? {}) })
      .catch(() => { if (active) setAchieved({}) })
    return () => { active = false }
  }, [uid])

  const last = lastAchievement(achieved, ACHIEVEMENTS_META)
  const name = last && textoGenero(genero, last.labelMasc ?? last.label, last.labelFem ?? last.label, last.label)

  return (
    <div>
      <SectionTitle>Logros</SectionTitle>
      <div className="rounded-xl border bg-app-surface p-4" style={{ borderColor: '#D4AF37' }}>
        {last ? (
          <div className="flex items-start gap-3">
            <span className="text-2xl" aria-hidden="true">🏆</span>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-app-muted">Último logro</p>
              <p className="text-base font-semibold text-app-text break-words">{name}</p>
              <p className="text-xs text-app-muted">{last.desc}</p>
              {last.at > 0 && <p className="mt-0.5 text-xs text-app-gold">{format(new Date(last.at), "d 'de' MMMM 'de' yyyy", { locale: es })}</p>}
            </div>
          </div>
        ) : (
          <p className="text-sm text-app-muted">
            {achieved === null ? 'Cargando tus logros…' : 'Tu primer logro está cerca. Registrá un entrenamiento y empezá la colección.'}
          </p>
        )}
        <button type="button" onClick={() => setShowAll(true)}
          className="mt-3 w-full rounded-xl bg-app-elevated py-2.5 text-sm font-medium text-app-gold">
          Ver todos los logros
        </button>
      </div>
      {showAll && <TrophyRoom achieved={achieved ?? {}} workouts={workouts} onClose={() => setShowAll(false)} />}
    </div>
  )
}
