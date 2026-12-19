import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lightbulb } from 'lucide-react'
import { useWorkoutDraft } from '../../context/WorkoutDraftContext'
import { getTodayLocal } from '../../utils/dates'
import { canOfferStrengthAlternative } from '../../utils/dailySuggestion'

// Tarjeta "Sugerencia del día" del Inicio. La sugerencia se calcula en utils/dailySuggestion.js (computeDailySuggestion)
// y se guarda por día en hooks/useDailySuggestion.js.
// getStrengthAlt: () => { type: 'fuerza', … } | { type: 'none', reason } — la alternativa de fuerza (con su caché),
// que se pide recién al tocar "Rutina de Fuerza". Sin esa prop no se ofrece el botón.
export default function DailySuggestionCard({ suggestion, onDismissRegreso, getStrengthAlt }) {
  const [expanded, setExpanded] = useState(false)
  const [showAlt, setShowAlt] = useState(false)
  const [alt, setAlt] = useState(null)
  // Si la sugerencia cambia de tipo (por ejemplo después de guardar un entrenamiento), se vuelve a la tarjeta normal.
  useEffect(() => { setShowAlt(false); setExpanded(false) }, [suggestion?.type])
  const navigate = useNavigate()
  const { setDraft } = useWorkoutDraft()

  // Cómo empieza cada tipo de sugerencia (la normal de fuerza y la alternativa comparten esto).
  const startSuggestion = (sug) => {
    if (sug.type === 'cardio') {
      navigate('/registro', { state: { type: 'cardio' } })
      return
    }
    if (sug.routineId) {
      navigate('/registro', { state: { type: 'fuerza', routineId: sug.routineId } })
      return
    }
    if (sug.generatedIds?.length) {
      setDraft({
        step: 1,
        type: 'fuerza',
        detail: {
          exercises: [],
          mode: 'libre',
          selectedMuscles: sug.muscles ?? [],
          selectedRoutine: '',
          pendingGeneratedIds: sug.generatedIds,
        },
        fatigue: null,
        notes: '',
        date: getTodayLocal(),
      })
      navigate('/registro')
    }
  }

  // Botón "Rutina de Fuerza": solo con sugerencia de cardio o descanso. Cambia la tarjeta a la alternativa.
  const offerAlt = typeof getStrengthAlt === 'function' && canOfferStrengthAlternative(suggestion)
  const altOpen = offerAlt && showAlt && !!alt
  const openAlt = () => { setAlt(getStrengthAlt()); setExpanded(false); setShowAlt(true) }
  const closeAlt = () => { setShowAlt(false); setExpanded(false) }
  const strengthBtn = offerAlt && (
    <button
      type="button"
      onClick={openAlt}
      className="px-3 py-1.5 rounded-lg border border-app-purple/40 text-app-purple-light text-xs font-medium bg-transparent active:opacity-70 transition-opacity"
    >
      Rutina de Fuerza
    </button>
  )

  if (!suggestion) {
    return (
      <div className="mx-4 rounded-xl border border-white/[0.06] px-3 py-2.5 animate-pulse" style={{ backgroundColor: '#1a1625' }}>
        <p className="text-app-muted text-xs">Buscando tu sugerencia del día...</p>
      </div>
    )
  }

  if (suggestion.type === 'trained_today') {
    return (
      <p className="mx-4 text-center text-app-text text-sm font-semibold py-2">
        ¡Ya entrenaste! 💪 Descansá el resto del día 🤍
      </p>
    )
  }

  // Rutina de regreso (utils/returnRoutine.js): full body con pesos reducidos, solo si el usuario la elige.
  // "Empezar" arma el borrador con los ids pendientes; los pesos los baja el registro, como en cualquier sesión
  // después de 15 días sin fuerza (bajaPorParate); "Hoy no" la oculta por hoy.
  if (suggestion.type === 'regreso') {
    const startRegreso = () => {
      setDraft({
        step: 1,
        type: 'fuerza',
        detail: {
          exercises: [],
          mode: 'libre',
          selectedMuscles: suggestion.muscles ?? [],
          selectedRoutine: '',
          pendingGeneratedIds: suggestion.generatedIds,
        },
        fatigue: null,
        notes: '',
        date: getTodayLocal(),
      })
      navigate('/registro')
    }
    return (
      <div className="mx-4 rounded-xl border border-app-purple/30 px-3 py-3" style={{ backgroundColor: '#1a1625' }}>
        <p className="text-app-text text-sm font-semibold">🔁 Rutina de regreso</p>
        <p className="text-xs mt-1 leading-snug" style={{ color: '#94A3B8' }}>
          Hace {suggestion.daysSince} días que no entrenás fuerza. Te armé un full body para retomar con pesos ajustados.
        </p>
        <div className="flex gap-2 mt-2.5">
          <button
            onClick={startRegreso}
            className="flex-1 py-2 rounded-lg bg-app-purple text-white text-xs font-semibold active:opacity-70 transition-opacity"
          >
            Empezar
          </button>
          <button
            onClick={onDismissRegreso}
            className="flex-1 py-2 rounded-lg bg-app-elevated text-app-muted text-xs border border-white/8 active:opacity-70 transition-opacity"
          >
            Hoy no
          </button>
        </div>
      </div>
    )
  }

  // Alternativa de fuerza (cardio / descanso): reemplaza el contenido de la tarjeta, con transición suave.
  if (altOpen) {
    const backLink = (
      <button
        type="button"
        onClick={closeAlt}
        className="text-[11px] active:opacity-70 transition-opacity"
        style={{ color: '#94A3B8' }}
      >
        ← Volver a la sugerencia
      </button>
    )
    if (alt.type === 'none') {
      return (
        <div key="alt-none" className="mx-4 rounded-xl border border-white/[0.06] px-3 py-2.5 animate-fadeIn" style={{ backgroundColor: '#1a1625' }}>
          <p className="text-app-text text-xs font-semibold">Rutina de Fuerza</p>
          <p className="text-[10px] mt-1 leading-snug" style={{ color: '#94A3B8' }}>{alt.reason}</p>
          <div className="mt-2">{backLink}</div>
        </div>
      )
    }
    const altTitle = alt.routineName ?? alt.title
    return (
      <div key="alt" className="mx-4 rounded-xl border border-white/[0.06] px-3 py-2.5 animate-fadeIn" style={{ backgroundColor: '#1a1625' }}>
        <div className="flex items-center gap-2 w-full">
          <div className="flex-shrink-0"><Lightbulb size={14} color="#9b7fd4" /></div>
          <button onClick={() => setExpanded(e => !e)} className="flex-1 min-w-0 text-left">
            <p className="text-app-text text-xs font-medium truncate">Rutina de Fuerza: {altTitle}</p>
            {alt.muscles?.length > 0 && (
              <p className="text-[10px] truncate" style={{ color: '#94A3B8' }}>{alt.muscles.join(' · ')}</p>
            )}
          </button>
        </div>
        {expanded && alt.reason && (
          <p className="text-[10px] mt-1.5 leading-snug" style={{ color: '#94A3B8' }}>{alt.reason}</p>
        )}
        <div className="flex items-center justify-between mt-2.5">
          {backLink}
          <button
            onClick={() => startSuggestion(alt)}
            className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-app-purple text-white text-xs font-semibold active:opacity-70 transition-opacity"
          >
            Empezar
          </button>
        </div>
      </div>
    )
  }

  if (suggestion.type === 'descanso') {
    return (
      <div key="descanso" className="mx-4 rounded-xl border border-white/[0.06] px-3 py-2.5 animate-fadeIn" style={{ backgroundColor: '#1a1625' }}>
        <p className="text-app-text text-xs font-semibold">Descanso 💤</p>
        <p className="text-[10px] mt-1 leading-snug" style={{ color: '#94A3B8' }}>{suggestion.sub}</p>
        {strengthBtn && <div className="flex items-center justify-start mt-2.5">{strengthBtn}</div>}
      </div>
    )
  }

  const title = suggestion.type === 'cardio' ? 'Cardio o Clase 🏃' : (suggestion.routineName ?? suggestion.title)
  const detail = suggestion.sub ?? suggestion.reason
  const label = `Hoy te sugerimos: ${title}`

  const handleStart = () => startSuggestion(suggestion)

  // Cardio con el botón de fuerza: título arriba y, abajo, "Rutina de Fuerza" a la izquierda y "Empezar" a la derecha.
  if (suggestion.type === 'cardio' && strengthBtn) {
    return (
      <div key="cardio" className="mx-4">
        <div className="rounded-xl border border-white/[0.06] px-3 py-2.5 animate-fadeIn" style={{ backgroundColor: '#1a1625' }}>
          <div className="flex items-center gap-2 w-full">
            <div className="flex-shrink-0"><Lightbulb size={14} color="#9b7fd4" /></div>
            <p className="flex-1 min-w-0 text-app-text text-xs font-medium truncate">{label}</p>
          </div>
          <div className="flex items-center justify-between mt-2.5">
            {strengthBtn}
            <button
              onClick={handleStart}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-app-purple text-white text-xs font-semibold active:opacity-70 transition-opacity"
            >
              Empezar
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-4">
      <div
        className="rounded-xl border border-white/[0.06] px-3 py-2.5"
        style={{ backgroundColor: '#1a1625' }}
      >
        <div className="flex items-center gap-2 w-full">
          <div className="flex-shrink-0"><Lightbulb size={14} color="#9b7fd4" /></div>
          <button
            onClick={() => setExpanded(e => !e)}
            className="flex-1 min-w-0 text-left"
          >
            <p className="text-app-text text-xs font-medium truncate">{label}</p>
          </button>
          <button
            onClick={handleStart}
            className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-app-purple text-white text-xs font-semibold active:opacity-70 transition-opacity"
          >
            Empezar
          </button>
        </div>
        {expanded && detail && (
          <p className="text-[10px] mt-1.5 leading-snug" style={{ color: '#94A3B8' }}>{detail}</p>
        )}
      </div>
    </div>
  )
}
