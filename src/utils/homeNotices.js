// Cola de avisos de Inicio (ver LOGICA_TECNICA.md sección 1, "Avisos de Inicio"). Reglas:
//   · prioridad: borrador en curso > semana sin entrenar > racha cortada > inactividad > resumen semanal;
//   · nunca hay dos a la vez, y el que está abierto no se reemplaza aunque aparezca otro de más prioridad;
//   · al cerrarse uno se muestra el siguiente, en la misma sesión;
//   · cada aviso se muestra como máximo una vez por sesión.

export const NOTICE_ORDER = ['draft', 'week', 'cut', 'inactivity', 'summary']

// Estado de la sesión: vive fuera de React (sobrevive a salir y volver a Inicio) y se reinicia al volver a
// abrir (recargar) la app.
const sessions = new Map()

export const createNoticeSession = () => ({ active: null, done: new Set() })

export function getNoticeSession(uid) {
  if (!sessions.has(uid)) sessions.set(uid, createNoticeSession())
  return sessions.get(uid)
}

// Qué aviso corresponde mostrar ahora (o null).
//   ready       false mientras cargan los datos, se resuelve el borrador o dura la pausa entre dos avisos
//   candidates  { draft, week, cut, inactivity, summary }: cuáles cumplen su condición
// Si el aviso abierto dejó de cumplir su condición devuelve null, no el siguiente: primero hay que cerrarlo
// (closeNotice), así siempre queda una pausa entre uno y otro.
export function currentNotice({ ready, candidates, session }) {
  if (!ready) return null
  if (session.active) return candidates[session.active] ? session.active : null
  return NOTICE_ORDER.find(kind => candidates[kind] && !session.done.has(kind)) ?? null
}

// Registra que `kind` está en pantalla.
export function showNotice(session, kind) {
  session.active = kind
}

// Cierra el aviso abierto: no vuelve a mostrarse en esta sesión.
export function closeNotice(session) {
  if (!session.active) return
  session.done.add(session.active)
  session.active = null
}
