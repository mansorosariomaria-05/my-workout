import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  createWeekAnswerer, ANSWER_MIN_LOCK_MS, ANSWER_SETTLE_MS, ANSWER_SAVE_TIMEOUT_MS,
} from './weekAnswer.js'

const W1 = '2026-02-09'
const W2 = '2026-02-16'

const deferred = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const setup = (save, isOnline = () => true) => {
  const states = []
  const answer = createWeekAnswerer({ save, isOnline, onChange: s => states.push(s?.status ?? null) })
  return { answer, states }
}

const advance = (ms) => vi.advanceTimersByTimeAsync(ms)

describe('createWeekAnswerer', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.spyOn(console, 'warn').mockImplementation(() => {}) })
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

  it('un segundo toque mientras se guarda no registra nada', async () => {
    const write = deferred()
    const save = vi.fn(() => write.promise)
    const { answer, states } = setup(save)

    const first = answer(W1, 'viaje')
    expect(await answer(W1, 'viaje')).toBe(false) // mismo instante
    await advance(2000)
    expect(await answer(W2, 'lesion')).toBe(false) // el guardado sigue pendiente
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith(W1, 'viaje')
    expect(states).toEqual(['saving'])

    write.resolve()
    await advance(ANSWER_SETTLE_MS)
    expect(await first).toBe(true)
    expect(states).toEqual(['saving', 'settling', null])
  })

  it('sigue bloqueado mientras aparece la semana siguiente, aunque guardar sea instantáneo', async () => {
    const save = vi.fn(async () => {})
    const { answer } = setup(save)

    answer(W1, 'viaje')
    await advance(ANSWER_MIN_LOCK_MS - 1)
    expect(await answer(W2, 'viaje')).toBe(false)
    await advance(1 + ANSWER_SETTLE_MS - 1)
    expect(await answer(W2, 'viaje')).toBe(false)
    await advance(1)
    expect(save).toHaveBeenCalledTimes(1)

    const second = answer(W2, 'otro') // ya con la semana nueva a la vista
    await advance(ANSWER_MIN_LOCK_MS + ANSWER_SETTLE_MS)
    expect(await second).toBe(true)
    expect(save).toHaveBeenCalledTimes(2)
  })

  it('si el servidor no confirma a tiempo, sigue (la escritura quedó encolada)', async () => {
    const { answer, states } = setup(() => new Promise(() => {}))
    const result = answer(W1, 'viaje')
    await advance(ANSWER_SAVE_TIMEOUT_MS + ANSWER_SETTLE_MS)
    expect(await result).toBe(true)
    expect(states).toEqual(['saving', 'settling', null])
  })

  it('sin conexión no espera la confirmación', async () => {
    const { answer } = setup(() => new Promise(() => {}), () => false)
    const result = answer(W1, 'viaje')
    await advance(ANSWER_MIN_LOCK_MS + ANSWER_SETTLE_MS)
    expect(await result).toBe(true)
  })

  it('si el guardado falla, queda en la misma semana y permite reintentar', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('permission-denied')).mockResolvedValue()
    const { answer, states } = setup(save)

    const first = answer(W1, 'viaje')
    await advance(ANSWER_MIN_LOCK_MS)
    expect(await first).toBe(false)
    expect(states).toEqual(['saving', 'error'])

    const retry = answer(W1, 'viaje')
    await advance(ANSWER_MIN_LOCK_MS + ANSWER_SETTLE_MS)
    expect(await retry).toBe(true)
    expect(save).toHaveBeenCalledTimes(2)
  })
})
