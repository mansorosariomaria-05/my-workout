import { auditarSemana } from './auditor.js'
import { MAYORES, resumirSesion, zonaEn } from './musculos.js'
import { semanaParaAuditarReal } from './ejerciciosFoco.js'
import { excludedIds } from '../routineGenerator.js'
import { exercises } from '../../data/exercises.js'

const catalogo = new Set(exercises.map(e => e.id))
const clave = x => JSON.stringify([x.codigo, x.dia, x.detalle])

// Cada opción contiene los ids y series efectivos de una variante del registro.
// Una semana mixta puede fallar aunque las semanas uniformes pasen el auditor.
export function validarVariantes({ dias, hechos, diaAnterior, prioridades = [], limitadas = [], neverIds, evitarEspalda }, grupos) {
  if (!Array.isArray(neverIds)) return false
  if (!grupos.length) return true
  const excluidos = excludedIds(neverIds, evitarEspalda) ?? new Set()
  const usados = new Set()
  for (const opciones of grupos) {
    if (!opciones.length) return false
    const propios = new Set()
    for (const { ids, series } of opciones) {
      if (!ids.length || new Set(ids).size !== ids.length) return false
      for (const id of ids) {
        // H8 entre cualquier par de días, incluso no consecutivos.
        if (!catalogo.has(id) || excluidos.has(id) || usados.has(id) || !(series[id] > 0)) return false
        propios.add(id)
      }
    }
    propios.forEach(id => usados.add(id))
  }

  const auditar = lista => auditarSemana({
    prioridades, limitadas, diaAnterior,
    dias: semanaParaAuditarReal({ dias, hechos, sesiones: new Map(lista.map(s => [s.fecha, s])) }),
  }).duras
  // H4, H5 y el balance semanal H6 siguen abiertos. Solo los conflictos
  // locales consumados y las fechas ya entrenadas sin tracción son irreversibles.
  const historicas = new Set(auditar([]).filter(x =>
    (x.dia && ['H1', 'H2', 'H7'].includes(x.codigo)) ||
    (x.codigo === 'H6' && x.detalle.startsWith('Tracción en '))
  ).map(clave))
  const vistas = new Set()
  const valida = lista => {
    const k = lista.map((s, i) => grupos[i].indexOf(s)).join(',')
    if (vistas.has(k)) return true
    vistas.add(k)
    return auditar(lista).every(x => historicas.has(clave(x)))
  }

  // H1, H2, H3 y H7 son locales a un día o a dos vecinos. La racha de espalda (H2) se mira abajo, con la variante de cada
  // día que lleva espalda.
  const base = grupos.map(g => g[0])
  for (const [i, grupo] of grupos.entries()) {
    for (const a of grupo) {
      for (const b of grupos[i + 1] ?? [null]) {
        const lista = [...base]
        lista[i] = a
        if (b) lista[i + 1] = b
        if (!valida(lista)) return false
      }
    }
  }
  // H4–H6 son monotónicas por indicador. Auditar la combinación de menor
  // cobertura por músculo/zona y la peor de cada balance evita un producto 4^7.
  const resumen = new Map(grupos.flat().map(s => [s, resumirSesion([s])]))
  const indicadores = [
    ...MAYORES.map(m => r => Number(!!r.musculos[m])),
    ...prioridades.map(z => r => Number(zonaEn(z, r))),
    r => r.traccion - r.empuje,
    r => Number(r.traccion > 0),
    r => -Number(!!r.musculos.Espalda),
  ]
  return indicadores.every(puntuar => valida(grupos.map(g =>
    g.reduce((a, b) => puntuar(resumen.get(a)) <= puntuar(resumen.get(b)) ? a : b))))
}
