import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  EXERCISE_ALIASES, EXERCISE_NOMBRES_ANTERIORES, MUSCLE_GROUPS, coincideNombre, exercises, indicePorNombre, nombreActual,
} from './exercises.js'
import { EXERCISE_METADATA, MUSCULOS } from './exerciseMetadata.js'
import { EXERCISE_SOURCES } from './exerciseSources.js'
import {
  ACCIONES, APOYOS, CARGAS, CONFIANZAS, ELEMENTOS_EQUIPO, ESTADOS_CLASIFICACION, ESTADOS_LISTA, FAMILIAS, LADOS, PATRONES_ANATOMICOS, REGIONES,
  VIAS_PROGRESION, alternativasDe, clasificarEjercicio, estadoLista, faltantesDe, mismaFamilia, patronesCompatibles,
  problemasAlternativa, regionesDePrincipales, sePuedeHacerCon,
} from '../utils/exerciseModel.js'
import { PATTERN_REGION } from '../utils/routineGenerator.js'
import { ABAJO, ARRIBA } from '../utils/weekPlan/musculos.js'
import { normalizeExerciseEntry, normalizeInProgress, normalizeRoutine } from '../utils/exerciseAliases.js'
import { getExerciseUnit } from '../utils/exerciseUnit.js'
import { resolveExerciseTipo } from '../utils/exerciseTipo.js'
import { exerciseRef, groupExercises } from '../utils/progressStats.js'
import { calcularFase1, diferencias } from './__fixtures__/escenariosFase1.js'

const fase1 = JSON.parse(readFileSync(new URL('./__fixtures__/fase1.json', import.meta.url), 'utf8'))
const filas = exercises.map(e => [e.id, e, EXERCISE_METADATA[e.id]])
const entrenables = filas.filter(([, e]) => e.tipo !== 'movilidad')
const NIVELES = ['baja', 'media', 'alta']

// Músculo en pantalla que no coincide con los principales del modelo. Los tres primeros se corrigen en la Fase 3.
const DISCREPANCIAS_DE_GRUPO = ['abd_02', 'adu_04', 'gem_06', 'cor_05'].sort()

// Renombres de la Fase 2: id → [nombre en la Fase 1, nombre actual].
const RENOMBRES = {
  isq_01: ['Peso Muerto', 'Peso muerto convencional'],
  isq_03: ['Sentadilla punta pies elevados', 'Sentadilla con puntas sobre disco'],
  cua_06: ['Sentadilla talones elevados', 'Sentadilla con talones sobre disco'],
  glut_reverse_frog: ['Reverse Frog', 'Reverse frog en banco'],
  glut_abd_pausa: ['Abducción con pausa', 'Plancha lateral en banco con abducción'],
  tri_04: ['Tríceps banda elástica', 'Extensión de tríceps con banda hacia abajo'],
  abs_02: ['Plancha con flexión', 'Plancha arriba-abajo'],
  abd_02: ['Abducción piernas tobilleras', 'Apertura y cierre de piernas con tobilleras'],
  glut_patada_lateral: ['Patada lateral con tobillera', 'Patada lateral con tobillera (de pie o de costado)'],
  abi_04: ['Scissors Abs', 'Tijeras (frontal o cruzada)'],
}

// Ejecuciones ya confirmadas: no pueden volver a quedar pendientes.
const RESUELTOS = [
  'glut_reverse_frog', 'isq_03', 'cua_06', 'glut_abd_pausa', 'tri_04', 'abs_02', 'abs_05', 'isq_01', 'abd_02',
  'glut_patada_lateral', 'glut_10', 'hom_01', 'hom_03', 'hom_05', 'tri_02', 'glut_08', 'abi_04', 'cor_04', 'mov_01',
  'obl_02',
]

describe('metadatos: cobertura e integridad', () => {
  it('hay 110 ejercicios (92 de fuerza, 7 de pliometría, 11 de movilidad) y todos tienen metadatos, sin sobrantes', () => {
    const cuenta = (t) => exercises.filter(e => e.tipo === t).length
    expect([exercises.length, cuenta('fuerza'), cuenta('pliometria'), cuenta('movilidad')]).toEqual([110, 92, 7, 11])
    expect(new Set(exercises.map(e => e.id)).size).toBe(110)
    expect(Object.keys(EXERCISE_METADATA).sort()).toEqual(exercises.map(e => e.id).sort())
  })

  it('los músculos del modelo apuntan a categorías que existen', () => {
    for (const m of Object.values(MUSCULOS)) expect(MUSCLE_GROUPS).toEqual(expect.arrayContaining(m.grupos))
  })

  it.each(entrenables)('%s: papeles, niveles y columna válidos, sin músculos repetidos', (_, e, m) => {
    const todos = [...m.principales, ...m.secundarios, ...m.estabilizadores]
    expect(m.principales.length).toBeGreaterThan(0)
    expect(new Set(todos).size).toBe(todos.length)
    for (const x of todos) expect(MUSCULOS).toHaveProperty(x)
    for (const k of ['tecnica', 'estabilidad', 'exigencia']) expect(NIVELES).toContain(m[k])
    for (const k of ['cargaExterna', 'demandaLumbar', 'tronco']) expect(['ninguna', ...NIVELES]).toContain(m.columna[k])
    expect(['evidencia', 'heuristica']).toContain(m.columna.base)
    expect(['multiarticular', 'monoarticular', 'estabilizacion']).toContain(m.mecanica)
    expect(LADOS).toContain(m.lado)
    expect(APOYOS).toContain(m.apoyo)
    expect(m.acciones.length).toBeGreaterThan(0)
    for (const a of m.acciones) expect(ACCIONES).toContain(a)
    expect(m.movilidad).toBeUndefined()
  })

  it.each(filas)('%s: familia, equipo, fuentes y confianza válidos', (_, e, m) => {
    expect(FAMILIAS).toContain(m.familia)
    expect(m.equipo.length).toBeGreaterThan(0)
    for (const opcion of m.equipo) {
      expect(opcion.length).toBeGreaterThan(0)
      for (const x of opcion) expect(ELEMENTOS_EQUIPO).toHaveProperty(x)
    }
    expect(CONFIANZAS).toContain(m.confianza)
    const relaciones = m.evidencia.map(([fuente, relacion]) => {
      expect(EXERCISE_SOURCES).toHaveProperty(fuente)
      return relacion
    })
    for (const r of relaciones) expect(['directa', 'variante', 'anatomia']).toContain(r)
    expect(relaciones).toContain('anatomia')
    if (m.confianza === 'alto') expect(relaciones).toContain('directa')
    if (m.confianza === 'heuristica') expect(relaciones).not.toContain('directa')
    if (m.confianza === 'pendiente') expect(m.decision).toBeTruthy()
    expect(!!m.opciones).toBe(m.ejecucion === 'variable')
    if (m.apoyo === 'variable') expect(m.opciones.length).toBeGreaterThan(1)
  })

  it('los vocabularios no repiten valores ni tienen valores sin usar (salvo "sin_definir")', () => {
    const usados = (f) => new Set(filas.flatMap(([, , m]) => m[f] ?? []))
    for (const [lista, campo] of [[ACCIONES, 'acciones'], [APOYOS, 'apoyo'], [FAMILIAS, 'familia']]) {
      expect(new Set(lista).size).toBe(lista.length)
      expect(lista.filter(x => x !== 'sin_definir' && !usados(campo).has(x))).toEqual([])
    }
  })

  it('cada fuente dice qué se leyó y tiene un enlace; los estudios, PMID', () => {
    for (const f of Object.values(EXERCISE_SOURCES)) {
      expect(['texto', 'resumen', 'extracto']).toContain(f.acceso)
      expect(f.enlace).toMatch(/^https:\/\//)
      expect(f.hallazgo).toBeTruthy()
      if (f.tipo === 'estudio') {
        expect(f.enlace).toBe(`https://pubmed.ncbi.nlm.nih.gov/${f.pmid}/`)
        expect(f.acceso).toBe('resumen')
      }
    }
  })
})

describe('coherencia con el catálogo', () => {
  it.each(filas)('%s: la región del patrón anatómico coincide con la del motor', (_, e, m) => {
    expect(PATRONES_ANATOMICOS).toHaveProperty(m.patron)
    expect(PATRONES_ANATOMICOS[m.patron]).toBe(e.id === 'gem_01' ? 'inferior' : PATTERN_REGION[e.pattern])
  })

  it('el músculo de pantalla está entre los principales, salvo los casos informados', () => {
    const distintos = entrenables.filter(([, e, m]) => !m.principales.some(x => MUSCULOS[x].grupos.includes(e.muscle))).map(([id]) => id)
    expect(distintos.sort()).toEqual(DISCREPANCIAS_DE_GRUPO)
  })

  it('el curl femoral es flexión de rodilla aunque el motor lo agrupe con la cadera', () => {
    for (const [, , m] of filas.filter(([, e]) => e.pattern === 'curl_femoral')) expect(m.patron).toBe('flexion_rodilla')
  })

  it('fuerza, pliometría y movilidad no se mezclan', () => {
    for (const [, e, m] of filas) {
      expect(m.patron === 'movilidad').toBe(e.tipo === 'movilidad')
      expect(!!m.movilidad).toBe(e.tipo === 'movilidad')
      if (e.tipo === 'pliometria') expect(m.patron).toMatch(/^salto_/)
      if (e.tipo === 'movilidad') {
        expect(m.principales).toBeUndefined()
        for (const x of m.movilidad.estira) expect(MUSCULOS).toHaveProperty(x)
      }
    }
  })

  it('los alias llevan a un ejercicio del catálogo y toda alternativa tiene nombre', () => {
    const ids = new Set(exercises.map(e => e.id))
    for (const [viejo, nuevo] of Object.entries(EXERCISE_ALIASES)) {
      expect(ids.has(viejo)).toBe(false)
      expect(ids.has(nuevo)).toBe(true)
      expect(clasificarEjercicio({ id: viejo })).toMatchObject({ id: nuevo, origen: 'alias' })
    }
    for (const e of exercises) expect(e.alt?.trim()).toBeTruthy()
  })
})

describe('atributos para las fases siguientes', () => {
  // Sin una alternativa coherente en el catálogo. Informado en el inventario.
  const SIN_ALTERNATIVA = ['gem_01', 'gem_06', 'cor_03', 'cor_05', 'mov_07', 'mov_10', 'mov_11']

  it.each(filas)('%s: region válida y coherente con los principales', (_, e, m) => {
    expect(REGIONES).toContain(m.region)
    expect(m.region === 'movilidad').toBe(e.tipo === 'movilidad')
    if (m.region === 'cuerpo_completo') {
      const todos = { principales: [...m.principales, ...m.secundarios, ...m.estabilizadores] }
      expect(regionesDePrincipales(todos).sort()).toEqual(['core', 'inferior', 'superior'])
    } else if (m.region !== 'movilidad') expect(regionesDePrincipales(m)).toContain(m.region)
  })

  it('region coincide con ABAJO y ARRIBA del motor en todos los que el motor clasifica', () => {
    const delMotor = (e) => (ABAJO.includes(e.muscle) ? 'inferior' : ARRIBA.includes(e.muscle) ? 'superior' : null)
    const clasificados = entrenables.filter(([, e]) => delMotor(e))
    expect(clasificados.length).toBeGreaterThan(70)
    expect(clasificados.filter(([, e, m]) => m.region !== delMotor(e)).map(([id]) => id)).toEqual([])
    const resto = entrenables.filter(([, e]) => !delMotor(e))
    expect(resto.filter(([, , m]) => m.region !== 'core').map(([id]) => id)).toEqual(['cor_05'])
  })

  it.each(filas)('%s: porLado coherente con lado', (_, e, m) => {
    expect(typeof m.porLado).toBe('boolean')
    if (['unilateral', 'asimetrico', 'variable'].includes(m.lado)) expect(m.porLado).toBe(true)
    if (m.lado === 'bilateral') expect(m.porLado).toBe(false)
    if (m.lado === 'alternado' || m.movilidad) expect(m.porLado).toBe(e.unilateral)
    if (e.unilateral) expect(m.porLado).toBe(true)
    if (/por lado/.test(e.name)) expect(m.porLado).toBe(true)
  })

  it.each(filas)('%s: progresion válida y coherente con unit y equipo', (_, e, m) => {
    const { vias, carga, base } = m.progresion
    expect(vias.length).toBeGreaterThan(0)
    expect(new Set(vias).size).toBe(vias.length)
    for (const v of vias) expect(VIAS_PROGRESION).toContain(v)
    expect(CARGAS).toContain(carga)
    expect(base).toBe('heuristica')
    if (e.unit === 'secs') {
      expect(vias[0]).toBe('tiempo')
      expect(vias).not.toContain('repeticiones')
    } else {
      expect(vias).toContain('repeticiones')
      expect(vias).not.toContain('tiempo')
    }
    const ELEMENTOS = {
      barra: ['barra_discos', 'barra_z', 'landmine'], mancuerna: ['mancuernas'], kettlebell: ['kettlebell'],
      maquina_polea: ['maquina', 'polea'], banda: ['banda'], tobillera: ['tobilleras'],
    }
    if (ELEMENTOS[carga]) {
      expect(vias).toContain('carga')
      expect(m.equipo.flat().some(x => ELEMENTOS[carga].includes(x))).toBe(true)
    }
    if (carga === 'sin_carga') expect(vias).not.toContain('carga')
    if (e.tipo !== 'fuerza') expect(carga).toBe('sin_carga')
    if (m.porLado) expect(vias.includes('unilateral') && m.lado !== 'asimetrico').toBe(false)
  })

  it.each(filas)('%s: alternativas del catálogo, distintas, del mismo tipo, con un principal en común y patrón compatible', (id, e, m) => {
    expect(new Set(m.alternativasIds).size).toBe(m.alternativasIds.length)
    expect(m.alternativasIds.length).toBeLessThanOrEqual(3)
    expect(m.alternativasIds.length === 0).toBe(SIN_ALTERNATIVA.includes(id))
    for (const alt of m.alternativasIds) {
      expect(EXERCISE_METADATA).toHaveProperty(alt)
      expect([alt, problemasAlternativa(id, alt)]).toEqual([alt, []])
    }
  })

  it('los que no tienen alternativa es porque ningún ejercicio del catálogo cumple las condiciones', () => {
    for (const id of SIN_ALTERNATIVA) {
      expect([id, exercises.filter(e => e.id !== id && !problemasAlternativa(id, e.id).length).map(e => e.id)]).toEqual([id, []])
    }
  })

  it('problemasAlternativa dice por qué no sirve', () => {
    expect(problemasAlternativa('pec_01', 'pec_01')).toEqual(['mismo'])
    expect(problemasAlternativa('pli_01', 'gem_01')).toEqual(['tipo'])
    expect(problemasAlternativa('cor_05', 'cor_01')).toEqual(['musculo'])
    expect(problemasAlternativa('pec_01', 'cua_01')).toEqual(['musculo', 'patron'])
    expect(patronesCompatibles('traccion_horizontal', 'traccion_vertical')).toBe(true)
    expect(patronesCompatibles('sentadilla', 'bisagra_cadera')).toBe(false)
  })

  it('alternativasDe indica el cambio de equipo y de estabilidad', () => {
    expect(alternativasDe({ id: 'isq_06' })[0]).toEqual({ id: 'isq_04', cambiaEquipo: true, equipo: 'sin_maquina', estabilidad: 'mas' })
    expect(alternativasDe({ id: 'pec_01' }).map(a => a.equipo)).toEqual(['sin_equipo', 'sin_barra', 'sin_barra'])
    expect(alternativasDe({ id: 'cua_01' })[1]).toEqual({ id: 'cua_09', cambiaEquipo: true, equipo: 'sin_barra', estabilidad: 'menos' })
    expect(alternativasDe({ id: 'cua_04' })[0]).toEqual({ id: 'glut_06', cambiaEquipo: false, equipo: 'igual', estabilidad: 'igual' })
    expect(alternativasDe({ id: 'mov_01' })[0].estabilidad).toBeNull()
    expect(alternativasDe({ id: 'gem_06' })).toEqual([])
    expect(alternativasDe({ id: 'custom_1', muscle: 'Pecho' })).toEqual([])
  })
})

describe('clasificarEjercicio', () => {
  it('distingue completo, parcial y desconocido', () => {
    expect(clasificarEjercicio({ id: 'pec_01' })).toMatchObject({ estado: 'completo', muscle: 'Pecho', faltantes: [] })
    expect(clasificarEjercicio({ id: 'glut_08' })).toMatchObject({ estado: 'completo', datos: { ejecucion: 'variable' } })
    expect(clasificarEjercicio({ id: 'custom_9', name: 'Algo' }).estado).toBe('desconocido')
    expect(clasificarEjercicio(null).estado).toBe('desconocido')
    for (const e of exercises) expect(ESTADOS_CLASIFICACION).toContain(clasificarEjercicio(e).estado)
  })

  it('un ejercicio con una decisión abierta nunca figura como completo', () => {
    for (const [id, , m] of filas) if (m.decision) expect(clasificarEjercicio({ id }).estado).toBe('parcial')
    expect(filas.filter(([, , m]) => m.decision).map(([id]) => id)).toEqual([])
    expect(faltantesDe({ lado: 'bilateral', apoyo: 'de_pie', confianza: 'alto', decision: 'Algo por definir.' })).toEqual(['decision'])
  })

  it('los ejercicios resueltos ya no figuran como pendientes', () => {
    for (const id of RESUELTOS) {
      expect(clasificarEjercicio({ id })).toMatchObject({ id, estado: 'completo', faltantes: [] })
      expect(EXERCISE_METADATA[id].decision).toBeUndefined()
    }
    expect(filas.filter(([, , m]) => m.confianza === 'heuristica').map(([id]) => id).sort()).toEqual(['cor_04', 'mov_01'])
  })

  it('distingue "ninguno relevante" de "no se sabe" en las listas de músculos', () => {
    expect([estadoLista(['triceps']), estadoLista([]), estadoLista('sin_definir'), estadoLista(undefined)]).toEqual(['definido', 'ninguno', 'desconocido', 'desconocido'])
    expect(clasificarEjercicio({ id: 'cua_08' }).listas).toEqual({ principales: 'definido', secundarios: 'ninguno', estabilizadores: 'ninguno' })
    expect(clasificarEjercicio({ id: 'custom_1', muscle: 'Pecho' }).listas.secundarios).toBe('desconocido')
    expect(clasificarEjercicio({ id: 'mov_01' }).listas).toBeNull()
    expect(faltantesDe({ lado: 'bilateral' }, { secundarios: 'desconocido' })).toEqual(['secundarios'])
    for (const [id] of entrenables) for (const x of Object.values(clasificarEjercicio({ id }).listas)) expect(ESTADOS_LISTA).toContain(x)
  })

  it('a un ejercicio propio no le inventa nada, aunque se llame como uno del catálogo', () => {
    const propio = { id: 'custom_1', name: 'Hip Thrust', muscle: 'Glúteos', level: 'C', equip: '' }
    const c = clasificarEjercicio(propio)
    expect(c).toMatchObject({ estado: 'parcial', origen: 'fuera_de_catalogo', muscle: 'Glúteos', datos: null })
    expect(c.faltantes).toEqual(['musculos', 'patron', 'columna', 'equipo'])
    expect(sePuedeHacerCon(propio, ['barra_discos'])).toBeNull()
    expect(mismaFamilia(propio)).toEqual([])
  })

  it('una alternativa se reconoce por nombre exacto; si no está en el catálogo, queda parcial', () => {
    expect(clasificarEjercicio({ exerciseId: 'alt-0-1', name: 'Prensa', muscle: 'Cuádriceps' })).toMatchObject({ id: 'cua_02', origen: 'alternativa' })
    expect(clasificarEjercicio({ exerciseId: 'alt-0-1', name: 'Estocada sin peso', muscle: 'Glúteos' })).toMatchObject({ estado: 'parcial', datos: null })
  })

  it('no modifica los datos históricos ni cambia el músculo guardado', () => {
    const entrada = { exerciseId: 'glut_11', name: 'Nombre viejo', muscle: 'Glúteos', sets: [{ reps: 10, weight: 20 }] }
    const copia = structuredClone(entrada)
    Object.freeze(entrada); Object.freeze(entrada.sets)
    expect(clasificarEjercicio(entrada)).toMatchObject({ id: 'glut_02', muscle: 'Glúteos' })
    expect(entrada).toEqual(copia)
    expect(normalizeExerciseEntry(entrada)).not.toHaveProperty('principales')
  })

  it('equipo: varios elementos a la vez no es lo mismo que alternativas', () => {
    expect(sePuedeHacerCon({ id: 'pec_01' }, ['barra_discos'])).toBe(false)
    expect(sePuedeHacerCon({ id: 'pec_01' }, ['barra_discos', 'banco'])).toBe(true)
    expect(sePuedeHacerCon({ id: 'cor_02' }, ['polea'])).toBe(true)
    expect(sePuedeHacerCon({ id: 'cor_02' }, ['banda'])).toBe(true)
    expect(sePuedeHacerCon({ id: 'cor_01' }, [])).toBe(true)
  })

  it('agrupa las variantes por familia', () => {
    expect(mismaFamilia({ id: 'glut_01' }).sort()).toEqual(['glut_02', 'glut_07', 'isq_05'])
    expect(mismaFamilia({ id: 'abd_02' })).not.toContain('glut_patada_lateral')
    expect(mismaFamilia({ id: 'tri_04' })).toContain('tri_06')
  })
})

describe('nombres anteriores', () => {
  const renombres = Object.entries(RENOMBRES)

  it('el catálogo y la lista de nombres anteriores coinciden con los renombres acordados', () => {
    expect(EXERCISE_NOMBRES_ANTERIORES).toEqual(Object.fromEntries(renombres.map(([id, [viejo]]) => [id, [viejo]])))
    for (const [id, [, nuevo]] of renombres) expect(exercises.find(e => e.id === id).name).toBe(nuevo)
    const nombres = exercises.flatMap(e => [e.name, ...(EXERCISE_NOMBRES_ANTERIORES[e.id] ?? [])])
    expect(new Set(nombres.map(n => n.toLowerCase())).size).toBe(nombres.length)
  })

  it.each(renombres)('%s: "%s" sigue resolviendo al mismo ejercicio', (id, [viejo, nuevo]) => {
    const ex = exercises.find(e => e.id === id)
    const alternativa = { exerciseId: 'alt-0-1', name: viejo }
    expect(indicePorNombre(exercises).get(viejo)).toBe(ex)
    expect(nombreActual(viejo)).toBe(nuevo)
    expect(exerciseRef(alternativa).key).toBe(id)
    expect(getExerciseUnit(alternativa)).toBe(ex.unit)
    expect(resolveExerciseTipo(alternativa)).toBe(ex.tipo)
    expect(clasificarEjercicio(alternativa)).toMatchObject({ id, origen: 'alternativa' })
    expect(coincideNombre(ex, viejo) && coincideNombre(ex, nuevo)).toBe(true)
  })

  it('toda alternativa del catálogo que existía en la Fase 1 sigue llevando al mismo id', () => {
    const clave = (n) => n.toLowerCase()
    const antes = new Map(Object.values(fase1.catalogo).map(e => [clave(e.name), e.id]))
    const ahora = indicePorNombre(exercises, clave)
    for (const e of exercises) expect([e.id, ahora.get(clave(e.alt))?.id]).toEqual([e.id, antes.get(clave(e.alt))])
  })

  it('el historial con el nombre viejo y el nuevo se agrupa junto, y se lee con el nombre actual', () => {
    const w = (date, exerciseId, name) => ({ type: 'fuerza', date, exercises: [{ exerciseId, name, sets: [{ reps: 10, weight: 20 }] }] })
    const grupos = groupExercises([w('2026-12-10', 'tri_04', 'Extensión de tríceps con banda hacia abajo'), w('2026-12-03', 'alt-1-9', 'triceps  banda elastica'), w('2026-12-01', 'tri_04', 'Tríceps banda elástica')])
    expect([...grupos.keys()]).toEqual(['tri_04'])
    expect(grupos.get('tri_04').sessions).toHaveLength(3)

    const guardado = Object.freeze({ exerciseId: 'isq_01', name: 'Peso Muerto', sets: [] })
    expect(normalizeExerciseEntry(guardado).name).toBe('Peso muerto convencional')
    expect(guardado.name).toBe('Peso Muerto')
    expect(normalizeInProgress({ detail: { exercises: [guardado] } }).detail.exercises[0].name).toBe('Peso muerto convencional')
    expect(normalizeRoutine({ exercises: [{ id: 'abi_04', name: 'Scissors Abs' }] }).exercises[0].name).toBe('Tijeras (frontal o cruzada)')
  })

  it('un ejercicio propio con un nombre viejo no se renombra', () => {
    const propio = { exerciseId: 'custom_1', name: 'Reverse Frog', sets: [] }
    expect(normalizeExerciseEntry(propio)).toBe(propio)
    expect(clasificarEjercicio({ ...propio, muscle: 'Glúteos' }).datos).toBeNull()
  })
})

describe('el motor de la Fase 1 no cambia', () => {
  const ahora = calcularFase1()
  it('los 110 ejercicios conservan id, orden y todos sus campos; solo cambian los 10 nombres acordados', () => {
    expect(Object.keys(ahora.catalogo)).toEqual(Object.keys(fase1.catalogo))
    expect(diferencias(fase1.catalogo, ahora.catalogo).sort()).toEqual(
      Object.entries(RENOMBRES).map(([id, [viejo, nuevo]]) => `${id} › name: ${viejo} → ${nuevo}`).sort(),
    )
  })
  it('las semanas del plan son las mismas, día por día y ejercicio por ejercicio, en escenarios distintos', () => {
    expect(diferencias(fase1.semanas, ahora.semanas)).toEqual([])
    expect(new Set(Object.values(fase1.semanas).map(s => JSON.stringify(s))).size).toBe(Object.keys(fase1.semanas).length)
  })
  it('el generador elige lo mismo, y evitar peso en la espalda sigue sacando la sentadilla libre', () => {
    expect(diferencias(fase1.rutinas, ahora.rutinas)).toEqual([])
    expect(ahora.rutinas['piernas · Gym completo']).toContain('cua_01')
    expect(ahora.rutinas['piernas · evita peso en la espalda']).not.toContain('cua_01')
  })
  it('la progresión aconseja lo mismo para cada ejercicio', () => {
    expect(Object.keys(fase1.progresion)).toHaveLength(110)
    expect(diferencias(fase1.progresion, ahora.progresion)).toEqual([])
  })

  it('si algo cambia, dice qué semana, qué día y qué ejercicio', () => {
    const otra = structuredClone(fase1.semanas)
    const original = otra['2 días'].jue.rutina.ids[1]
    otra['2 días'].jue.rutina.ids[1] = 'cua_01'
    expect(diferencias(fase1.semanas, otra)).toEqual([`2 días › jue › rutina › ids › 1: ${original} → cua_01`])
  })

  it('ningún módulo de la app usa todavía los metadatos', () => {
    const archivos = (dir) => readdirSync(dir).flatMap(n => {
      const p = join(dir, n)
      return statSync(p).isDirectory() ? archivos(p) : /\.jsx?$/.test(n) && !/\.test\.js$/.test(n) ? [p] : []
    })
    const usan = archivos('src').filter(p => /from '[^']*(exerciseMetadata|exerciseSources|exerciseModel)/.test(readFileSync(p, 'utf8')))
    expect(usan.map(p => p.replace(/\\/g, '/'))).toEqual(['src/utils/exerciseModel.js'])
  })
})
