// Escenarios de referencia de la Fase 1. fase1.json guarda su resultado calculado con el CÓDIGO del commit 44abfe3
// (exportado aparte con git archive, no con el actual) y exerciseMetadata.test.js lo compara. Solo para tests.
import { exercises } from '../exercises.js'
import { generateRoutine, MUSCLE_BLOCKS } from '../../utils/routineGenerator.js'
import { construirSemana } from '../../utils/weekPlan/semanasPlan.js'
import { getProgressionAdvice } from '../../utils/progression.js'
import { getExerciseUnit } from '../../utils/exerciseUnit.js'

const LUNES = '2026-12-14'
const DIAS = 'lun mar mie jue vie sab dom'.split(' ')

const respuestas = (gym, extra = {}) => ({
  objetivo: 'fuerza', minutos: 60, prioridades: [], clases: {}, caminata: {}, evitar: {},
  semana: Object.fromEntries(DIAS.map(d => [d, gym.includes(d) ? 'gimnasio' : 'descanso'])), ...extra,
})
const sesion = (date, ids) => ({
  type: 'fuerza', date, exercises: ids.map(exerciseId => ({ exerciseId, sets: Array(3).fill({ reps: 12, weight: 20 }) })),
})

const SEMANAS = {
  '2 días': { respuestas: respuestas(['lun', 'jue']) },
  '3 días, glúteos': { respuestas: respuestas(['lun', 'mie', 'vie'], { prioridades: ['gluteos'] }) },
  '4 días, glúteos y piernas': { respuestas: respuestas(['lun', 'mar', 'jue', 'vie'], { prioridades: ['gluteos', 'piernas'] }) },
  '5 días, espalda, 45 min': { respuestas: respuestas(['lun', 'mar', 'mie', 'jue', 'vie'], { prioridades: ['espalda'], minutos: 45 }) },
  '5 días, piernas': { respuestas: respuestas(['lun', 'mar', 'mie', 'jue', 'vie'], { prioridades: ['piernas'], minutos: 75 }) },
  'con excluidos': { respuestas: respuestas(['lun', 'mie', 'vie']), neverIds: ['glut_01', 'esp_03', 'cua_02'] },
  'con el lunes ya hecho': { respuestas: respuestas(['lun', 'mie', 'vie']), hoy: '2026-12-16', workouts: [sesion('2026-12-14', ['isq_02', 'esp_02', 'glut_01'])] },
}

// El generador desempata al azar: se fija la semilla para que el resultado se pueda comparar.
export function calcularFase1() {
  const azar = Math.random
  let semilla = 7
  Math.random = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 }
  try { return calcular() } finally { Math.random = azar }
}

function calcular() {
  const semanas = Object.fromEntries(Object.entries(SEMANAS).map(([nombre, args]) => {
    const { semana, bloque } = construirSemana({ lunes: LUNES, hoy: LUNES, inicio: LUNES, ...args })
    const { dias, rutinas, ...resto } = semana
    const porDia = Object.fromEntries(dias.map(d => [d.dia, { ...d, rutina: rutinas[d.dia] ?? null }]))
    return [nombre, { ...porDia, resto, bloque }]
  }))
  const rutinas = {}
  for (const equip of ['Gym completo', 'Solo básico']) {
    for (const b of MUSCLE_BLOCKS) {
      rutinas[`${b.id} · ${equip}`] = generateRoutine({ blocks: [b.id], muscles: [], count: 6, equip, workouts: [], referenceDate: LUNES }).map(e => e.id)
    }
    rutinas[`sueltos · ${equip}`] = generateRoutine({ muscles: ['Glúteos', 'Espalda', 'Abdominales'], count: 7, equip, workouts: [], referenceDate: LUNES, evitarEspalda: true }).map(e => e.id)
  }
  rutinas['piernas · evita peso en la espalda'] = generateRoutine({ blocks: ['piernas'], muscles: [], count: 6, equip: 'Gym completo', workouts: [], referenceDate: LUNES, evitarEspalda: true }).map(e => e.id)
  const pasadas = [{ date: '2026-12-10', sets: Array(3).fill({ reps: 12, weight: 20 }) }, { date: '2026-12-03', sets: Array(3).fill({ reps: 12, weight: 20 }) }]
  return JSON.parse(JSON.stringify({
    catalogo: Object.fromEntries(exercises.map(e => [e.id, e])),
    semanas, rutinas,
    progresion: Object.fromEntries(exercises.map(e => [e.id, getProgressionAdvice(e.id, e.name, e.level, pasadas, [], e.equip, null, getExerciseUnit(e))])),
  }))
}

// Diferencias entre dos resultados, una por dato: "2 días › jue › rutina › ids › 3: esp_05 → esp_06". [] si son iguales.
export function diferencias(antes, ahora, camino = []) {
  const esObjeto = (x) => x !== null && typeof x === 'object'
  if (esObjeto(antes) && esObjeto(ahora)) {
    return [...new Set([...Object.keys(antes), ...Object.keys(ahora)])].flatMap(k => diferencias(antes[k], ahora[k], [...camino, k]))
  }
  const texto = (x) => (x === undefined ? 'nada' : typeof x === 'string' ? x : JSON.stringify(x))
  return Object.is(antes, ahora) ? [] : [`${camino.join(' › ')}: ${texto(antes)} → ${texto(ahora)}`]
}
