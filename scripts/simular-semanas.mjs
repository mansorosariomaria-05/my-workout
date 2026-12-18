// Simulador de semanas del plan: arma semanas con el motor real (construirSemana) y mide lo que importa para comparar
// reglas. Solo lectura: no usa Firebase ni escribe nada salvo la foto que se pida con --guardar.
//
//   node scripts/simular-semanas.mjs                         resumen de escenarios y barridos
//   node scripts/simular-semanas.mjs --guardar foto.json     además guarda la foto
//   node scripts/simular-semanas.mjs --comparar foto.json    muestra qué cambió contra una foto guardada
//
// Ver LOGICA_TECNICA.md, "Fase 3".
import { readFileSync, writeFileSync } from 'node:fs'
import { armarSemanaPlan, rehacerDesdeHoy } from '../src/utils/weekPlan/semanasPlan.js'
import { semanaParaAuditarReal } from '../src/utils/weekPlan/ejerciciosFoco.js'
import { auditarSemana, conResumen } from '../src/utils/weekPlan/auditor.js'
import { MAYORES, ZONAS, zonaEn, exposicionZona, seriesZona } from '../src/utils/weekPlan/musculos.js'
import { DIAS_SEMANA } from '../src/utils/weekPlan/propuesta.js'
import { exercises } from '../src/data/exercises.js'
import { addDays } from '../src/utils/weeks.js'

export const LUNES = '2026-12-14'
const CATALOGO = new Map(exercises.map(e => [e.id, e]))

export function respuestas(gym, { prioridades = [], largo = null, evitarEspalda = false, minutos = 60 } = {}) {
  const semana = Object.fromEntries(DIAS_SEMANA.map(d => [d, d === largo ? 'running_largo' : gym.includes(d) ? 'gimnasio' : 'descanso']))
  return {
    version: 2, objetivo: 'musculo', dias: gym.length + (largo ? 1 : 0), semana, clases: {}, caminata: {}, minutos,
    evitar: { espalda: evitarEspalda }, prioridades,
  }
}

// E1: la semana real. El plan empezó el jueves 17/12/2026 y ese día se hizo otra cosa que lo planificado.
export const JUEVES_E1 = {
  id: 'jueves-e1', type: 'fuerza', date: '2026-12-17',
  exercises: [['glut_02', 3], ['esp_06', 3], ['cua_07', 4], ['hom_06', 3], ['gem_03', 3], ['isq_04', 3], ['custom-v-up', 3]].map(([id, n]) => ({
    exerciseId: id, name: CATALOGO.get(id)?.name ?? 'V-up con fitball', muscle: CATALOGO.get(id)?.muscle,
    sets: Array.from({ length: n }, () => ({ reps: 10, weight: 10 })),
  })),
}

export const ESCENARIOS = {
  E1: { texto: 'semana real: jue hecho, vie y sáb pendientes', gym: ['jue', 'vie', 'sab'], real: true },
  E2: { texto: '2 días (lun, jue)', gym: ['lun', 'jue'] },
  E3: { texto: '3 días seguidos (mié, jue, vie)', gym: ['mie', 'jue', 'vie'] },
  E4: { texto: '4 días, glúteos y piernas, largo el sábado', gym: ['lun', 'mar', 'jue', 'vie'], prioridades: ['gluteos', 'piernas'], largo: 'sab' },
  E5: { texto: '5 días (lun a vie), espalda y brazos', gym: ['lun', 'mar', 'mie', 'jue', 'vie'], prioridades: ['espalda', 'brazos'] },
  E6: { texto: '3 días seguidos (lun a mié), pecho', gym: ['lun', 'mar', 'mie'], prioridades: ['pecho'] },
  E7: { texto: 'E4 evitando peso en la espalda', gym: ['lun', 'mar', 'jue', 'vie'], prioridades: ['gluteos', 'piernas'], largo: 'sab', evitarEspalda: true },
}

export function armarEscenario(e) {
  const resp = respuestas(e.gym, e)
  if (!e.real) return { ...armarSemanaPlan({ respuestas: resp, lunes: LUNES }), workouts: [] }
  const comun = { respuestas: resp, lunes: LUNES, inicio: '2026-12-17' }
  const primera = armarSemanaPlan({ ...comun, hoy: '2026-12-17' })
  return { ...rehacerDesdeHoy({ ...comun, guardada: primera.semana, bloque: primera.bloque, hoy: '2026-12-18', workouts: [JUEVES_E1] }), workouts: [JUEVES_E1] }
}

const seguidos = (a, b) => addDays(a.fecha, 1) === b.fecha

// Medidas de una semana ya armada.
export function medir({ semana, workouts = [] }, { gym, prioridades = [] }) {
  const hechos = workouts.map(w => ({ fecha: w.date, sesiones: [w] }))
  const conHecho = new Set(hechos.map(h => h.fecha))
  const sesiones = new Map(semana.dias.filter(d => semana.rutinas[d.dia] && !conHecho.has(d.fecha)).map(d => [d.fecha, semana.rutinas[d.dia]]))
  const dias = semanaParaAuditarReal({ dias: semana.dias, hechos, sesiones })
  const audit = auditarSemana({ dias, prioridades })
  const fuerza = dias.map(d => conResumen(d)).filter(d => d.resumen.fuerza)
  let racha = 0
  let maxima = 0
  let pares = 0
  fuerza.forEach((d, i) => {
    const antes = i > 0 && seguidos(fuerza[i - 1], d) && racha > 0
    racha = d.resumen.musculos.Espalda ? (antes ? racha + 1 : 1) : 0
    if (racha > 1) pares++
    maxima = Math.max(maxima, racha)
  })
  const total = (campo) => fuerza.reduce((a, d) => a + d.resumen[campo], 0)
  const seriesDe = (m) => fuerza.reduce((a, d) => a + (d.resumen.musculos[m] ?? 0), 0)
  const enDosDias = (z) => {
    if (!fuerza.some((a, i) => fuerza.slice(i + 1).some(b => !seguidos(a, b)))) return null
    const con = fuerza.filter(d => zonaEn(z, d.resumen))
    return con.some((a, i) => con.slice(i + 1).some(b => !seguidos(a, b)))
  }
  return {
    focos: Object.fromEntries(gym.map(dia => {
      const d = semana.dias.find(x => x.dia === dia)
      if (conHecho.has(d.fecha)) return [dia, 'hecho']
      return [dia, d.noDisponible ? 'sin plan' : d.descansoSugerido ? 'descanso' : semana.rutinas[dia].foco]
    })),
    nombres: Object.fromEntries(Object.entries(semana.rutinas).map(([dia, r]) => [dia, r.nombre])),
    rutinas: Object.fromEntries(Object.entries(semana.rutinas).map(([dia, r]) => [dia, r.ids])),
    perdidos: semana.dias.filter(d => gym.includes(d.dia) && d.descansoSugerido).length,
    sinPlan: semana.dias.filter(d => gym.includes(d.dia) && d.noDisponible).length,
    acortada: Object.values(semana.rutinas).some(r => r.minutosGenerados),
    espalda: { racha: maxima, pares },
    h4: fuerza.length < 2 ? null : MAYORES.filter(m => !seriesDe(m)),
    h5: Object.fromEntries(prioridades.map(z => [z, enDosDias(z)])),
    traccion: total('traccion'), empuje: total('empuje'),
    duras: audit.duras.map(x => `${x.codigo} ${x.detalle}`),
    blandas: audit.blandas.map(x => `${x.codigo} ${x.detalle}`),
    series: Object.fromEntries([...MAYORES.map(m => [m, seriesDe(m)]), ...prioridades.map(z => [`zona ${ZONAS[z].label}`, fuerza.reduce((a, d) => a + seriesZona(z, d.resumen), 0)])]),
    exposicion: Object.fromEntries([...MAYORES.map(m => [m, fuerza.reduce((a, d) => a + (d.resumen.exposicion[m] ?? 0), 0)]), ...prioridades.map(z => [`zona ${ZONAS[z].label}`, fuerza.reduce((a, d) => a + exposicionZona(z, d.resumen), 0)])]),
  }
}

const combinaciones = (lista, k) => (k ? lista.flatMap((x, i) => combinaciones(lista.slice(i + 1), k - 1).map(r => [x, ...r])) : [[]])
export const SEMANAS = [2, 3, 4, 5, 6].flatMap(k => combinaciones(DIAS_SEMANA, k)) // las 119

export const BARRIDOS = { 'sin prioridades': [], pecho: ['pecho'], abdomen: ['abdomen'] }

export function simular() {
  const escenarios = Object.fromEntries(Object.entries(ESCENARIOS).map(([k, e]) => [k, medir(armarEscenario(e), e)]))
  const barridos = Object.fromEntries(Object.entries(BARRIDOS).map(([k, prioridades]) => [k,
    Object.fromEntries(SEMANAS.map(gym => [gym.join(' '), medir(armarSemanaPlan({ respuestas: respuestas(gym, { prioridades }), lunes: LUNES }), { gym, prioridades })]))]))
  return { escenarios, barridos }
}

const contar = (lista, f) => lista.filter(f).length
export function resumenBarrido(barrido) {
  const s = Object.values(barrido)
  return {
    semanas: s.length,
    'días perdidos': s.reduce((a, x) => a + x.perdidos, 0),
    'semanas con días perdidos': contar(s, x => x.perdidos),
    'semanas sin plan': contar(s, x => x.sinPlan),
    'semanas acortadas': contar(s, x => x.acortada),
    'espalda 3+ días seguidos': contar(s, x => x.espalda.racha >= 3),
    'espalda 2+ días seguidos': contar(s, x => x.espalda.racha >= 2),
    'H4 incompleto': contar(s, x => x.h4?.length),
    'H5 incompleto': contar(s, x => Object.values(x.h5).includes(false)),
    'menos tracción que empuje': contar(s, x => x.traccion < x.empuje),
    'con duras': contar(s, x => x.duras.length),
    blandas: s.reduce((a, x) => a + x.blandas.length, 0),
    ...Object.fromEntries(['S1', 'S2', 'S3', 'S4', 'S5', 'S6'].map(c => [`blandas ${c}`, s.reduce((a, x) => a + contar(x.blandas, t => t.startsWith(c)), 0)])),
  }
}

const nombre = (id) => CATALOGO.get(id)?.name ?? id
const linea = (m) => [
  `focos ${Object.entries(m.focos).map(([d, f]) => `${d}:${f}`).join(' ')}`,
  `perdidos ${m.perdidos} · sin plan ${m.sinPlan} · espalda racha ${m.espalda.racha}, pares ${m.espalda.pares} · tracción/empuje ${m.traccion}/${m.empuje}`,
  `H4 ${m.h4 == null ? 'no aplica' : m.h4.length ? 'falta ' + m.h4.join(', ') : 'ok'} · H5 ${Object.entries(m.h5).map(([z, v]) => `${z}: ${v == null ? 'no aplica' : v ? 'ok' : 'falta'}`).join(', ') || '–'} · duras ${m.duras.length}`,
  `series directas/exposición ${Object.entries(m.series).map(([k, n]) => `${k} ${n}/${m.exposicion?.[k] ?? '?'}`).join(' · ')}`,
  `blandas: ${m.blandas.join(' | ') || '–'}`,
]

function imprimir(foto) {
  for (const [k, m] of Object.entries(foto.escenarios)) {
    console.log(`\n${k} (${ESCENARIOS[k].texto})`)
    linea(m).forEach(t => console.log('  ' + t))
  }
  console.log('')
  console.table(Object.fromEntries(Object.entries(foto.barridos).map(([k, b]) => [k, resumenBarrido(b)])))
}

const rutinaTexto = (m, dia) => (m.rutinas[dia] ? `${m.nombres[dia]}: ${m.rutinas[dia].map(nombre).join(', ')}` : m.focos[dia])

function comparar(antes, ahora) {
  for (const k of Object.keys(ahora.escenarios)) {
    const a = antes.escenarios[k]
    const b = ahora.escenarios[k]
    if (JSON.stringify(a) === JSON.stringify(b)) { console.log(`${k}: sin cambios`); continue }
    console.log(`\n${k} cambió`)
    const [la, lb] = [linea(a), linea(b)]
    la.forEach((t, i) => { if (t !== lb[i]) console.log(`  - ${t}\n  + ${lb[i]}`) })
    for (const dia of Object.keys(b.focos)) if (rutinaTexto(a, dia) !== rutinaTexto(b, dia)) console.log(`  ${dia} - ${rutinaTexto(a, dia)}\n  ${dia} + ${rutinaTexto(b, dia)}`)
  }
  for (const k of Object.keys(ahora.barridos)) {
    const [a, b] = [resumenBarrido(antes.barridos[k]), resumenBarrido(ahora.barridos[k])]
    const distintas = Object.keys(ahora.barridos[k]).filter(s => JSON.stringify(antes.barridos[k][s]) !== JSON.stringify(ahora.barridos[k][s])).length
    console.log(`\n119 semanas, ${k}: ${distintas} distintas`)
    for (const c of Object.keys(b)) if (a[c] !== b[c]) console.log(`  ${c}: ${a[c]} → ${b[c]}`)
  }
  const e1 = ahora.escenarios.E1
  console.log(`\nE1 viernes: ${rutinaTexto(e1, 'vie')}\nE1 sábado: ${rutinaTexto(e1, 'sab')}`)
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('scripts/simular-semanas.mjs')) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null }
  const foto = simular()
  if (arg('--guardar')) writeFileSync(arg('--guardar'), JSON.stringify(foto) + '\n')
  if (arg('--comparar')) comparar(JSON.parse(readFileSync(arg('--comparar'), 'utf8')), foto)
  else imprimir(foto)
}
