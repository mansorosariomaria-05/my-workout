import { describe, it, expect } from 'vitest'
import {
  NOTICE_ORDER, createNoticeSession, getNoticeSession, currentNotice, showNotice, closeNotice,
} from './homeNotices.js'

const none = { draft: false, cut: false, inactivity: false, summary: false }
const all = { draft: true, cut: true, inactivity: true, summary: true }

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
    expect(shown).toEqual(['draft', 'cut', 'inactivity', 'summary'])
    expect(NOTICE_ORDER).toEqual(shown)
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
    expect(open(session, { cut: true, inactivity: true })).toBe('inactivity')
  })

  it('no repite un aviso en la misma sesión, aunque su condición siga o vuelva', () => {
    const session = createNoticeSession()
    expect(open(session, { cut: true })).toBe('cut')
    closeNotice(session) // cerrado aunque su condición siga
    expect(open(session, { cut: true })).toBeNull()
    expect(open(session, {})).toBeNull()
    expect(open(session, { cut: true })).toBeNull()
  })

  it('el resumen semanal del lunes aparece después del aviso de racha cortada', () => {
    const session = createNoticeSession()
    const monday = { cut: true, summary: true }
    expect(open(session, monday)).toBe('cut')
    expect(open(session, monday)).toBe('cut')
    closeNotice(session)
    expect(open(session, monday)).toBe('summary')
  })

  it('si el abierto deja de cumplir su condición, primero se cierra y después sigue el próximo', () => {
    const session = createNoticeSession()
    expect(open(session, { cut: true, summary: true })).toBe('cut')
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
    open(a, { cut: true })
    closeNotice(a)
    expect(open(getNoticeSession('a'), { cut: true })).toBeNull()
    expect(open(getNoticeSession('b'), { cut: true })).toBe('cut')
  })
})
