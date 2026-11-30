import { describe, it, expect } from 'vitest'
import {
  rankStreaks, formatStreakRange, formatWeeks, cutRankText, getCutNotice,
  listStreaks, describeCut, listEmptyWeeks, paginate, weekReasonLabel, formatDayMonthYear,
} from './streakView.js'
import { computeStreak } from './streak.js'
import { getPendingWeeks } from './pendingWeeks.js'
import { currentNotice, showNotice, closeNotice, createNoticeSession } from './homeNotices.js'
import { addDays } from './weeks.js'

const START = '2026-01-05' // lunes
const monday = (i) => addDays(START, 7 * i)

// weeks: días entrenados en cada semana desde START. "Hoy" es el miércoles de la semana siguiente a la última.
const build = (weeks) => weeks.flatMap((days, i) =>
  Array.from({ length: days }, (_, d) => ({ date: addDays(monday(i), d), type: 'fuerza' })))
const todayAfter = (weeks) => addDays(monday(weeks.length), 2)
const streakOf = (weeks, justificadas = {}) => computeStreak(build(weeks), justificadas, todayAfter(weeks))
const rank = (weeks) => rankStreaks(streakOf(weeks), todayAfter(weeks))

// n semanas de 3 días.
const good = (n) => Array(n).fill(3)

describe('rankStreaks', () => {
  it('ordena por largo e incluye la racha en curso', () => {
    const r = rank([...good(2), 0, ...good(4), 0, ...good(3)])
    expect(r.map(x => [x.semanas, x.enCurso])).toEqual([[4, false], [3, true], [2, false]])
  })

  it('ante un empate, la más reciente primero (también si es la que está en curso)', () => {
    const r = rank([...good(2), 0, ...good(2), 0, ...good(2)])
    expect(r.map(x => x.inicio)).toEqual([monday(6), monday(3), monday(0)])
    expect(r[0].enCurso).toBe(true)
  })

  it('con menos de 3 rachas devuelve las que hay', () => {
    expect(rank([...good(2), 0])).toMatchObject([{ inicio: monday(0), fin: addDays(monday(1), 6), semanas: 2, enCurso: false }])
  })

  it('sin rachas devuelve una lista vacía', () => {
    expect(rank([1, 2, 0])).toEqual([])
    expect(rankStreaks(computeStreak([]))).toEqual([])
  })

  it('la racha en curso no termina después de hoy', () => {
    const today = addDays(monday(0), 2) // miércoles de la semana que ya sumó
    expect(rankStreaks(computeStreak(build([3]), {}, today), today)[0].fin).toBe(today)
  })
})

describe('formato', () => {
  it('mismo año', () => {
    expect(formatStreakRange('2026-03-02', '2026-05-10')).toBe('mar–may 2026')
  })

  it('un solo mes no se repite', () => {
    expect(formatStreakRange('2026-03-02', '2026-03-29')).toBe('mar 2026')
  })

  it('cruce de año muestra los dos', () => {
    expect(formatStreakRange('2025-11-03', '2026-02-15')).toBe('nov 2025–feb 2026')
  })

  it('singular y plural', () => {
    expect(formatWeeks(1)).toBe('1 semana')
    expect(formatWeeks(6)).toBe('6 semanas')
  })

  it('texto según el puesto', () => {
    expect([1, 2, 3, 4].map(cutRankText)).toEqual(['¡Fue tu récord!', 'Fue tu 2ª mejor racha.', 'Fue tu 3ª mejor racha.', null])
  })
})

describe('getCutNotice', () => {
  // Racha de 3 cortada por una semana vacía respondida como 'otro'.
  const weeks = [...good(3), 0]
  const answered = { [monday(3)]: 'otro' }
  const notice = (over = {}) => getCutNotice({
    streak: streakOf(weeks, answered), pendingWeeks: [], ultimoCorteVisto: undefined, today: todayAfter(weeks), ...over,
  })

  it('avisa la racha cortada más reciente', () => {
    expect(notice()).toEqual({
      semanas: 3, fin: addDays(monday(2), 6), puesto: 1, rankText: '¡Fue tu récord!', closing: 'Esta semana empezás una nueva 💪',
    })
  })

  it('si ya hay una racha en curso, el cierre cuenta cuántas semanas lleva', () => {
    const closingAfter = (extra) => {
      const all = [...good(3), 0, ...good(extra)]
      return getCutNotice({ streak: streakOf(all), pendingWeeks: [], today: todayAfter(all) }).closing
    }
    expect(closingAfter(0)).toBe('Esta semana empezás una nueva 💪')
    expect(closingAfter(1)).toBe('Ya llevás 1 semana en la nueva 💪')
    expect(closingAfter(2)).toBe('Ya llevás 2 semanas en la nueva 💪')
  })

  it('no aparece con semanas pendientes de responder', () => {
    const today = todayAfter(weeks)
    const pendingWeeks = getPendingWeeks(build(weeks), {}, today)
    expect(pendingWeeks).toEqual([monday(3)])
    expect(getCutNotice({ streak: streakOf(weeks), pendingWeeks, today })).toBeNull()
  })

  it('no se repite si ultimoCorteVisto coincide con el fin de esa racha', () => {
    expect(notice({ ultimoCorteVisto: addDays(monday(2), 6) })).toBeNull()
    expect(notice({ ultimoCorteVisto: '2025-01-05' })).not.toBeNull()
  })

  it('no aparece si el corte fue hace más de 4 semanas completas', () => {
    const streak = streakOf(weeks, answered)
    expect(notice({ streak, today: addDays(monday(7), 6) })).not.toBeNull() // el corte es la 4ª semana hacia atrás
    expect(notice({ streak, today: monday(8) })).toBeNull()
  })

  it('cuenta la fecha del corte, no la del fin de la racha', () => {
    // 3 buenas, 4 neutras y recién ahí la semana vacía.
    const long = [...good(3), 1, 1, 1, 1, 0]
    const today = todayAfter(long)
    expect(getCutNotice({ streak: streakOf(long), pendingWeeks: [], today })).not.toBeNull()
  })

  it('sin rachas cortadas no avisa', () => {
    expect(getCutNotice({ streak: streakOf(good(3)), pendingWeeks: [] })).toBeNull()
  })

  it('el puesto cuenta todas las rachas, incluida la que está en curso', () => {
    const history = [...good(5), 0, ...good(4), 0, ...good(2), 0]
    const at = (extra) => {
      const all = [...history, ...extra]
      return getCutNotice({ streak: streakOf(all), pendingWeeks: [], today: todayAfter(all) })
    }
    expect(at([])).toMatchObject({ semanas: 2, puesto: 3, rankText: 'Fue tu 3ª mejor racha.' })
    expect(at(good(3))).toMatchObject({ semanas: 2, puesto: 4, rankText: null })
  })

  it('en la cola sale después de la pregunta y solo cuando ya no quedan semanas pendientes', () => {
    const session = createNoticeSession()
    const today = todayAfter(weeks)
    const open = (justificadas) => {
      const pendingWeeks = getPendingWeeks(build(weeks), justificadas, today)
      const cut = getCutNotice({ streak: streakOf(weeks, justificadas), pendingWeeks, today })
      const kind = currentNotice({ ready: true, session, candidates: { week: pendingWeeks.length > 0, cut: !!cut, inactivity: true } })
      if (kind) showNotice(session, kind)
      return kind
    }
    expect(open({})).toBe('week')
    closeNotice(session) // respondió 'otro'
    expect(open(answered)).toBe('cut')
    closeNotice(session)
    expect(open(answered)).toBe('inactivity')
  })
})

describe('historial de rachas', () => {
  const list = (weeks, justificadas = {}) => listStreaks(streakOf(weeks, justificadas), todayAfter(weeks))

  it('va de la más reciente a la más vieja, marca la que está en curso y la del récord', () => {
    const rows = list([...good(4), 0, ...good(2), 0, ...good(3)])
    expect(rows.map(r => [r.semanas, r.enCurso, r.esRecord])).toEqual([[3, true, false], [2, false, false], [4, false, true]])
    expect(describeCut(rows[0])).toBeNull()
  })

  it('ante un empate marca como récord solo la más reciente', () => {
    expect(list([...good(2), 0, ...good(2)]).map(r => r.esRecord)).toEqual([true, false])
  })

  it('causa: sin responder (editable)', () => {
    const cut = describeCut(list([...good(2), 0])[0])
    expect(cut).toEqual({
      week: monday(2), editable: true, text: 'Se cortó la semana del ' + formatDayMonthYear(monday(2)) + ' · sin responder',
    })
  })

  it('causa: otro motivo (editable)', () => {
    const cut = describeCut(list([...good(2), 0], { [monday(2)]: 'otro' })[0])
    expect(cut.text).toBe('Se cortó la semana del 19/01/26 · otro motivo')
    expect(cut.editable).toBe(true)
  })

  it('causa: 4ª semana justificada seguida (no editable)', () => {
    const justificadas = Object.fromEntries([2, 3, 4, 5].map(i => [monday(i), 'viaje']))
    const cut = describeCut(list([...good(2), 0, 0, 0, 0], justificadas)[0])
    expect(cut).toMatchObject({ week: monday(5), editable: false })
    expect(cut.text).toContain('4ª semana justificada seguida')
  })

  it('justificar la semana del corte une las dos rachas', () => {
    const weeks = [...good(3), 0, ...good(2)]
    const before = list(weeks)
    expect(before.map(r => r.semanas)).toEqual([2, 3])
    const after = list(weeks, { [describeCut(before[1]).week]: 'enfermedad' })
    expect(after).toMatchObject([{ inicio: monday(0), semanas: 5, enCurso: true, esRecord: true }])
  })

  it('si la semana siguiente también está vacía, el corte pasa a ella', () => {
    const weeks = [...good(3), 0, 0, ...good(1)]
    const cut = describeCut(list(weeks, { [monday(3)]: 'viaje' })[1])
    expect(cut.week).toBe(monday(4))
  })

  it('sin rachas, lista vacía', () => {
    expect(list([1, 0])).toEqual([])
  })
})

describe('semanas sin entrenar', () => {
  const weeks = [3, 0, 1, 0, 0]
  const today = todayAfter(weeks)

  it('lista las semanas completas vacías, de la más reciente a la más vieja, con su respuesta', () => {
    expect(listEmptyWeeks(build(weeks), { [monday(3)]: 'lesion' }, today)).toEqual([
      { monday: monday(4), motivo: null },
      { monday: monday(3), motivo: 'lesion' },
      { monday: monday(1), motivo: null },
    ])
  })

  it('no tiene límite de antigüedad y excluye la semana en curso y las previas al primer entrenamiento', () => {
    const result = listEmptyWeeks(build([0, 3]), {}, addDays(monday(41), 6))
    expect(result).toHaveLength(39)
    expect(result.at(-1).monday).toBe(monday(2))
    expect(result[0].monday).toBe(monday(40))
  })

  it('pagina de a 12', () => {
    const list = Array.from({ length: 30 }, (_, i) => i)
    expect(paginate(list)).toEqual({ visible: list.slice(0, 12), hasMore: true })
    expect(paginate(list, 2).visible).toHaveLength(24)
    expect(paginate(list, 3)).toEqual({ visible: list, hasMore: false })
    expect(paginate(list.slice(0, 12)).hasMore).toBe(false)
  })

  it('nombre de cada respuesta', () => {
    expect([null, 'viaje', 'enfermedad', 'lesion', 'otro'].map(weekReasonLabel))
      .toEqual(['Sin responder', 'Viaje', 'Enfermedad', 'Lesión', 'Otro motivo'])
  })
})
