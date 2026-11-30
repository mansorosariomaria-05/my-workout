import { useRef, useState } from 'react'
import { useAuthContext } from '../context/AuthContext'
import { createWeekAnswerer } from '../utils/weekAnswer'

// Guarda el motivo de una semana sin entrenar, de a una respuesta por vez (utils/weekAnswer.js).
// answer(lunes, motivo) → true si se guardó. answering: { week, status } mientras hay una respuesta en curso.
export function useWeekAnswer() {
  const { profile, updateProfile } = useAuthContext()
  const [answering, setAnswering] = useState(null)

  // El guardado va por ref para mergear siempre sobre el perfil más reciente.
  // updateProfile hace merge superficial: se manda el objeto completo para no perder respuestas anteriores.
  const saveRef = useRef(null)
  saveRef.current = (week, motivo) => updateProfile({
    semanasJustificadas: { ...(profile?.semanasJustificadas ?? {}), [week]: motivo },
  })
  const [answer] = useState(() => createWeekAnswerer({
    save: (week, motivo) => saveRef.current(week, motivo),
    onChange: setAnswering,
  }))

  return {
    answering,
    busy: !!answering && answering.status !== 'error',
    failed: answering?.status === 'error',
    answer,
    resetAnswer: () => setAnswering(null),
  }
}
