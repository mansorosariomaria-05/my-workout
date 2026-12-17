import { describe, it, expect } from 'vitest'
import { exercises } from '../data/exercises.js'
import {
  armarGrupos, parCompatible, puedeFormarPar, descansoPorDefecto, DESCANSO_PESADO, DESCANSO_LIVIANO, TEXTO_PAR,
} from './superseries.js'

const byId = Object.fromEntries(exercises.map(e => [e.id, e]))
const entradas = (...ids) => ids.map(id => ({ exerciseId: id }))
const forma = (grupos) => grupos.map(g => (g.tipo === 'par' ? `P${g.numero}:${g.indices.join('+')}` : `S:${g.indices[0]}`))

describe('parCompatible', () => {
  it('tren inferior + superior', () => {
    expect(parCompatible(byId.cua_01, byId.pec_03)).toBe(true) // sentadilla + flexiones
    expect(parCompatible(byId.glut_01, byId.esp_04)).toBe(true) // hip thrust + remo polea
  })
  it('empuje + tracción (los dos de tren superior)', () => {
    expect(parCompatible(byId.pec_03, byId.esp_04)).toBe(true)
  })
  it('dos de tren inferior, o dos de empuje: no', () => {
    expect(parCompatible(byId.cua_01, byId.glut_01)).toBe(false)
    expect(parCompatible(byId.pec_01, byId.hom_01)).toBe(false) // press de banca + press hombros
  })
  it('mismo patrón: no', () => {
    expect(parCompatible(byId.esp_04, byId.esp_06)).toBe(false)
  })
  it('dos con cargaEspaldaBaja: no (aunque sean inferior + superior)', () => {
    expect(parCompatible(byId.isq_01, byId.esp_02)).toBe(false)
    expect(parCompatible(byId.isq_01, byId.esp_06)).toBe(true)
  })
  it('core, pliometría y movilidad nunca forman par', () => {
    const core = exercises.find(e => e.id === 'cor_01')
    const salto = exercises.find(e => e.pattern === 'salto')
    const mov = exercises.find(e => e.pattern === 'movilidad')
    for (const e of [core, salto, mov]) {
      expect(puedeFormarPar(e), e.id).toBe(false)
      expect(parCompatible(e, byId.pec_03)).toBe(false)
      expect(parCompatible(byId.pec_03, e)).toBe(false)
    }
    expect(puedeFormarPar(null)).toBe(false)
    expect(puedeFormarPar({ id: 'custom_1', level: 'C' })).toBe(false)
  })
})

describe('armarGrupos', () => {
  it('pares con las posiciones 1+2, 3+4, 5+6', () => {
    const g = armarGrupos(entradas('cua_01', 'pec_03', 'glut_01', 'esp_04', 'isq_08', 'hom_03'))
    expect(forma(g)).toEqual(['P1:0+1', 'P2:2+3', 'P3:4+5']) // nordic curl + vuelo posterior: inferior + superior
    expect(g[0]).toEqual({ tipo: 'par', numero: 1, indices: [0, 1] })
    expect(g[1]).toEqual({ tipo: 'par', numero: 2, indices: [2, 3] })
  })
  it('un par que no es compatible queda suelto y se sigue con el siguiente', () => {
    const g = armarGrupos(entradas('cua_01', 'glut_01', 'pec_03', 'esp_04'))
    expect(forma(g)).toEqual(['S:0', 'S:1', 'P1:2+3'])
  })
  it('cantidad impar: el último va suelto', () => {
    expect(forma(armarGrupos(entradas('cua_01', 'pec_03', 'glut_01')))).toEqual(['P1:0+1', 'S:2'])
  })
  it('core al final, suelto; ejercicios propios, sueltos', () => {
    expect(forma(armarGrupos(entradas('cua_01', 'pec_03', 'cor_01')))).toEqual(['P1:0+1', 'S:2'])
    expect(forma(armarGrupos([{ exerciseId: 'custom_1' }, { exerciseId: 'pec_03' }]))).toEqual(['S:0', 'S:1'])
  })
  it('se recalcula con la lista: reordenar, quitar o agregar cambia los pares', () => {
    expect(forma(armarGrupos(entradas('cua_01', 'glut_01', 'pec_03')))).toEqual(['S:0', 'S:1', 'S:2'])
    expect(forma(armarGrupos(entradas('cua_01', 'pec_03', 'glut_01')))).toEqual(['P1:0+1', 'S:2'])
    expect(forma(armarGrupos(entradas('cua_01', 'pec_03', 'glut_01', 'esp_04')))).toEqual(['P1:0+1', 'P2:2+3'])
    expect(armarGrupos([])).toEqual([])
    expect(armarGrupos(undefined)).toEqual([])
  })
  it('texto del par sin términos técnicos', () => {
    expect(TEXTO_PAR).toBe('Hacé una serie de cada uno y después descansá')
    expect(TEXTO_PAR.toLowerCase()).not.toContain('superserie')
  })
})

describe('descansoPorDefecto', () => {
  it('suelto: 120 s si es A o B; 75 s si es C o D', () => {
    const lista = entradas('cua_01', 'glut_01', 'glut_07', 'cor_01') // A, A, C, D
    const g = armarGrupos(lista)
    expect(forma(g)).toEqual(['S:0', 'S:1', 'S:2', 'S:3'])
    expect([0, 1, 2, 3].map(i => descansoPorDefecto(i, g, lista))).toEqual([DESCANSO_PESADO, DESCANSO_PESADO, DESCANSO_LIVIANO, DESCANSO_LIVIANO])
    expect(DESCANSO_PESADO).toBe(120)
    expect(DESCANSO_LIVIANO).toBe(75)
  })
  it('par: el primero sin timer; el segundo 120 s si alguno es A o B, 75 s si no', () => {
    const pesado = entradas('cua_01', 'pec_03') // A + B
    const g1 = armarGrupos(pesado)
    expect(descansoPorDefecto(0, g1, pesado)).toBeNull()
    expect(descansoPorDefecto(1, g1, pesado)).toBe(120)
    const mixto = entradas('glut_07', 'pec_01') // C + A
    const g3 = armarGrupos(mixto)
    expect(descansoPorDefecto(0, g3, mixto)).toBeNull()
    expect(descansoPorDefecto(1, g3, mixto)).toBe(120)
    const liviano = entradas('glut_07', 'esp_07') // C (puente de glúteo) + C (face pull)
    const g2 = armarGrupos(liviano)
    expect(g2[0].tipo).toBe('par')
    expect(descansoPorDefecto(0, g2, liviano)).toBeNull()
    expect(descansoPorDefecto(1, g2, liviano)).toBe(75)
  })
  it('ejercicio fuera del catálogo: usa su propio nivel o cuenta como C', () => {
    const lista = [{ exerciseId: 'custom_1', level: 'B' }, { exerciseId: 'custom_2' }]
    const g = armarGrupos(lista)
    expect(descansoPorDefecto(0, g, lista)).toBe(120)
    expect(descansoPorDefecto(1, g, lista)).toBe(75)
  })
})
