// Prioridad de los avisos de Inicio, para que nunca haya dos a la vez:
//   borrador en curso > pregunta de semana sin entrenar > aviso de inactividad > resumen semanal.
// Si en esta apertura tocó la pregunta de semana, la inactividad y el resumen quedan para la próxima.

// Estado de la apertura en curso. Vive fuera de React: sobrevive a salir y volver a Inicio y se reinicia al
// volver a abrir (recargar) la app.
const sessions = new Map()

export function getNoticeSession(uid) {
  if (!sessions.has(uid)) {
    sessions.set(uid, { weekQuestionShown: false, weekQuestionDismissed: false, otherNoticeShown: false })
  }
  return sessions.get(uid)
}

// ready: datos cargados y borrador ya resuelto. Devuelve qué se puede mostrar:
//   showWeekQuestion  la pregunta de semana
//   allowOthers       aviso de inactividad y resumen semanal (cada uno aplica además su propia condición)
export function resolveHomeNotices({ ready, hasDraft, pendingCount, session }) {
  const free = ready && !hasDraft
  // Si ya se mostró otro aviso en esta apertura, la pregunta espera a la próxima.
  const weekQuestionTurn = session.weekQuestionShown || (pendingCount > 0 && !session.otherNoticeShown)
  return {
    showWeekQuestion: free && weekQuestionTurn && pendingCount > 0 && !session.weekQuestionDismissed,
    allowOthers: free && !weekQuestionTurn,
  }
}
