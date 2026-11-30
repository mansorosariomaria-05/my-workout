import { describe, it, expect } from 'vitest'
import { resolveHomeNotices, getNoticeSession } from './homeNotices.js'

const fresh = { weekQuestionShown: false, weekQuestionDismissed: false, otherNoticeShown: false }
const resolve = (over = {}, session = {}) =>
  resolveHomeNotices({ ready: true, hasDraft: false, pendingCount: 0, ...over, session: { ...fresh, ...session } })

describe('resolveHomeNotices', () => {
  it('sin semanas pendientes, quedan habilitados los otros avisos', () => {
    expect(resolve()).toEqual({ showWeekQuestion: false, allowOthers: true })
  })

  it('con semanas pendientes, la pregunta va primero y los otros esperan', () => {
    expect(resolve({ pendingCount: 2 })).toEqual({ showWeekQuestion: true, allowOthers: false })
  })

  it('el borrador en curso (o los datos sin cargar) frenan todo', () => {
    const nothing = { showWeekQuestion: false, allowOthers: false }
    expect(resolve({ pendingCount: 2, hasDraft: true })).toEqual(nothing)
    expect(resolve({ pendingCount: 2, ready: false })).toEqual(nothing)
    expect(resolve({ hasDraft: true })).toEqual(nothing)
  })

  it('después de responder todas, los otros quedan para la próxima apertura', () => {
    expect(resolve({ pendingCount: 0 }, { weekQuestionShown: true })).toEqual({ showWeekQuestion: false, allowOthers: false })
  })

  it('después de "Ahora no" no vuelve a preguntar ni muestra otro aviso en esta apertura', () => {
    expect(resolve({ pendingCount: 2 }, { weekQuestionShown: true, weekQuestionDismissed: true }))
      .toEqual({ showWeekQuestion: false, allowOthers: false })
  })

  it('si otro aviso ya se mostró en esta apertura, la pregunta no se le superpone', () => {
    expect(resolve({ pendingCount: 1 }, { otherNoticeShown: true })).toEqual({ showWeekQuestion: false, allowOthers: true })
  })

  it('el estado de la apertura se conserva por usuario', () => {
    getNoticeSession('a').weekQuestionDismissed = true
    expect(getNoticeSession('a').weekQuestionDismissed).toBe(true)
    expect(getNoticeSession('b').weekQuestionDismissed).toBe(false)
  })
})
