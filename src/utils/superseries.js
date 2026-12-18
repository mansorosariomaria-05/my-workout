// Ejercicios de a pares en el registro de fuerza (superseries) y descanso entre series. Funciones puras.
// En pantalla no se usa la palabra "superserie": el par se muestra como "Par 1 · Hacé una serie de cada uno y después
// descansá". Ver LOGICA_TECNICA.md, sección "Pares y descanso en el registro".
import { exercises as CATALOG } from '../data/exercises.js'
import { PATTERN_REGION, PATTERN_ZONE } from './routineGenerator.js'

const POR_ID = new Map(CATALOG.map(e => [e.id, e]))
// Ejercicio del catálogo de una entrada del registro ({ exerciseId }) o de un ejercicio completo ({ id }).
const delCatalogo = (x) => POR_ID.get(x?.exerciseId ?? x?.id) ?? null

export const DESCANSO_PESADO = 120 // nivel A o B
export const DESCANSO_LIVIANO = 75 // nivel C o D
export const TEXTO_PAR = 'Hacé una serie de cada uno y después descansá'

// ¿Puede formar par? Core, pliometría (salto), movilidad y los ejercicios sin patrón (propios, alternativas fuera
// del catálogo) van siempre sueltos.
export function puedeFormarPar(e) {
  const p = e?.pattern
  if (!p || !PATTERN_REGION[p]) return false
  return !['core', 'movilidad'].includes(PATTERN_REGION[p]) && p !== 'salto' && p !== 'movilidad'
}

// Dos ejercicios del catálogo forman par si: uno es de tren inferior y el otro de superior, o uno de empuje y el
// otro de tracción; sin el mismo patrón y sin dos con cargaEspaldaBaja.
export function parCompatible(a, b) {
  if (!puedeFormarPar(a) || !puedeFormarPar(b)) return false
  if (a.pattern === b.pattern) return false
  if (a.cargaEspaldaBaja && b.cargaEspaldaBaja) return false
  const regiones = new Set([PATTERN_REGION[a.pattern], PATTERN_REGION[b.pattern]])
  const zonas = new Set([PATTERN_ZONE[a.pattern], PATTERN_ZONE[b.pattern]])
  return (regiones.has('inferior') && regiones.has('superior')) || (zonas.has('empuje') && zonas.has('traccion'))
}

// Grupos de la sesión en el orden cargado: posiciones 1+2, 3+4, 5+6… Un par que no es compatible queda como dos
// sueltos y se sigue con el par siguiente. Devuelve [{ tipo: 'par', numero, indices: [i, i + 1] } |
// { tipo: 'suelto', indices: [i] }]. `buscar(entrada)` da el ejercicio del catálogo (por defecto, por exerciseId).
export function armarGrupos(entradas, buscar = delCatalogo) {
  const lista = entradas ?? []
  const grupos = []
  let numero = 0
  for (let i = 0; i < lista.length; i += 2) {
    const a = buscar(lista[i])
    const b = i + 1 < lista.length ? buscar(lista[i + 1]) : null
    if (b && parCompatible(a, b)) {
      grupos.push({ tipo: 'par', numero: ++numero, indices: [i, i + 1] })
    } else {
      grupos.push({ tipo: 'suelto', indices: [i] })
      if (i + 1 < lista.length) grupos.push({ tipo: 'suelto', indices: [i + 1] })
    }
  }
  return grupos
}

// Grupos de una sesión del plan armada con focos (rutina.pares): los pares son los que eligió el motor
// (elegirEjerciciosFoco), no por posición, así los saltos del principio no corren los pares. Cada ejercicio se ubica
// por su hueco (de la versión básica o con máquinas; si se cambió con "Cambiar", por el original), y dos seguidos de
// la lista forman par si sus huecos son un par de la rutina y siguen siendo compatibles. Rutinas viejas (sin pares):
// armarGrupos, por posición.
export function armarGruposPlan(entradas, rutina, buscar = delCatalogo) {
  if (!rutina?.pares || !rutina?.huecos) return armarGrupos(entradas, buscar)
  const lista = entradas ?? []
  const huecoDe = new Map()
  for (const v of [rutina.maquinas, rutina]) Object.entries(v?.huecos ?? {}).forEach(([h, id]) => huecoDe.set(id, h))
  const paresHuecos = new Set()
  for (const v of [rutina, rutina.maquinas]) {
    const inv = new Map(Object.entries(v?.huecos ?? {}).map(([h, id]) => [id, h]))
    for (const [a, b] of [...(v?.pares ?? []), ...(v?.paresCorta ?? [])]) {
      const ha = inv.get(a); const hb = inv.get(b)
      if (ha && hb) { paresHuecos.add(ha + '|' + hb); paresHuecos.add(hb + '|' + ha) }
    }
  }
  const hueco = (x) => huecoDe.get(x?.exerciseId) ?? huecoDe.get(x?.originalExerciseId) ?? null
  const grupos = []
  let numero = 0
  for (let i = 0; i < lista.length; i++) {
    const ha = hueco(lista[i]); const hb = i + 1 < lista.length ? hueco(lista[i + 1]) : null
    if (ha && hb && paresHuecos.has(ha + '|' + hb) && parCompatible(buscar(lista[i]), buscar(lista[i + 1]))) {
      grupos.push({ tipo: 'par', numero: ++numero, indices: [i, i + 1] })
      i++
    } else {
      grupos.push({ tipo: 'suelto', indices: [i] })
    }
  }
  return grupos
}

const pesado = (e) => e?.level === 'A' || e?.level === 'B'

// Descanso por defecto (segundos) del ejercicio en la posición `index`, o null si no lleva timer (primero de un par:
// se pasa directo al otro). Suelto: 120 s si es A o B, 75 s si es C o D. Segundo de un par: 120 s si alguno de los
// dos es A o B, 75 s si no. Un ejercicio sin nivel conocido cuenta como C. El descanso elegido a mano (restSecs) lo
// respeta quien llama.
export function descansoPorDefecto(index, grupos, entradas, buscar = delCatalogo) {
  const nivelDe = (i) => buscar(entradas[i]) ?? entradas[i]
  const grupo = (grupos ?? []).find(g => g.indices.includes(index))
  if (grupo?.tipo === 'par') {
    const [a, b] = grupo.indices
    if (index === a) return null
    return pesado(nivelDe(a)) || pesado(nivelDe(b)) ? DESCANSO_PESADO : DESCANSO_LIVIANO
  }
  return pesado(nivelDe(index)) ? DESCANSO_PESADO : DESCANSO_LIVIANO
}
