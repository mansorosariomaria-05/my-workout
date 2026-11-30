import { describe, it, expect } from 'vitest'
import {
  NOTICE_ORDER, createNoticeSession, getNoticeSession, currentNotice, showNotice, closeNotice,
} from './homeNotices.js'

const none = { draft: false, week: false, cut: false, inactivity: false, summary: false }
const all = { draft: true, week: true, cut: true, inactivity: true, summary: true }

// Lo mismo que hace Inicio: calcula qué toca y, si hay algo, lo registra como abierto.
const open = (session, candidates, ready = true) => {
  const notice = currentNotice({ ready, candidates: { ...none, ...candidates }, session })
  if (notice) showNotice(session, notice)
  return notice
}

describe('cola de avisos de Inicio', () => {
  it('respeta el orden y avanza al cerrar cada aviso', () => {
    const session = createNoticeSession()
    const shown = []
    for (let notice = open(session, all); notice; notice = open(session, all)) {
      shown.push(notice)
      closeNotice(session)
    }
    expect(shown).toEqual(['draft', 'week', 'cut', 'inactivity', 'summary'])
    expect(NOTICE_ORDER).toEqual(shown)
  })

  it('el aviso de racha cortada va después de la pregunta y antes del de inactividad', () => {
    const session = createNoticeSession()
    const candidates = { week: true, cut: true, inactivity: true }
    expect(open(session, candidates)).toBe('week')
    closeNotice(session)
    expect(open(session, candidates)).toBe('cut')
    closeNotice(session)
    expect(open(session, candidates)).toBe('inactivity')
  })

  it('saltea los que no cumplen su condición', () => {
    const session = createNoticeSession()
    expect(open(session, { inactivity: true, summary: true })).toBe('inactivity')
    closeNotice(session)
    expect(open(session, { summary: true })).toBe('summary')
  })

  it('nunca hay dos: el abierto se queda aunque aparezca otro de más prioridad', () => {
    const session = createNoticeSession()
    expect(open(session, { inactivity: true })).toBe('inactivity')
    expect(open(session, { week: true, inactivity: true })).toBe('inactivity')
  })

  it('no repite un aviso en la misma sesión, aunque su condición siga o vuelva', () => {
    const session = createNoticeSession()
    expect(open(session, { week: true })).toBe('week')
    closeNotice(session) // "Ahora no": siguen quedando semanas pendientes
    expect(open(session, { week: true })).toBeNull()
    expect(open(session, {})).toBeNull()
    expect(open(session, { week: true })).toBeNull()
  })

  it('el resumen semanal del lunes aparece después de la pregunta', () => {
    const session = createNoticeSession()
    const monday = { week: true, summary: true }
    expect(open(session, monday)).toBe('week')
    expect(open(session, monday)).toBe('week')
    closeNotice(session)
    expect(open(session, monday)).toBe('summary')
  })

  it('si el abierto deja de cumplir su condición, primero se cierra y después sigue el próximo', () => {
    const session = createNoticeSession()
    expect(open(session, { week: true, summary: true })).toBe('week')
    expect(open(session, { summary: true })).toBeNull()
    closeNotice(session)
    expect(open(session, { summary: true })).toBe('summary')
  })

  it('sin estar listo no muestra nada ni consume avisos', () => {
    const session = createNoticeSession()
    expect(open(session, all, false)).toBeNull()
    expect(open(session, all)).toBe('draft')
  })

  it('cerrar sin nada abierto no consume avisos', () => {
    const session = createNoticeSession()
    closeNotice(session)
    expect(session.done.size).toBe(0)
  })

  it('la sesión se conserva por usuario', () => {
    const a = getNoticeSession('a')
    open(a, { week: true })
    closeNotice(a)
    expect(open(getNoticeSession('a'), { week: true })).toBeNull()
    expect(open(getNoticeSession('b'), { week: true })).toBe('week')
  })
})
