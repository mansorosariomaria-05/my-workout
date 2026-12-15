import { describe, it, expect } from 'vitest'
import { progresoSemana, proximaSesion } from './progresoSemana'
import { sesionesSemana, resumenSemanaCorto, kmTotalSemana, ritmoRango, nombreDistancia, etiquetaSemana } from './textos'
import { formatKm } from '../format'

const LUNES = '2026-12-14'
const R = { tipoRutina: 'fullbody', minutosPorSesion: 60 }
const semana = (corridas, gimnasio = { sesiones: 2, enfoque: 'pesada', combinadas: 1 }, extra = {}) =>
  ({ n: 1, lunes: LUNES, fase: 'base', tipo: 'normal', etiqueta: null, corridas, gimnasio, ...extra })
const corta = (km, r = [390, 410]) => ({ tipo: 'corta', km, ritmoMin: r?.[0] ?? null, ritmoMax: r?.[1] ?? null })
const larga = (km, tipo = 'larga') => ({ tipo, km, ritmoMin: 420, ritmoMax: 450 })
const fuerza = (date) => ({ type: 'fuerza', date })
const run = (date, km) => ({ type: 'cardio', activity: 'Running', date, distancia: km })
const hechas = (p) => p.sesiones.map(s => (s.hecha ? 1 : 0)).join('')

describe('sesiones de la semana', () => {
  it('gimnasio, cortas y larga en orden, con rutina, ejercicios y combinadas', () => {
    const s = sesionesSemana(semana([corta(5), larga(12)]), R)
    expect(s.map(x => x.tipo)).toEqual(['gimnasio', 'gimnasio', 'corta', 'larga'])
    expect(s[0].detalle).toBe('Rutina de cuerpo completo · 6 ejercicios + corrida corta después')
    expect(s[1].detalle).toBe('Rutina de cuerpo completo · 6 ejercicios')
    expect(s[2]).toMatchObject({ titulo: `Corrida corta · ${formatKm(5)}`, detalle: 'entre 6:30 y 6:50 por km' })
    expect(s[3]).toMatchObject({ titulo: `Corrida larga · ${formatKm(12)}`, detalle: 'entre 7:00 y 7:30 por km' })
  })
  it('ejercicios por minutos y rutina dividida', () => {
    for (const [min, n] of [[30, 4], [45, 5], [60, 6], [75, 7], [90, 8]]) {
      expect(sesionesSemana(semana([]), { tipoRutina: 'split', minutosPorSesion: min })[0].detalle).toContain(`Rutina dividida · ${n} ejercicios`)
    }
  })
  it('sin ritmo, carrera, 21K de práctica, caminar y trotar y tipos viejos', () => {
    expect(ritmoRango(corta(5, null))).toBe('a ritmo cómodo, que puedas hablar')
    const s = sesionesSemana(semana([corta(4), { tipo: 'competencia', km: 21.1, ritmoMin: null, ritmoMax: null, fecha: '2026-12-20' }]), R)
    expect(s[3]).toMatchObject({ tipo: 'competencia', titulo: `Carrera · ${formatKm(21.1)}`, detalle: 'el 20/12' })
    expect(sesionesSemana(semana([larga(21, 'practica_21k')]), R)[2].titulo).toBe(`21K de práctica · ${formatKm(21)}`)
    const p = sesionesSemana(semana([{ tipo: 'caminar_trotar', km: 2, minutos: 25, nota: '5 × (3 min trote + 2 min caminata)' }]), R)
    expect(p[2]).toMatchObject({ titulo: 'Caminar y trotar · 25 min', detalle: '5 × (3 min trote + 2 min caminata)' })
    const vieja = { n: 1, lunes: LUNES, corridas: [{ tipo: 'tempo', km: 3, zona: 2 }, { tipo: 'larga', km: 8, zona: 1 }], fuerza: { sesiones: 2, enfoque: 'pesada' } }
    expect(sesionesSemana(vieja, R).map(x => x.tipo)).toEqual(['gimnasio', 'gimnasio', 'corta', 'larga'])
  })
  it('resumen corto y km totales', () => {
    expect(resumenSemanaCorto(semana([corta(5), larga(12)], { sesiones: 3, combinadas: 1 }))).toBe(`3 gimnasio · corta ${formatKm(5)} · larga ${formatKm(12)}`)
    expect(resumenSemanaCorto(semana([corta(4.5), corta(4.5), larga(10)]))).toBe(`2 gimnasio · 2 cortas de ${formatKm(4.5)} · larga ${formatKm(10)}`)
    expect(kmTotalSemana(semana([corta(4.5), corta(4.5), larga(10.5)]))).toBe(19.5)
    expect(nombreDistancia('42K')).toBe('Maratón')
    expect(nombreDistancia('21K', 'una')).toBe('una media maratón')
  })
})

describe('progresoSemana', () => {
  const s = semana([corta(5), corta(5), larga(12)], { sesiones: 3, enfoque: 'pesada', combinadas: 0 })
  it('semana sin datos: nada hecho', () => {
    const p = progresoSemana(s, [], R)
    expect(p).toMatchObject({ hechas: 0, total: 6 })
    expect(proximaSesion(p).tipo).toBe('gimnasio')
  })
  it('fuerza: tantas sesiones como workouts de fuerza, sin pasarse', () => {
    expect(hechas(progresoSemana(s, [fuerza('2026-12-14'), fuerza('2026-12-16')], R))).toBe('110000')
    expect(progresoSemana(s, Array.from({ length: 5 }, () => fuerza('2026-12-15')), R).hechas).toBe(3)
  })
  it('solo cuenta los workouts de lunes a domingo de esa semana', () => {
    expect(progresoSemana(s, [fuerza('2026-12-13'), fuerza('2026-12-21'), run('2026-12-21', 12)], R).hechas).toBe(0)
  })
  it('la más larga tilda la larga con el 80 %; las demás, las cortas en orden', () => {
    const p = progresoSemana(s, [run('2026-12-15', 5), run('2026-12-20', 9.6)], R)
    expect(hechas(p)).toBe('000101')
    expect(proximaSesion(p).tipo).toBe('gimnasio')
  })
  it('regla del 80 %: si la más larga no llega, tilda una corta y la larga queda pendiente', () => {
    const p = progresoSemana(s, [run('2026-12-15', 5), run('2026-12-20', 9.5)], R)
    expect(hechas(p)).toBe('000110')
  })
  it('lo que sobra no se tilda dos veces', () => {
    const w = [run('2026-12-14', 5), run('2026-12-15', 5), run('2026-12-16', 5), run('2026-12-17', 6), run('2026-12-20', 14)]
    expect(progresoSemana(s, w, R)).toMatchObject({ hechas: 3 })
    expect(progresoSemana(s, [run('2026-12-20', 14)], R).hechas).toBe(1)
  })
  it('corridas sin distancia tildan cortas, nunca la larga', () => {
    expect(hechas(progresoSemana(s, [{ type: 'cardio', activity: 'running', date: '2026-12-16' }], R))).toBe('000100')
  })
  it('carrera y 21K de práctica en lugar de la larga', () => {
    const c = semana([corta(4), { tipo: 'competencia', km: 21.1, ritmoMin: null, ritmoMax: null, fecha: '2026-12-20' }], { sesiones: 1, enfoque: 'liviana', combinadas: 1 })
    expect(hechas(progresoSemana(c, [fuerza('2026-12-15'), run('2026-12-16', 4), { ...run('2026-12-20', 21.2), runType: 'competencia' }], R))).toBe('111')
    const h = semana([corta(9), larga(21, 'practica_21k')], { sesiones: 2, enfoque: 'pesada', combinadas: 1 })
    expect(hechas(progresoSemana(h, [run('2026-12-20', 16.8)], R))).toBe('0001')
    expect(hechas(progresoSemana(h, [run('2026-12-20', 16.7)], R))).toBe('0010')
  })
  it('caminar y trotar se tilda con cualquier corrida', () => {
    const pr = semana([{ tipo: 'caminar_trotar', km: 2, minutos: 20 }, { tipo: 'caminar_trotar', km: 2, minutos: 20 }], { sesiones: 1, combinadas: 1 })
    expect(hechas(progresoSemana(pr, [run('2026-12-15', 2)], R))).toBe('010')
  })
  it('semana completa: sin próxima sesión', () => {
    const c = semana([corta(5), larga(10)], { sesiones: 1, combinadas: 1 })
    expect(proximaSesion(progresoSemana(c, [fuerza('2026-12-14'), run('2026-12-14', 5), run('2026-12-19', 10)], R))).toBe(null)
  })
})

describe('carrera intermedia en la semana', () => {
  const rc = (km, nombre = null) => ({ tipo: 'carrera_intermedia', km, ritmoMin: null, ritmoMax: null, fecha: '2026-12-19', carreraId: 'a', nombre })
  const s = semana([corta(5), rc(10, 'Carrera del parque'), larga(12)], { sesiones: 1, enfoque: 'pesada', combinadas: 1 }, { etiqueta: 'carrera_intermedia', tipo: 'liviana' })
  it('fila propia con distancia, día y nombre; etiqueta y resumen', () => {
    const fila = sesionesSemana(s, R).find(x => x.tipo === 'carrera_intermedia')
    expect(fila).toMatchObject({ titulo: `Carrera · ${formatKm(10)}`, detalle: 'sábado 19/12 · Carrera del parque', proxima: 'Carrera 10K · sábado 19/12' })
    expect(sesionesSemana(s, R).map(x => x.tipo)).toEqual(['gimnasio', 'corta', 'carrera_intermedia', 'larga'])
    expect(etiquetaSemana(s)).toBe('Carrera: Carrera del parque')
    expect(etiquetaSemana({ ...s, corridas: [rc(21.1)] })).toBe('Carrera: 21K')
    expect(etiquetaSemana({ etiqueta: 'liviana' })).toBe('Semana liviana')
    expect(resumenSemanaCorto(s)).toBe(`1 gimnasio · corta ${formatKm(5)} · carrera 10K · larga ${formatKm(12)}`)
  })
  it('la nota de la semana va en la fila de la carrera', () => {
    const fila = sesionesSemana({ ...s, nota: 'Es más larga que lo que venís corriendo: tomala tranquila' }, R).find(x => x.tipo === 'carrera_intermedia')
    expect(fila.nota).toBe('Es más larga que lo que venís corriendo: tomala tranquila')
  })
  it('la tilda una corrida con runType competencia, aunque sea corta', () => {
    expect(hechas(progresoSemana(s, [{ ...run('2026-12-19', 6), runType: 'competencia' }], R))).toBe('0010')
  })
  it('o una que mida al menos el 80 % de la carrera; las demás siguen las reglas de siempre', () => {
    expect(hechas(progresoSemana(s, [run('2026-12-19', 8)], R))).toBe('0010')
    expect(hechas(progresoSemana(s, [run('2026-12-19', 7.9)], R))).toBe('0100')
    expect(hechas(progresoSemana(s, [run('2026-12-16', 5), run('2026-12-19', 10), run('2026-12-20', 12)], R))).toBe('0111')
  })
  it('sin corridas no se tilda; próxima sesión de la carrera', () => {
    const p = progresoSemana(s, [fuerza('2026-12-14'), run('2026-12-15', 5)], R)
    expect(hechas(p)).toBe('1100')
    expect(proximaSesion(p).proxima).toBe('Carrera 10K · sábado 19/12')
  })
})
