// Semana sugerida del cuestionario del plan: qué hacer cada día según el objetivo. Función pura.
// Ver LOGICA_TECNICA.md, sección "Cuestionario del plan" (tabla de reparto y reglas de ubicación).

export const DIAS_SEMANA = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
export const CANTIDAD_DEFAULT = 4

// Sesiones de gimnasio (G) y de cardio (C) según el objetivo y la cantidad de días (respuestas.dias, 1 a 6): [G, C].
// Con 7 días: la fila de 6 más un día Extra (propuestaSemana).
export const REPARTO = {
  musculo:     { 1: [1, 0], 2: [2, 0], 3: [3, 0], 4: [3, 1], 5: [4, 1], 6: [4, 2] },
  resistencia: { 1: [0, 1], 2: [1, 1], 3: [1, 2], 4: [2, 2], 5: [2, 3], 6: [2, 4] },
  fuerza:      { 1: [1, 0], 2: [1, 1], 3: [2, 1], 4: [2, 2], 5: [3, 2], 6: [4, 2] },
  grasa:       { 1: [1, 0], 2: [2, 0], 3: [2, 1], 4: [3, 1], 5: [3, 2], 6: [4, 2] },
  salud:       { 1: [1, 0], 2: [2, 0], 3: [2, 1], 4: [2, 2], 5: [3, 2], 6: [3, 3] },
}
export const CANTIDAD_MAX = 7

const ENTRENA = new Set(['gimnasio', 'running', 'running_largo'])

// Combinaciones de k elementos de `lista`, en orden lexicográfico.
function combinaciones(lista, k) {
  if (k === 0) return [[]]
  const out = []
  for (let i = 0; i <= lista.length - k; i++) {
    for (const resto of combinaciones(lista.slice(i + 1), k - 1)) out.push([lista[i], ...resto])
  }
  return out
}

// Menor separación entre días (índices 0..6), contando de domingo a lunes. Con 0 o 1 día: 7.
function menorSeparacion(indices) {
  if (indices.length < 2) return 7
  const s = [...indices].sort((a, b) => a - b)
  let min = 7 - s[s.length - 1] + s[0]
  for (let i = 1; i < s.length; i++) min = Math.min(min, s[i] - s[i - 1])
  return min
}

// ¿Hay 3 días seguidos de entrenamiento (gimnasio o running), contando de domingo a lunes?
function hayTresSeguidos(indices) {
  const set = new Set(indices)
  return DIAS_SEMANA.some((_, i) => set.has(i) && set.has((i + 1) % 7) && set.has((i + 2) % 7))
}

// Compara arrays de criterios: el menor gana.
const comparar = (a, b) => { for (let i = 0; i < a.length; i++) { if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1 } return 0 }
const mejor = (candidatos, criterios) => candidatos.map(c => ({ c, k: criterios(c) })).sort((x, y) => comparar(x.k, y.k))[0]?.c

// { gimnasio, cardio } para el objetivo y la cantidad de días (1 a 7; con 7, la fila de 6).
export function repartoSesiones(objetivo, cantidad = CANTIDAD_DEFAULT) {
  const tabla = REPARTO[objetivo] ?? REPARTO.salud
  const n = Math.round(Number(cantidad))
  if (!Number.isFinite(n) || n <= 0) return { gimnasio: 0, cardio: 0 }
  const [gimnasio, cardio] = tabla[Math.min(n, 6)]
  return { gimnasio, cardio }
}

// Semana sugerida: { semana: { lun…dom: 'gimnasio' | 'running' | 'running_largo' | 'extra' | 'descanso' },
// caminata: { dia: true } }. Solo usa los días de `diasPosibles` (el resto, Descanso). Si la cantidad no entra en
// esos días, se usan todos ellos. El día "Extra" va solo si, después de ubicar todo, quedan 2 o más días posibles libres
// (siempre queda al menos 1 Descanso), salvo con 7 días: ahí va en el que queda.
export function propuestaSemana(objetivo, cantidad = CANTIDAD_DEFAULT, diasPosibles = DIAS_SEMANA) {
  const posibles = DIAS_SEMANA.map((d, i) => (diasPosibles ?? []).includes(d) ? i : null).filter(i => i != null)
  const n = Math.min(Math.round(Number(cantidad)) || 0, posibles.length, CANTIDAD_MAX)
  const { gimnasio, cardio } = repartoSesiones(objetivo, n)
  const tipo = Array(7).fill('descanso')
  const libres = () => posibles.filter(i => tipo[i] === 'descanso')
  const entrenando = () => tipo.map((t, i) => (ENTRENA.has(t) ? i : null)).filter(i => i != null)

  // a) Running largo (con 2 o más de cardio): sábado; si no, domingo; si no, el último día posible.
  let largo = null
  if (cardio >= 2) {
    const l = libres()
    largo = l.includes(5) ? 5 : l.includes(6) ? 6 : l[l.length - 1]
    tipo[largo] = 'running_largo'
  }
  const antesDelLargo = largo == null ? null : (largo + 6) % 7

  // b) Gimnasio: sin el día antes del largo (si se puede), la mayor separación mínima, sin 3 días seguidos (si se
  // puede) y, en empate, el más temprano.
  const combos = combinaciones(libres(), Math.min(gimnasio, libres().length))
  const gym = mejor(combos, c => [
    c.includes(antesDelLargo) ? 1 : 0,
    -menorSeparacion(c),
    hayTresSeguidos([...c, ...(largo == null ? [] : [largo])]) ? 1 : 0,
    ...c,
  ]) ?? []
  gym.forEach(i => { tipo[i] = 'gimnasio' })

  // c) Running restantes: sin 3 días seguidos (si se puede), no el día antes del largo, mejor el día siguiente a un
  // gimnasio; en empate, el más temprano.
  const restantes = largo == null ? cardio : cardio - 1
  for (let n = 0; n < restantes; n++) {
    const dia = mejor(libres(), i => [
      hayTresSeguidos([...entrenando(), i]) ? 1 : 0,
      i === antesDelLargo ? 1 : 0,
      tipo[(i + 6) % 7] === 'gimnasio' ? 0 : 1,
      i,
    ])
    if (dia == null) break
    tipo[dia] = 'running'
  }

  // d) Extra: con 2 o más días libres (o con 7 días), uno que no sea el anterior al largo (si se puede); en empate, el
  // último de la semana.
  const extra = n === CANTIDAD_MAX || libres().length >= 2 ? mejor(libres(), i => [i === antesDelLargo ? 1 : 0, -i]) : null
  if (extra != null) tipo[extra] = 'extra'

  // f) Caminata en cada gimnasio si la semana no tiene running.
  const sinRunning = !tipo.some(t => t === 'running' || t === 'running_largo')
  const semana = Object.fromEntries(DIAS_SEMANA.map((d, i) => [d, tipo[i]]))
  const caminata = sinRunning ? Object.fromEntries(gym.map(i => [DIAS_SEMANA[i], true])) : {}
  return { semana, caminata }
}
