import { useMemo, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { useWorkouts } from '../hooks/useWorkouts'
import { usePlan } from '../hooks/usePlan'
import { guardarRespuestasYGenerar, escrituraTolerante } from '../services/planSync'
import { reiniciaRiesgo } from '../utils/planEngine'
import { getTodayLocal } from '../utils/dates'
import {
  initialRespuestas, runningBaseline, profileSyncFor, normalizeRespuestas, readPlanDraft, writePlanDraft,
  clearPlanDraft,
} from '../utils/planAnswers'
import PlanWizard from '../components/plan/PlanWizard'
import Button from '../components/ui/Button'

// Ruta /plan/cuestionario (fuera de Layout: sin barra inferior). Arranca con las respuestas guardadas, o con el
// borrador local si la persona elige continuarlo. Al guardar escribe las respuestas, sincroniza el perfil
// (profileSyncFor) y genera el plan si el objetivo principal es carrera (planEngine); si el plazo no alcanza, va a
// /plan/plazo. Sin conexión, Firestore encola las escrituras: pasado el tope de espera se da por guardado.
export default function PlanCuestionario() {
  const { user, updateProfile } = useAuthContext()
  const { workouts } = useWorkouts()
  const { plan, loaded } = usePlan(user?.uid)
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = location.state?.from ?? '/'
  const today = getTodayLocal()

  const [draft] = useState(() => (user?.uid ? readPlanDraft(user.uid) : null))
  const [mode, setMode] = useState(draft ? 'ask' : 'wizard') // 'ask' = ofrecer continuar el borrador
  const [useDraft, setUseDraft] = useState(false)

  const baseline = useMemo(() => runningBaseline(workouts, today), [workouts, today])

  const exit = () => navigate(returnTo, { replace: true })

  const save = async (respuestas) => {
    const uid = user.uid
    // "Seguir igual" vale para una fecha y una distancia: si cambian, se vuelve a preguntar.
    const r = reiniciaRiesgo(plan?.respuestas, respuestas) ? { ...respuestas, aceptaRiesgo: false } : respuestas
    const { resultado } = await guardarRespuestasYGenerar({ uid, respuestas: r, workouts, today, previo: plan })
    await escrituraTolerante(updateProfile(profileSyncFor(normalizeRespuestas(r))))
    clearPlanDraft(uid)
    if (resultado.estado === 'plazo_insuficiente') navigate('/plan/plazo', { replace: true, state: { from: returnTo } })
    else exit()
  }

  if (mode === 'ask') {
    return (
      <div className="min-h-screen bg-app-bg flex justify-center">
        <div className="w-full max-w-mobile flex flex-col justify-center px-6 py-8 gap-3">
          <h2 className="text-app-text text-xl font-bold">Tenés un cuestionario sin terminar</h2>
          <p className="text-app-muted text-sm mb-4">¿Querés seguir donde lo dejaste?</p>
          <Button size="lg" onClick={() => { setUseDraft(true); setMode('wizard') }}>Continuar</Button>
          <Button size="lg" variant="secondary" onClick={() => { clearPlanDraft(user.uid); setMode('wizard') }}>Empezar de nuevo</Button>
        </div>
      </div>
    )
  }

  // Sin borrador, espera la lectura del plan para precargar las respuestas guardadas (o el caché, si ya había).
  if (!useDraft && !loaded && !plan) {
    return (
      <div className="min-h-screen bg-app-bg flex items-center justify-center">
        <div className="text-app-muted text-sm animate-pulse-slow">Cargando…</div>
      </div>
    )
  }

  const initial = initialRespuestas(useDraft ? draft.respuestas : plan?.respuestas, baseline)
  return (
    <PlanWizard
      key={useDraft ? 'draft' : 'saved'}
      initial={initial}
      startStep={useDraft ? draft.step : null}
      baseline={baseline}
      today={today}
      onChange={(d) => writePlanDraft(user.uid, d)}
      onSave={save}
      onExit={exit}
    />
  )
}
