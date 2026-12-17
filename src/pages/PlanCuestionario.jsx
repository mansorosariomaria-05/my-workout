import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { usePlan } from '../hooks/usePlan'
import { guardarRespuestas, escrituraTolerante } from '../services/planSync'
import { getTodayLocal } from '../utils/dates'
import {
  initialRespuestas, profileSyncFor, normalizeRespuestas, readPlanDraft, writePlanDraft, clearPlanDraft,
} from '../utils/planAnswers'
import PlanWizard from '../components/plan/PlanWizard'
import Button from '../components/ui/Button'

// Ruta /plan/cuestionario (fuera de Layout: sin barra inferior). Arranca con las respuestas guardadas, o con el
// borrador local si la persona elige continuarlo. Al guardar escribe las respuestas, sincroniza el perfil
// (profileSyncFor) y vuelve. No genera ningún plan. Sin conexión, Firestore encola las escrituras: pasado el tope de
// espera se da por guardado.
export default function PlanCuestionario() {
  const { user, updateProfile } = useAuthContext()
  const { plan, loaded } = usePlan(user?.uid)
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = location.state?.from ?? '/'
  const today = getTodayLocal()

  const [draft] = useState(() => (user?.uid ? readPlanDraft(user.uid) : null))
  const [mode, setMode] = useState(draft ? 'ask' : 'wizard') // 'ask' = ofrecer continuar el borrador
  const [useDraft, setUseDraft] = useState(false)

  const exit = () => navigate(returnTo, { replace: true })

  const save = async (respuestas) => {
    const uid = user.uid
    await guardarRespuestas({ uid, respuestas, previo: plan })
    await escrituraTolerante(updateProfile(profileSyncFor(normalizeRespuestas(respuestas))))
    clearPlanDraft(uid)
    exit()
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

  const initial = initialRespuestas(useDraft ? draft.respuestas : plan?.respuestas)
  return (
    <PlanWizard
      key={useDraft ? 'draft' : 'saved'}
      initial={initial}
      startStep={useDraft ? draft.step : null}
      today={today}
      onChange={(d) => writePlanDraft(user.uid, d)}
      onSave={save}
      onExit={exit}
    />
  )
}
