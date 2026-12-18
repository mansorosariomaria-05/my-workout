import { describe, it, expect } from 'vitest'
import {
  OBJETIVOS, ACTIVIDADES, CLASES, emptyRespuestas, planSteps, validateStep, validateRespuestas, normalizeRespuestas,
  planDoc, PLAN_VERSION, profileSyncFor, initialRespuestas, readPlanDraft, writePlanDraft, clearPlanDraft, PLAN_DRAFT_KEY,
  hasSavedAnswers, stepSummary, objetivoLabel, elegirObjetivo, usarSemanaSugerida, esSemanaSugerida, elegirActividad,
  avisoGimnasiosSeguidos, AVISO_GIMNASIOS_SEGUIDOS, convertirV1, esRespuestaV1, mencionaEspalda, semanaSugerida,
  elegirDias, diasDe, diasDeSemana, CANTIDADES_DIAS, STEP_TEXT, normalizePrioridades, elegirZona, elegirTodoElCuerpo, ZONAS_OPCIONES,
  TODO_EL_CUERPO,
} from './planAnswers.js'
import { ZONAS } from './weekPlan/musculos.js'
import { propuestaSemana } from './weekPlan/propuesta.js'

const DESCANSO = { lun: 'descanso', mar: 'descanso', mie: 'descanso', jue: 'descanso', vie: 'descanso', sab: 'descanso', dom: 'descanso' }
const semana = (over = {}) => ({ ...DESCANSO, ...over })

// Respuestas completas válidas (fuerza, semana sugerida).
const base = (over = {}) => ({ ...emptyRespuestas(), objetivo: 'fuerza', ...usarSemanaSugerida({ objetivo: 'fuerza' }), minutos: 60, ...over })
const storage = () => {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }
}

describe('opciones', () => {
  it('5 objetivos, 6 actividades por día y 6 pasos', () => {
    expect(OBJETIVOS.map(o => [o.key, o.label])).toEqual([
      ['grasa', 'Perder grasa'], ['fuerza', 'Ganar fuerza sin dejar el cardio'], ['musculo', 'Ganar músculo'],
      ['resistencia', 'Correr más / tener más aire'], ['salud', 'Estar saludable'],
    ])
    expect(ACTIVIDADES.map(a => a.label)).toEqual(['Gimnasio', 'Running', 'Running largo', 'Clase', 'Extra', 'Descanso'])
    expect(CLASES).toEqual(['Strong', 'HIIT', 'Funcional', 'Hyrox', 'Crossfit'])
    expect(planSteps()).toEqual(['objetivo', 'dias', 'semana', 'minutos', 'prioridades', 'evitar'])
    expect(objetivoLabel('musculo')).toBe('Ganar músculo')
    expect(objetivoLabel('carrera')).toBeNull()
  })
})

describe('validaciones', () => {
  it('objetivo: obligatorio y de la lista', () => {
    expect(validateStep('objetivo', base())).toBeNull()
    expect(validateStep('objetivo', base({ objetivo: null }))).toBe('Elegí qué querés lograr.')
    expect(validateStep('objetivo', base({ objetivo: 'masa' }))).toBe('Elegí qué querés lograr.')
  })
  it('semana: al menos un día que no sea Descanso', () => {
    expect(validateStep('semana', base())).toBeNull()
    expect(validateStep('semana', base({ semana: DESCANSO }))).toBe('Elegí al menos un día que no sea Descanso.')
    expect(validateStep('semana', base({ semana: semana({ dom: 'extra' }) }))).toBeNull()
    expect(validateStep('semana', base({ semana: null }))).toBe('Elegí qué hacer cada día.')
    expect(validateStep('semana', base({ semana: semana({ lun: 'yoga' }) }))).toBe('Elegí qué hacer cada día.')
  })
  it('semana: cada clase necesita su tipo (de la lista u "Otra" con texto)', () => {
    const conClase = (clases) => base({ semana: semana({ mie: 'clase' }), clases })
    expect(validateStep('semana', conClase({}))).toBe('Elegí qué clase hacés el miércoles.')
    expect(validateStep('semana', conClase({ mie: '  ' }))).toBe('Elegí qué clase hacés el miércoles.')
    expect(validateStep('semana', conClase({ mie: 'Strong' }))).toBeNull()
    expect(validateStep('semana', conClase({ mie: 'Pilates' }))).toBeNull()
  })
  it('minutos: 30 · 45 · 60 · 75 · 90', () => {
    for (const m of [30, 45, 60, 75, 90]) expect(validateStep('minutos', base({ minutos: m }))).toBeNull()
    for (const m of [null, 50, '60', 120]) expect(validateStep('minutos', base({ minutos: m }))).toBe('Elegí cuánto dura tu sesión.')
  })
  it('evitar: opcional', () => {
    expect(validateStep('evitar', base())).toBeNull()
    expect(validateStep('evitar', base({ evitar: { espalda: true } }))).toBeNull()
  })
  it('validateRespuestas: vacío si todo está bien; errores por paso si no', () => {
    expect(validateRespuestas(base())).toEqual({})
    expect(Object.keys(validateRespuestas(emptyRespuestas()))).toEqual(['objetivo', 'semana', 'minutos'])
  })
})

describe('semana sugerida en el cuestionario', () => {
  it('elegir el objetivo la primera vez precarga la semana sugerida', () => {
    const r = { ...emptyRespuestas(), ...elegirObjetivo(emptyRespuestas(), 'fuerza') }
    expect(r.semana).toEqual(propuestaSemana('fuerza').semana)
    expect(esSemanaSugerida(r)).toBe(true)
  })
  it('cambiar el objetivo sin tocar la semana: se vuelve a sugerir (con la caminata)', () => {
    const r = base()
    const cambio = { ...r, ...elegirObjetivo(r, 'musculo') }
    expect(cambio.objetivo).toBe('musculo')
    expect(cambio.semana).toEqual(propuestaSemana('musculo').semana)
    expect(cambio.caminata).toEqual({}) // músculo con 4: 3 gimnasio + 1 running
  })
  it('la semana sugerida trae la caminata cuando no hay running', () => {
    const r = { ...emptyRespuestas(), semana: semanaSugerida('musculo').semana } // sin semana sugerida previa: no tocada
    expect(esSemanaSugerida({ ...r, objetivo: 'musculo', caminata: {}, clases: {} })).toBe(true)
    const sinRunning = { objetivo: 'musculo', semana: { lun: 'gimnasio', mar: 'descanso', mie: 'gimnasio', jue: 'descanso', vie: 'gimnasio', sab: 'descanso', dom: 'extra' } }
    expect(normalizeRespuestas({ ...sinRunning, caminata: propuestaSemana('musculo', 3).caminata }).caminata).toEqual({ lun: true, mie: true, vie: true })
  })
  it('cambiar el objetivo con la semana tocada: se mantiene y aparece "Usar la semana sugerida"', () => {
    const tocada = { ...base(), ...elegirActividad(base(), 'mie', 'clase'), clases: { mie: 'HIIT' } }
    expect(esSemanaSugerida(tocada)).toBe(false)
    const cambio = { ...tocada, ...elegirObjetivo(tocada, 'grasa') }
    expect(cambio.semana).toEqual(tocada.semana)
    expect(cambio.clases).toEqual({ mie: 'HIIT' })
    const usada = { ...cambio, ...usarSemanaSugerida(cambio) }
    expect(usada.semana).toEqual(semanaSugerida('grasa').semana)
    expect(usada.clases).toEqual({})
    expect(esSemanaSugerida(usada)).toBe(true)
  })
  it('activar la caminata también cuenta como tocar la semana', () => {
    const r = base()
    expect(esSemanaSugerida({ ...r, caminata: { lun: true } })).toBe(false)
  })
  it('elegirActividad: la clase y la caminata solo quedan en sus días', () => {
    const r = base({ clases: { mie: 'Strong' }, caminata: { lun: true }, semana: semana({ lun: 'gimnasio', mie: 'clase' }) })
    expect(elegirActividad(r, 'mie', 'running').clases).toEqual({})
    expect(elegirActividad(r, 'lun', 'running').caminata).toEqual({})
    expect(elegirActividad(r, 'mar', 'gimnasio')).toEqual({
      semana: semana({ lun: 'gimnasio', mar: 'gimnasio', mie: 'clase' }), clases: { mie: 'Strong' }, caminata: { lun: true },
    })
  })
})

describe('aviso de 2 gimnasios seguidos (no bloquea)', () => {
  it('2 gimnasios seguidos, incluido domingo → lunes', () => {
    expect(avisoGimnasiosSeguidos(semana({ lun: 'gimnasio', mar: 'gimnasio' }))).toBe(AVISO_GIMNASIOS_SEGUIDOS)
    expect(avisoGimnasiosSeguidos(semana({ sab: 'gimnasio', dom: 'gimnasio' }))).toBe(AVISO_GIMNASIOS_SEGUIDOS)
    expect(avisoGimnasiosSeguidos(semana({ lun: 'gimnasio', dom: 'gimnasio' }))).toBe(AVISO_GIMNASIOS_SEGUIDOS)
    expect(AVISO_GIMNASIOS_SEGUIDOS).toBe('Tus piernas descansan mejor con un día en el medio')
  })
  it('sin aviso: separados, con 1 o con 3 gimnasios', () => {
    expect(avisoGimnasiosSeguidos(semana({ lun: 'gimnasio', jue: 'gimnasio' }))).toBeNull()
    expect(avisoGimnasiosSeguidos(semana({ lun: 'gimnasio' }))).toBeNull()
    expect(avisoGimnasiosSeguidos(semana({ lun: 'gimnasio', mar: 'gimnasio', mie: 'gimnasio' }))).toBeNull()
  })
  it('no bloquea: la semana sigue siendo válida', () => {
    expect(validateStep('semana', base({ semana: semana({ lun: 'gimnasio', mar: 'gimnasio' }) }))).toBeNull()
  })
})

describe('conversión de respuestas v1', () => {
  const v1 = (over = {}) => ({
    objetivoPrincipal: 'fuerza', objetivosSecundarios: [], horizonteSemanas: 12, diasDisponibles: ['lun', 'mie', 'vie', 'sab'],
    minutosPorSesion: 45, tipoRutina: 'fullbody', nivel: 'intermedio', equipamiento: 'gym', lesiones: { tiene: false, detalle: '' },
    actividadesFijas: [], ...over,
  })
  it('cada objetivo viejo', () => {
    const esperado = { reducir_grasa: 'grasa', fuerza: 'fuerza', carrera: 'fuerza', masa: 'musculo', resistencia: 'resistencia', hiit: 'resistencia', salud: 'salud', movilidad: 'salud', volver: 'salud' }
    for (const [viejo, nuevo] of Object.entries(esperado)) expect(convertirV1(v1({ objetivoPrincipal: viejo })).objetivo).toBe(nuevo)
  })
  it('días disponibles → semana sugerida con esa cantidad y esos días; minutos', () => {
    const r = convertirV1(v1())
    expect(r.semana).toEqual(propuestaSemana('fuerza', 4, ['lun', 'mie', 'vie', 'sab']).semana)
    expect(r.semana.mar).toBe('descanso')
    expect(r.minutos).toBe(45)
    expect(r.evitar).toEqual({ espalda: false })
  })
  it('diaLarga: ese día es Running largo', () => {
    const r = convertirV1(v1({ objetivoPrincipal: 'carrera', diasDisponibles: ['mar', 'jue', 'sab', 'dom'], carrera: { diaLarga: 'dom' } }))
    expect(r.semana.dom).toBe('running_largo')
    expect(Object.values(r.semana).filter(t => t === 'running_largo')).toHaveLength(1)
  })
  it('actividades fijas de tipo clase → Clase ese día con su tipo; los deportes no', () => {
    const r = convertirV1(v1({ actividadesFijas: [{ dia: 'mie', tipo: 'clase', nombre: 'Strong', minutos: 60 }, { dia: 'vie', tipo: 'deporte', nombre: 'Tenis' }] }))
    expect(r.semana.mie).toBe('clase')
    expect(r.clases).toEqual({ mie: 'Strong' })
    expect(r.semana.vie).not.toBe('clase')
  })
  it('lesiones de espalda → evitar.espalda', () => {
    for (const detalle of ['Dolor de espalda', 'hernia LUMBAR', 'columna', 'Escoliosis leve', 'lumbalgia lumbar']) {
      expect(convertirV1(v1({ lesiones: { tiene: true, detalle } })).evitar.espalda).toBe(true)
    }
    expect(convertirV1(v1({ lesiones: { tiene: true, detalle: 'rodilla' } })).evitar.espalda).toBe(false)
    expect(mencionaEspalda('Espalda baja')).toBe(true)
  })
  it('esRespuestaV1, normalizeRespuestas e initialRespuestas convierten al leer (sin campos viejos)', () => {
    expect(esRespuestaV1(v1())).toBe(true)
    expect(esRespuestaV1(base())).toBe(false)
    const n = normalizeRespuestas(v1({ objetivoPrincipal: 'masa' }))
    expect(Object.keys(n).sort()).toEqual(['caminata', 'clases', 'dias', 'evitar', 'minutos', 'objetivo', 'prioridades', 'semana'])
    expect(n.prioridades).toEqual([])
    expect(n.dias).toBe(diasDeSemana(n.semana))
    expect(n.objetivo).toBe('musculo')
    const i = initialRespuestas(v1({ objetivoPrincipal: 'hiit' }))
    expect(i.objetivo).toBe('resistencia')
    expect(i).not.toHaveProperty('equipamiento')
    expect(i).not.toHaveProperty('nivel')
    expect(validateRespuestas(i)).toEqual({})
  })
  it('sin días guardados: la semana sugerida por defecto', () => {
    expect(convertirV1(v1({ diasDisponibles: [] })).semana).toEqual(propuestaSemana('fuerza').semana)
  })
})

describe('normalización y documento', () => {
  it('semana con los 7 días; clases solo en días de clase; caminata solo en gimnasio', () => {
    const n = normalizeRespuestas(base({
      semana: { lun: 'gimnasio', mie: 'clase', jue: 'rarísimo' },
      clases: { mie: '  Pilates  ', vie: 'HIIT' }, caminata: { lun: true, mie: true }, evitar: { espalda: 1 },
    }))
    expect(n.semana).toEqual(semana({ lun: 'gimnasio', mie: 'clase' }))
    expect(n.clases).toEqual({ mie: 'Pilates' })
    expect(n.caminata).toEqual({ lun: true })
    expect(n.evitar).toEqual({ espalda: false })
  })
  it('planDoc: versión 2', () => {
    expect(PLAN_VERSION).toBe(2)
    expect(planDoc(base())).toEqual({ version: 2, respuestas: normalizeRespuestas(base()) })
  })
  it('hasSavedAnswers: v2 y v1', () => {
    expect(hasSavedAnswers(planDoc(base()))).toBe(true)
    expect(hasSavedAnswers({ version: 1, respuestas: { objetivoPrincipal: 'masa' } })).toBe(true)
    expect(hasSavedAnswers({ version: 2, respuestas: emptyRespuestas() })).toBe(false)
    expect(hasSavedAnswers(null)).toBe(false)
  })
  it('initialRespuestas: vacías sin nada guardado; con objetivo y sin semana, la sugerida', () => {
    expect(initialRespuestas(null)).toEqual(emptyRespuestas())
    expect(initialRespuestas({ objetivo: 'salud' }).semana).toEqual(semanaSugerida('salud').semana)
    expect(initialRespuestas(normalizeRespuestas(base()))).toEqual(normalizeRespuestas(base()))
  })
})

describe('perfil', () => {
  it('diasSemana = días que no son Descanso ni Extra', () => {
    expect(profileSyncFor(base()).diasSemana).toBe(4) // fuerza: 2 gimnasio + running + running largo (+ Extra)
    expect(profileSyncFor(base({ semana: semana({ lun: 'clase', mar: 'extra' }), clases: { lun: 'HIIT' } })).diasSemana).toBe(1)
  })
  it('objetivo → etiqueta del perfil; sin nivel ni lesiones', () => {
    const esperado = { fuerza: 'Ganar fuerza', musculo: 'Ganar masa muscular', grasa: 'Tonificar', resistencia: 'Mejorar resistencia', salud: 'Bienestar general' }
    for (const [k, v] of Object.entries(esperado)) expect(profileSyncFor(base({ objetivo: k })).objetivo).toBe(v)
    const p = profileSyncFor(base())
    expect(Object.keys(p).sort()).toEqual(['diasSemana', 'objetivo'])
  })
  it('respuestas v1: se convierten antes', () => {
    expect(profileSyncFor({ objetivoPrincipal: 'masa', diasDisponibles: ['lun', 'mie', 'vie'] })).toEqual({ diasSemana: 3, objetivo: 'Ganar masa muscular' })
  })
})

describe('borrador local', () => {
  it('guarda, lee y borra', () => {
    const s = storage()
    expect(readPlanDraft('u1', s)).toBeNull()
    writePlanDraft('u1', { step: 'semana', respuestas: base() }, s)
    expect(s.m.has(PLAN_DRAFT_KEY('u1'))).toBe(true)
    expect(readPlanDraft('u1', s).step).toBe('semana')
    clearPlanDraft('u1', s)
    expect(readPlanDraft('u1', s)).toBeNull()
  })
  it('borrador roto: null', () => {
    const s = storage()
    s.setItem(PLAN_DRAFT_KEY('u1'), '{roto')
    expect(readPlanDraft('u1', s)).toBeNull()
  })
})

describe('resumen', () => {
  it('cada paso', () => {
    const r = base({ semana: semana({ lun: 'gimnasio', mie: 'clase', sab: 'running_largo' }), clases: { mie: 'Strong' }, caminata: { lun: true }, evitar: { espalda: true } })
    expect(stepSummary('objetivo', r)).toBe('Ganar fuerza sin dejar el cardio')
    expect(stepSummary('semana', r)).toBe('Lun: Gimnasio + caminata · Mié: Clase (Strong) · Sáb: Running largo')
    expect(stepSummary('minutos', r)).toBe('60 min')
    expect(stepSummary('evitar', r, { nunca: ['Hip Thrust'] })).toBe('Peso en la espalda baja · Hip Thrust')
    expect(stepSummary('evitar', base())).toBe('Nada')
  })
})

describe('cantidad de días (respuestas.dias)', () => {
  it('pregunta, opciones 1 a 7 y ayuda', () => {
    expect(STEP_TEXT.dias).toEqual({ title: '¿Cuántos días por semana podés entrenar?', subtitle: 'Cuentan gimnasio, running y clases' })
    expect(CANTIDADES_DIAS).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(emptyRespuestas().dias).toBe(4)
    expect(validateStep('dias', { dias: 0 })).toBe('Elegí cuántos días podés entrenar.')
    expect(validateStep('dias', { dias: 8 })).not.toBeNull()
    expect(validateStep('dias', { dias: 7 })).toBeNull()
  })
  it('por defecto: los días que no son Descanso (ni Extra) de la semana guardada, o 4', () => {
    const s = semana({ lun: 'gimnasio', mar: 'running', jue: 'clase', dom: 'extra' })
    expect(diasDeSemana(s)).toBe(3)
    expect(diasDe({ semana: s })).toBe(3)
    expect(diasDe({ semana: DESCANSO })).toBe(4)
    expect(diasDe({})).toBe(4)
    expect(diasDe({ dias: 6, semana: s })).toBe(6)
  })
  it('respuestas viejas sin dias ni prioridades: se completan al leer', () => {
    const vieja = { objetivo: 'salud', semana: semana({ lun: 'gimnasio', mie: 'gimnasio', vie: 'running' }), clases: {}, caminata: {}, minutos: 45, evitar: { espalda: false } }
    expect(normalizeRespuestas(vieja)).toMatchObject({ dias: 3, prioridades: [] })
    expect(initialRespuestas(vieja)).toMatchObject({ dias: 3, prioridades: [] })
    expect(validateRespuestas(initialRespuestas(vieja))).toEqual({})
    expect(convertirV1({ objetivoPrincipal: 'masa', diasDisponibles: ['lun', 'mie', 'vie'] })).toMatchObject({ dias: 3, prioridades: [] })
  })
  it('cambiar la cantidad: re-sugiere si la semana era la sugerida; si se tocó a mano, se mantiene', () => {
    const r = { ...emptyRespuestas(), objetivo: 'grasa', dias: 4, ...semanaSugerida('grasa', 4) }
    const cambio = elegirDias(r, 6)
    expect(cambio.dias).toBe(6)
    expect(cambio.semana).toEqual(semanaSugerida('grasa', 6).semana)
    const tocada = { ...r, ...elegirActividad(r, 'mar', 'clase'), clases: { mar: 'HIIT' } }
    expect(elegirDias(tocada, 6)).toEqual({ dias: 6 })
    expect(esSemanaSugerida({ ...tocada, dias: 6 })).toBe(false) // aparece "Usar la semana sugerida"
    expect(usarSemanaSugerida({ ...tocada, dias: 6 }).semana).toEqual(semanaSugerida('grasa', 6).semana)
  })
  it('cambiar el objetivo usa la cantidad elegida', () => {
    const r = { ...emptyRespuestas(), dias: 2 }
    expect(elegirObjetivo(r, 'musculo').semana).toEqual(semanaSugerida('musculo', 2).semana)
  })
  it('revisión: "N días por semana"', () => {
    expect(stepSummary('dias', { dias: 5 })).toBe('5 días por semana')
    expect(stepSummary('dias', { dias: 1 })).toBe('1 día por semana')
  })
})

describe('parte del cuerpo prioritaria (respuestas.prioridades)', () => {
  it('opciones: las 7 zonas de ZONAS y "Todo el cuerpo por igual"', () => {
    expect(ZONAS_OPCIONES.map(z => z.label)).toEqual(['Glúteos', 'Piernas', 'Espalda', 'Pecho', 'Hombros', 'Brazos', 'Abdomen'])
    expect(ZONAS_OPCIONES.map(z => z.key)).toEqual(Object.keys(ZONAS))
    expect(TODO_EL_CUERPO).toBe('Todo el cuerpo por igual')
  })
  it('hasta 2: la tercera no entra; tocar una elegida la saca', () => {
    let r = { prioridades: [] }
    r = { ...r, ...elegirZona(r, 'gluteos') }
    r = { ...r, ...elegirZona(r, 'piernas') }
    expect(r.prioridades).toEqual(['gluteos', 'piernas'])
    expect(elegirZona(r, 'espalda').prioridades).toEqual(['gluteos', 'piernas'])
    expect(elegirZona(r, 'gluteos').prioridades).toEqual(['piernas'])
  })
  it('"Todo el cuerpo por igual" es excluyente: deja la lista vacía', () => {
    expect(elegirTodoElCuerpo()).toEqual({ prioridades: [] })
  })
  it('normalización: claves válidas, sin repetir, hasta 2; sin responder → []', () => {
    expect(normalizePrioridades(['gluteos', 'gluteos', 'cola', 'pecho', 'brazos'])).toEqual(['gluteos', 'pecho'])
    expect(normalizePrioridades(undefined)).toEqual([])
    expect(normalizeRespuestas(base({ prioridades: ['abdomen'] })).prioridades).toEqual(['abdomen'])
    expect(validateStep('prioridades', {})).toBeNull()
  })
  it('revisión: las elegidas o "Todo el cuerpo por igual"', () => {
    expect(stepSummary('prioridades', { prioridades: ['gluteos', 'piernas'] })).toBe('Glúteos · Piernas')
    expect(stepSummary('prioridades', { prioridades: [] })).toBe('Todo el cuerpo por igual')
    expect(stepSummary('prioridades', {})).toBe('Todo el cuerpo por igual')
  })
})
