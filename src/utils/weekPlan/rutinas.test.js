import { describe, it, expect } from 'vitest'
import { armarRutinaPlan, huecosPlantilla, cantidadPorMinutos, sinMejora, PLANTILLAS_PLAN } from './rutinas.js'
import { exercises } from '../../data/exercises.js'
import { isBasicEquip, hardRulesOk } from '../routineGenerator.js'
import { nombreSesion } from '../sessionName.js'
import { addDays } from '../weeks.js'

const ex = (id) => exercises.find(e => e.id === id)
const LUNES = '2026-12-14'
const PLANTILLAS = Object.keys(PLANTILLAS_PLAN)
const semanas = (n) => Array.from({ length: n }, (_, i) => addDays(LUNES, 7 * i))
// Cuántos ejercicios básicos de fuerza/pliometría admite un hueco (si es 1, se repite: hom_02, pec_04).
const candidatosBasicos = (plantilla, n) => {
  const h = PLANTILLAS_PLAN[plantilla].find(x => x.n === Number(n))
  return exercises.filter(e => h.patterns.includes(e.pattern) && e.tipo !== 'movilidad' && isBasicEquip(e.equip)).length
}
const arm = (o) => armarRutinaPlan({ lunes: LUNES, ...o })

// La rutina respeta la plantilla: cada id está en el hueco que dice `huecos`, en el orden de los huecos.
function respetaPlantilla(r, opts = {}) {
  const hs = huecosPlantilla(r.plantilla, opts)
  const orden = hs.filter(h => r.huecos[h.n]).map(h => r.huecos[h.n])
  expect(orden).toEqual(r.ids)
  hs.forEach(h => { if (r.huecos[h.n]) expect(h.patterns).toContain(ex(r.huecos[h.n]).pattern) })
}

describe('cantidad y plantillas', () => {
  it('minutos → ejercicios', () => {
    expect([30, 45, 60, 75, 90].map(cantidadPorMinutos)).toEqual([4, 5, 6, 7, 8])
    expect(cantidadPorMinutos(undefined)).toBe(6)
  })

  for (const plantilla of PLANTILLAS) {
    for (const [minutos, n] of [[30, 4], [60, 6], [90, 8]]) {
      it(`${plantilla} con ${n} ejercicios`, () => {
        const r = arm({ plantilla, minutos })
        expect(r.ids).toHaveLength(n)
        expect(new Set(r.ids).size).toBe(n)
        expect(r.principales).toHaveLength(2)
        r.principales.forEach(id => expect(r.ids).toContain(id))
        expect(r.plantilla).toBe(plantilla)
        respetaPlantilla(r)
      })
    }
  }

  it('los principales son los huecos (P)', () => {
    const r = arm({ plantilla: 'suave_espalda_hombros' })
    expect(r.principales).toEqual([r.huecos[1], r.huecos[3]])
    const c = arm({ plantilla: 'cadera_traccion' })
    expect(c.principales).toEqual([c.ids[0], c.ids[1]])
    expect(ex(c.ids[0]).pattern).toBe('empuje_cadera')
  })

  it('plantilla desconocida o sin lunes → null', () => {
    expect(arm({ plantilla: 'otra' })).toBeNull()
    expect(armarRutinaPlan({ plantilla: 'cadera_traccion' })).toBeNull()
  })
})

describe('saltos y running', () => {
  it('saltos solo en rodilla_empuje con saltos, y cuentan como un ejercicio', () => {
    const r = arm({ plantilla: 'rodilla_empuje', saltos: true, minutos: 30 })
    expect(r.ids).toHaveLength(4)
    expect(ex(r.ids[0]).tipo).toBe('pliometria')
    expect(ex(r.ids[0]).pattern).toBe('salto')
    expect(r.ids.slice(1).every(id => ex(id).tipo === 'fuerza')).toBe(true)
    for (const plantilla of PLANTILLAS) {
      const sin = arm({ plantilla, saltos: plantilla !== 'rodilla_empuje', minutos: 90 })
      expect(sin.ids.some(id => ex(id).pattern === 'salto')).toBe(false)
    }
  })

  it('con running, en las fuertes gemelos va antes que el hueco 5', () => {
    const c = arm({ plantilla: 'cadera_traccion', semanaConRunning: true })
    expect(ex(c.ids[4]).pattern).toBe('gemelos')
    expect(['bisagra', 'curl_femoral']).toContain(ex(c.ids[5]).pattern)
    const sinRun = arm({ plantilla: 'cadera_traccion' })
    expect(ex(sinRun.ids[5]).pattern).toBe('gemelos')

    const r = arm({ plantilla: 'rodilla_empuje', saltos: true, minutos: 90 })
    expect(r.ids.map(id => ex(id).pattern).slice(5, 7)).toEqual(['gemelos', 'curl_femoral'])
    expect(huecosPlantilla('rodilla_empuje', { saltos: true }).map(h => h.n)).toEqual([0, 1, 2, 3, 4, 6, 5, 7, 8])
    expect(huecosPlantilla('suave_pecho_brazos', { semanaConRunning: true }).map(h => h.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })
})

describe('filtros', () => {
  const todas = []
  for (const lunes of semanas(12)) for (const plantilla of PLANTILLAS) {
    todas.push(armarRutinaPlan({ plantilla, lunes, saltos: true, minutos: 90 }))
  }

  it('siempre Solo básico sin conMaquinas', () => {
    todas.forEach(r => r.ids.forEach(id => expect(isBasicEquip(ex(id).equip)).toBe(true)))
  })

  it('pliometría solo en el hueco 0 y movilidad nunca', () => {
    todas.forEach(r => r.ids.forEach((id, i) => {
      expect(ex(id).tipo).not.toBe('movilidad')
      if (ex(id).tipo === 'pliometria') { expect(i).toBe(0); expect(r.huecos[0]).toBe(id) }
    }))
  })

  it('evitarEspalda saca los cargaLumbar, también con máquinas', () => {
    for (const lunes of semanas(20)) for (const plantilla of PLANTILLAS) {
      const r = armarRutinaPlan({ plantilla, lunes, minutos: 90, conMaquinas: true, evitarEspalda: true })
      r.ids.forEach(id => expect(ex(id).cargaLumbar).toBeFalsy())
    }
    const algunaVez = semanas(20).some(lunes => PLANTILLAS.some(plantilla =>
      armarRutinaPlan({ plantilla, lunes, minutos: 90, conMaquinas: true }).ids.some(id => ex(id).cargaLumbar)))
    expect(algunaVez).toBe(true)
  })

  it('neverIds se excluyen (también un principal)', () => {
    expect(arm({ plantilla: 'cadera_traccion' }).principales[0]).toBe('glut_01')
    const r = arm({ plantilla: 'cadera_traccion', neverIds: ['glut_01', 'gem_06', 'esp_05'] })
    expect(r.ids).not.toContain('glut_01')
    expect(r.ids).not.toContain('gem_06')
    expect(r.ids).not.toContain('esp_05')
    expect(r.principales[0]).toBe('glut_02')
  })

  it('nunca dos cargaEspaldaBaja seguidos (ni otras reglas duras)', () => {
    for (const lunes of semanas(30)) for (const plantilla of PLANTILLAS) for (const conMaquinas of [false, true]) {
      const r = armarRutinaPlan({ plantilla, lunes, saltos: true, minutos: 90, conMaquinas })
      for (let i = 1; i < r.ids.length; i++) expect(hardRulesOk(ex(r.ids[i]), ex(r.ids[i - 1]))).toBe(true)
    }
  })
})

// 4 sesiones de un ejercicio desde `desde`, con el peso/reps de cada una.
const sesiones = (id, desde, marcas) => marcas.map(([w, r], i) => ({
  type: 'fuerza', date: addDays(desde, 2 + i * 7),
  exercises: [{ exerciseId: id, sets: [{ weight: w, reps: r }, { weight: w, reps: r }, { weight: w, reps: r }] }],
}))

describe('principales fijos por bloque', () => {
  const bloque = { inicio: LUNES, principales: { cadera_traccion: ['glut_02', 'esp_06'] } }

  it('sin bloque: elige y arma el bloque con inicio = lunes', () => {
    const r = arm({ plantilla: 'cadera_traccion' })
    expect(r.bloque).toMatchObject({ inicio: LUNES, principales: { cadera_traccion: ['glut_01', 'esp_05'] } })
  })

  it('dentro de las 6 semanas se mantienen los del bloque', () => {
    for (const lunes of semanas(6)) {
      const r = armarRutinaPlan({ plantilla: 'cadera_traccion', lunes, bloque })
      expect(r.principales).toEqual(['glut_02', 'esp_06'])
      expect(r.bloque.inicio).toBe(LUNES)
    }
  })

  it('a las 6 semanas cambian por otro del mismo hueco y el bloque empieza de nuevo', () => {
    const lunes = addDays(LUNES, 42)
    const r = armarRutinaPlan({ plantilla: 'cadera_traccion', lunes, bloque })
    expect(r.principales).toEqual(['glut_01', 'esp_05'])
    expect(r.bloque.inicio).toBe(lunes)
    expect(r.bloque.inicios.cadera_traccion).toBe(lunes)
    // Desde el bloque nuevo, se mantienen.
    const sig = armarRutinaPlan({ plantilla: 'cadera_traccion', lunes: addDays(lunes, 7), bloque: r.bloque })
    expect(sig.principales).toEqual(['glut_01', 'esp_05'])
  })

  it('el principal nuevo: A antes que B, después más historial, después id', () => {
    const b = { inicio: addDays(LUNES, -42), principales: { cadera_traccion: ['glut_01', 'esp_05'] } }
    // glut_01 vencido: el único A es el mismo, así que pasa al B (glut_02).
    const r = arm({ plantilla: 'cadera_traccion', bloque: b })
    expect(r.principales[0]).toBe('glut_02')
    // Tracción: esp_06 (B) es el único otro básico.
    expect(r.principales[1]).toBe('esp_06')
    // Rodilla: entre los B de cuádriceps gana el de más historial.
    const workouts = sesiones('cua_05', addDays(LUNES, -30), [[10, 10], [12, 10]])
    expect(arm({ plantilla: 'rodilla_empuje' }).principales[0]).toBe('cua_03')
    expect(arm({ plantilla: 'rodilla_empuje', workouts }).principales[0]).toBe('cua_05')
  })

  it('3 sesiones sin mejora cambian el principal; con mejora se mantiene', () => {
    const lunes = addDays(LUNES, 35)
    const estancado = sesiones('glut_02', LUNES, [[20, 10], [20, 10], [20, 9], [20, 9]])
    expect(sinMejora(estancado, 'glut_02', LUNES, lunes)).toBe(true)
    const r = armarRutinaPlan({ plantilla: 'cadera_traccion', lunes, bloque, workouts: estancado })
    expect(r.principales).toEqual(['glut_01', 'esp_06'])
    expect(r.bloque.inicio).toBe(lunes)

    const mejora = sesiones('glut_02', LUNES, [[20, 10], [20, 10], [22, 8], [22, 8]])
    expect(sinMejora(mejora, 'glut_02', LUNES, lunes)).toBe(false)
    expect(armarRutinaPlan({ plantilla: 'cadera_traccion', lunes, bloque, workouts: mejora }).principales).toEqual(['glut_02', 'esp_06'])
    const masReps = sesiones('glut_02', LUNES, [[20, 10], [20, 10], [20, 10], [20, 11]])
    expect(sinMejora(masReps, 'glut_02', LUNES, lunes)).toBe(false)
    // Con menos de 4 sesiones en el bloque no hay datos para cambiar.
    expect(sinMejora(estancado.slice(1), 'glut_02', LUNES, lunes)).toBe(false)
  })

  it('un principal que ya no cumple los filtros se cambia', () => {
    const r = arm({ plantilla: 'cadera_traccion', bloque, neverIds: ['glut_02'] })
    expect(r.principales).toEqual(['glut_01', 'esp_06'])
    const conBarra = { inicio: LUNES, principales: { rodilla_empuje: ['cua_01', 'pec_02'] } }
    expect(arm({ plantilla: 'rodilla_empuje', bloque: conBarra }).principales[0]).not.toBe('cua_01')
  })

  it('el bloque guarda las otras plantillas', () => {
    const b = { inicio: LUNES, principales: { ...bloque.principales, rodilla_empuje: ['cua_04', 'pec_02'] } }
    const r = arm({ plantilla: 'rodilla_empuje', bloque: b })
    expect(r.principales).toEqual(['cua_04', 'pec_02'])
    expect(r.bloque.principales.cadera_traccion).toEqual(['glut_02', 'esp_06'])
  })
})

describe('accesorios', () => {
  it('mismo lunes y mismos datos → mismo resultado', () => {
    for (const plantilla of PLANTILLAS) {
      expect(arm({ plantilla, saltos: true, minutos: 90 })).toEqual(arm({ plantilla, saltos: true, minutos: 90 }))
    }
  })

  it('cambian de una semana a la siguiente y no repiten el del mismo hueco', () => {
    for (const plantilla of PLANTILLAS) {
      let anterior = null
      for (const lunes of semanas(8)) {
        const r = armarRutinaPlan({ plantilla, lunes, saltos: true, minutos: 90, semanaAnterior: anterior })
        if (anterior) {
          expect(r.principales).toEqual(anterior.principales)
          for (const [n, id] of Object.entries(r.huecos)) {
            if (!r.principales.includes(id) && candidatosBasicos(plantilla, n) > 1) expect(anterior.huecos[n]).not.toBe(id)
          }
        }
        anterior = r
      }
    }
  })

  it('sin semanaAnterior también rotan', () => {
    const a = arm({ plantilla: 'suave_pecho_brazos', minutos: 90 })
    const b = armarRutinaPlan({ plantilla: 'suave_pecho_brazos', minutos: 90, lunes: addDays(LUNES, 7) })
    expect(b.ids).not.toEqual(a.ids)
    expect(b.principales).toEqual(a.principales)
  })

  it('con máquinas cambian solo los accesorios, prefiriendo equipo no básico', () => {
    for (const plantilla of PLANTILLAS) {
      const base = arm({ plantilla, saltos: true, minutos: 90 })
      const maq = arm({ plantilla, saltos: true, minutos: 90, conMaquinas: true })
      expect(maq.principales).toEqual(base.principales)
      if (base.huecos[0]) expect(maq.huecos[0]).toBe(base.huecos[0])
      expect(maq.ids).not.toEqual(base.ids)
      const accesorios = maq.ids.filter(id => !maq.principales.includes(id) && ex(id).tipo === 'fuerza')
      expect(accesorios.some(id => !isBasicEquip(ex(id).equip))).toBe(true)
    }
    // Gemelos: hay máquinas, así que no sale uno básico.
    const c = arm({ plantilla: 'cadera_traccion', conMaquinas: true })
    expect(isBasicEquip(ex(c.huecos[6]).equip)).toBe(false)
    // Elevación lateral: solo hay uno (básico), sale igual.
    expect(arm({ plantilla: 'suave_espalda_hombros', minutos: 90, conMaquinas: true }).huecos[7]).toBe('hom_02')
  })
})

describe('versión corta y nombre', () => {
  it('corta: los dos primeros pares (más los saltos)', () => {
    for (const plantilla of PLANTILLAS) {
      const larga = arm({ plantilla, minutos: 90 })
      const corta = arm({ plantilla, minutos: 90, corta: true })
      expect(corta.ids).toEqual(larga.ids.slice(0, 4))
    }
    const r = arm({ plantilla: 'rodilla_empuje', saltos: true, corta: true })
    expect(r.ids).toHaveLength(5)
    expect(ex(r.ids[0]).pattern).toBe('salto')
  })

  it('nombre = nombreSesion de los elegidos con 3 series', () => {
    for (const plantilla of PLANTILLAS) {
      const r = arm({ plantilla })
      expect(r.nombre).toBe(nombreSesion(r.ids.map(id => ({ muscle: ex(id).muscle, sets: [{}, {}, {}] }))))
    }
    expect(arm({ plantilla: 'cadera_traccion' }).nombre).toBe('Glúteos y Espalda')
  })
})

describe('biblioteca real: piernas completas en las dos sesiones fuertes', () => {
  it('con 6 ejercicios, cadera_traccion + rodilla_empuje tienen glúteos, cuádriceps, isquios y gemelos', () => {
    for (const lunes of semanas(26)) for (const running of [false, true]) for (const evitarEspalda of [false, true]) {
      const musculos = new Set()
      for (const plantilla of ['cadera_traccion', 'rodilla_empuje']) {
        const r = armarRutinaPlan({ plantilla, lunes, minutos: 60, saltos: running, semanaConRunning: running, evitarEspalda })
        r.ids.forEach(id => musculos.add(ex(id).muscle))
      }
      for (const m of ['Glúteos', 'Cuádriceps', 'Isquios', 'Gemelos']) expect(musculos.has(m)).toBe(true)
    }
  })
})
