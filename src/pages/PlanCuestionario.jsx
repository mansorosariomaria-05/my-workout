import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { usePlan } from '../hooks/usePlan'
import { guardarRespuestas, escrituraTolerante, rehacerSemana } from '../services/planSync'
import { useWorkouts } from '../hooks/useWorkouts'
import { getWeekStartLocal, todayStr } from '../utils/dates'
import { useNeverIds } from '../hooks/useSemanaPlan'
import { ERROR_EXCLUSIONES } from '../utils/exclusiones'
import { toggleNever } from '../services/db'
import { canonicalExerciseId } from '../data/exercises'
import {
  initialRespuestas, profileSyncFor, normalizeRespuestas, readPlanDraft, writePlanDraft, clearPlanDraft,
} from '../utils/planAnswers'
import PlanWizard from '../components/plan/PlanWizard'
import Button from '../components/ui/Button'

// Ruta /plan/cuestionario (fuera de Layout: sin barra inferior). Arranca con las respuestas guardadas (las v1 se
// convierten al leer), o con el borrador local si la persona elige continuarlo. Al guardar escribe las respuestas,
// sincroniza el perfil (profileSyncFor), rehace la semana del plan desde hoy (rehacerSemana) y vuelve. Sin conexión, Firestore encola las
// escrituras: pasado el tope de espera se da por guardado.
// "Ejercicios que no hacés" se lee y se escribe en data/never (getNeverList / toggleNever) al tocarlos.
export default function PlanCuestionario() {
  const { user, updateProfile } = useAuthContext()
  const { plan, loaded } = usePlan(user?.uid)
  const { workouts } = useWorkouts()
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = location.state?.from ?? '/'
  // Desde el ✏️ del Inicio ("Todas las semanas"): arranca en la pregunta de los días (step: 'semana').

  const [draft] = useState(() => (user?.uid ? readPlanDraft(user.uid) : null))
  const [mode, setMode] = useState(draft ? 'ask' : 'wizard') // 'ask' = ofrecer continuar el borrador
  const [useDraft, setUseDraft] = useState(false)
  const lectura = useNeverIds(user?.uid)
  const [cambios, setCambios] = useState(null)
  const [escribiendo, setEscribiendo] = useState(false)
  const [errorLista, setErrorLista] = useState(null)
  const nunca = cambios?.uid === user?.uid && cambios ? cambios.ids : lectura.ids

  const toggleNunca = async (id) => {
    if (!nunca || escribiendo) return
    setErrorLista(null)
    setEscribiendo(true)
    try {
      const ids = await toggleNever(user.uid, canonicalExerciseId(id), nunca)
      setCambios({ uid: user.uid, ids })
    } catch {
      setErrorLista(id)
    } finally { setEscribiendo(false) }
  }

  const exit = () => navigate(returnTo, { replace: true })

  const save = async (respuestas) => {
    if (!nunca || escribiendo || errorLista) throw new Error(ERROR_EXCLUSIONES)
    const uid = user.uid
    const nuevo = await guardarRespuestas({ uid, respuestas, previo: plan, hoy: todayStr() })
    // La semana de este lunes se rehace desde hoy (los días pasados y los ya entrenados quedan como estaban).
    await rehacerSemana({ uid, plan: nuevo, lunes: getWeekStartLocal(), hoy: todayStr(), neverIds: nunca, workouts })
    await escrituraTolerante(updateProfile(profileSyncFor(normalizeRespuestas(respuestas))))
    clearPlanDraft(uid)
    exit()
  }

  if (!nunca) return (
    <div className="p-6 text-app-text">
      <p>{lectura.estado === 'error' ? ERROR_EXCLUSIONES : 'Cargando ejercicios excluidos…'}</p>
      {lectura.estado === 'error' && <Button onClick={lectura.reintentar}>Reintentar</Button>}
      <Button variant="secondary" onClick={exit}>Volver</Button>
    </div>
  )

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
      startStep={useDraft ? draft.step : (location.state?.step ?? null)}
      onChange={(d) => writePlanDraft(user.uid, d)}
      onSave={save}
      onExit={exit}
      nunca={nunca}
      onToggleNunca={toggleNunca}
      escribiendo={escribiendo}
      reintentarCambio={errorLista ? () => toggleNunca(errorLista) : null}
    />
  )
}
