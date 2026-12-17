import { describe, it, expect } from 'vitest'
import { listStreaks, getStreakMessage, formatStreakRange, formatWeeks, getCutNotice } from './streakView.js'
import { computeStreak } from './streak.js'
import { currentNotice, showNotice, closeNotice, createNoticeSession } from './homeNotices.js'
import { addDays } from './weeks.js'

const START = '2026-01-05' // lunes
const monday = (i) => addDays(START, 7 * i)

// weeks: días entrenados en cada semana desde START. "Hoy" es el miércoles de la semana siguiente a la última.
const build = (weeks) => weeks.flatMap((days, i) =>
  Array.from({ length: days }, (_, d) => ({ date: addDays(monday(i), d), type: 'fuerza' })))
const todayAfter = (weeks) => addDays(monday(weeks.length), 2)
const streakOf = (weeks, justificadas = {}) => computeStreak(build(weeks), justificadas, todayAfter(weeks))
const rank = (weeks, justificadas) => listStreaks(streakOf(weeks, justificadas), todayAfter(weeks))

// n semanas de 3 días.
const good = (n) => Array(n).fill(3)

describe('listStreaks (ranking)', () => {
  it('ordena por semanas de mayor a menor e incluye la racha en curso', () => {
    const r = rank([...good(2), 0, ...good(4), 0, ...good(3)])
    expect(r.map(x => [x.semanas, x.enCurso])).toEqual([[4, false], [3, true], [2, false]])
  })

  it('ante un empate, la más reciente primero (también si es la que está en curso)', () => {
    const r = rank([...good(2), 0, ...good(2), 0, ...good(2)])
    expect(r.map(x => x.inicio)).toEqual([monday(6), monday(3), monday(0)])
    expect(r[0].enCurso).toBe(true)
  })

  it('devuelve solo fechas y largo: ni corte ni motivo', () => {
    expect(rank([...good(2), 0])).toEqual([{ inicio: monday(0), fin: addDays(monday(1), 6), semanas: 2, enCurso: false }])
  })

  it('las justificaciones ya guardadas se siguen respetando', () => {
    const weeks = [...good(3), 0, ...good(2)]
    expect(rank(weeks).map(x => x.semanas)).toEqual([3, 2])
    expect(rank(weeks, { [monday(3)]: 'viaje' }).map(x => x.semanas)).toEqual([5])
  })

  it('sin rachas devuelve una lista vacía', () => {
    expect(rank([1, 2, 0])).toEqual([])
    expect(listStreaks(computeStreak([]))).toEqual([])
  })

  it('la racha en curso no termina después de hoy', () => {
    const today = addDays(monday(0), 2) // miércoles de la semana que ya sumó
    expect(listStreaks(computeStreak(build([3]), {}, today), today)[0].fin).toBe(today)
  })
})

describe('mensaje motivador', () => {
  const message = (weeks) => getStreakMessage(streakOf(weeks))

  it('la racha actual es el récord (también si lo iguala)', () => {
    const best = 'Estás en tu mejor racha. Cada semana es un récord nuevo.'
    expect(message(good(3))).toBe(best)
    expect(message([...good(3), 0, ...good(3)])).toBe(best)
  })

  it('hay racha pero no llega al récord', () => {
    expect(message([...good(5), 0, ...good(2)])).toBe('Tu récord es de 5 semanas. Estás a 3 de igualarlo.')
  })

  it('sin racha actual', () => {
    expect(message([...good(4), 0])).toBe('Ya lograste 4 semanas seguidas. Podés volver a hacerlo, y superarlo.')
    expect(message([...good(1), 0])).toBe('Ya lograste 1 semana seguida. Podés volver a hacerlo, y superarlo.')
  })

  it('sin ninguna racha no hay mensaje', () => {
    expect(message([1, 0])).toBeNull()
  })
})

describe('formato', () => {
  it('mismo año', () => {
    expect(formatStreakRange('2026-03-02', '2026-06-07')).toBe('mar – jun 2026')
  })

  it('un solo mes no se repite', () => {
    expect(formatStreakRange('2026-03-02', '2026-03-29')).toBe('mar 2026')
  })

  it('cruce de año muestra los dos', () => {
    expect(formatStreakRange('2025-11-03', '2026-02-15')).toBe('nov 2025 – feb 2026')
  })

  it('singular y plural', () => {
    expect(formatWeeks(1)).toBe('1 semana')
    expect(formatWeeks(6)).toBe('6 semanas')
  })
})

describe('getCutNotice', () => {
  const weeks = [...good(3), 0] // racha de 3 cortada por una semana vacía
  const notice = (over = {}) => getCutNotice({
    streak: streakOf(weeks), ultimoCorteVisto: undefined, today: todayAfter(weeks), ...over,
  })

  it('avisa la racha cortada más reciente, sin pedir motivo', () => {
    expect(notice()).toEqual({
      semanas: 3,
      fin: addDays(monday(2), 6),
      text: 'Tu racha se cortó, pero ya lograste 3 semanas. Podés volver a hacerlo.',
    })
  })

  it('no se repite si ultimoCorteVisto coincide con el fin de esa racha', () => {
    expect(notice({ ultimoCorteVisto: addDays(monday(2), 6) })).toBeNull()
    expect(notice({ ultimoCorteVisto: '2025-01-05' })).not.toBeNull()
  })

  it('solo avisa un corte de la semana pasada: uno más viejo (por ejemplo, del recálculo) no', () => {
    expect(notice({ today: addDays(monday(4), 6) })).not.toBeNull() // el corte fue la semana pasada
    expect(notice({ today: monday(5) })).toBeNull()
  })

  it('una semana de 1 o 2 días también corta y avisa', () => {
    for (const dias of [1, 2]) {
      const w = [...good(3), dias]
      expect(getCutNotice({ streak: streakOf(w), today: todayAfter(w) })).toMatchObject({ semanas: 3 })
    }
  })

  it('sin rachas cortadas no avisa', () => {
    expect(getCutNotice({ streak: streakOf(good(3)) })).toBeNull()
  })

  it('en la cola sale antes que el aviso de inactividad', () => {
    const session = createNoticeSession()
    const open = () => {
      const kind = currentNotice({ ready: true, session, candidates: { cut: !!notice(), inactivity: true } })
      if (kind) showNotice(session, kind)
      return kind
    }
    expect(open()).toBe('cut')
    closeNotice(session)
    expect(open()).toBe('inactivity')
  })
})
