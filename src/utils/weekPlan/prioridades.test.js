// Prioridades de pecho y abdomen: antes dejaban semanas sin plan o con un día menos (Fase 3, etapa 1).
import { describe, it, expect } from 'vitest'
import { armarSemanaPlan } from './semanasPlan.js'
import { respuestas, SEMANAS, LUNES, medir } from '../../../scripts/simular-semanas.mjs'

const armar = (gym, opciones) => armarSemanaPlan({ respuestas: respuestas(gym, opciones), lunes: LUNES })
const problemas = (gym, opciones) => {
  const m = medir(armar(gym, opciones), { gym, prioridades: opciones.prioridades })
  return [
    ...(m.perdidos ? ['pierde días'] : []), ...(m.sinPlan ? ['sin plan'] : []), ...(m.acortada ? ['acortada'] : []),
    ...(m.h4?.length ? ['H4'] : []), ...(Object.values(m.h5).includes(false) ? ['H5'] : []), ...m.duras,
  ]
}

describe('prioridad de pecho o abdomen', () => {
  it('lunes, miércoles y viernes: la semana completa, con la zona en 2 días no seguidos', () => {
    for (const zona of ['pecho', 'abdomen']) {
      expect(problemas(['lun', 'mie', 'vie'], { prioridades: [zona] }), zona).toEqual([])
    }
  })
  it('pecho con 2 días: no pierde el primero; va con hombros sin empuje para no pasar la tracción', () => {
    const gym = ['lun', 'jue']
    const m = medir(armar(gym, { prioridades: ['pecho'] }), { gym, prioridades: ['pecho'] })
    expect(m.focos).toEqual({ lun: 'FAP', jue: 'FB' })
    expect(m.h5).toEqual({ pecho: true })
    expect(m.traccion).toBeGreaterThanOrEqual(m.empuje)
    expect(m.h4).toEqual([])
  })
  it('FAP solo aparece con prioridad de pecho', () => {
    for (const prioridades of [[], ['hombros'], ['abdomen'], ['espalda', 'brazos']]) {
      for (const gym of SEMANAS.filter(g => g.length === 2)) {
        expect(Object.values(armar(gym, { prioridades }).semana.rutinas).map(r => r.foco)).not.toContain('FAP')
      }
    }
  })
  for (const prioridades of [['pecho'], ['abdomen'], ['pecho', 'abdomen'], ['gluteos', 'pecho'], ['piernas', 'abdomen'], ['pecho', 'hombros']]) {
    it(`ninguna de las 119 semanas queda sin plan ni pierde días: ${prioridades.join(' + ')}`, () => {
      const mal = SEMANAS.map(gym => [gym.join(' '), problemas(gym, { prioridades })]).filter(([, p]) => p.length)
      expect(mal).toEqual([])
    })
  }
  it('sesiones cortas, con running largo: tampoco (30 y 45 minutos)', () => {
    const mal = []
    for (const minutos of [30, 45]) for (const prioridades of [['pecho'], ['abdomen'], ['piernas', 'pecho'], ['brazos', 'abdomen']]) {
      for (const gym of SEMANAS.filter(g => !g.includes('sab') && g.length <= 4)) {
        const p = problemas(gym, { prioridades, minutos, largo: 'sab' })
        if (p.length) mal.push([minutos, prioridades.join('+'), gym.join(' '), p])
      }
    }
    expect(mal).toEqual([])
  })
  it('abdomen a 90 minutos: sus ejercicios llevan 4 series, como las otras zonas prioritarias', () => {
    const { semana } = armar(['lun', 'mie', 'vie'], { prioridades: ['abdomen'], minutos: 90 })
    const core = Object.values(semana.rutinas).flatMap(r => r.ids.filter(id => /^(abi|abs|obl|cor)_/.test(id)).map(id => r.series[id]))
    expect(core.length).toBeGreaterThan(0)
    expect(core.every(n => n === 4)).toBe(true)
  })
})
