// Genera los informes de docs/biblioteca/ desde el catálogo y sus metadatos. Uso: node scripts/generar-biblioteca.mjs
import { writeFileSync } from 'node:fs'
import { exercises, EXERCISE_ALIASES, EXERCISE_NOMBRES_ANTERIORES, indicePorNombre, nombreActual } from '../src/data/exercises.js'
import { EXERCISE_METADATA, MUSCULOS } from '../src/data/exerciseMetadata.js'
import { EXERCISE_SOURCES } from '../src/data/exerciseSources.js'
import {
  alternativasDe, CARGAS, clasificarEjercicio, ELEMENTOS_EQUIPO, problemasAlternativa, REGIONES, VIAS_PROGRESION,
} from '../src/utils/exerciseModel.js'
import { isBasicEquip } from '../src/utils/routineGenerator.js'

const META = EXERCISE_METADATA
// Los ids van sin acentos; en el informe se escriben bien.
const ACENTOS = {
  extension: 'extensión', flexion: 'flexión', abduccion: 'abducción', aduccion: 'aducción', rotacion: 'rotación', traccion: 'tracción',
  antirrotacion: 'antirrotación', antiextension: 'antiextensión', antiinclinacion: 'antiinclinación', estabilizacion: 'estabilización',
  elevacion: 'elevación', retraccion: 'retracción', balistica: 'balística', dinamica: 'dinámica', gluteo: 'glúteo', maquina: 'máquina',
  pliometria: 'pliometría', toracica: 'torácica', biceps: 'bíceps', asimetrico: 'asimétrico',
  dorsiflexion: 'dorsiflexión', jalon: 'jalón',
}
const texto = (s) => { const t = String(s).split('_').map(p => ACENTOS[p] ?? p).join(' '); return t[0].toUpperCase() + t.slice(1) }
const musculos = (ids) => ids.map(x => MUSCULOS[x].label).join(', ') || '—'
const equipo = (m) => m.equipo.map(o => o.map(x => ELEMENTOS_EQUIPO[x]).join(' + ')).join(' **o** ')
const nombre = new Map(exercises.map(e => [e.id, e.name]))
const ref = (id) => `\`${id}\` ${nombre.get(id)}`
const lista = (ids) => ids.map(ref).join(' · ') || 'Ninguno'
const entrenables = exercises.filter(e => e.tipo !== 'movilidad')

// ─── Inconsistencias que salen de comparar los campos ────────────────────────────────────────────────────
const porNombre = indicePorNombre(exercises)
const porNombreLaxo = indicePorNombre(exercises, n => n.toLowerCase())
const NO_SON_MUSCULOS = /^(cardio|tobillo|core|core lateral|—)$/i
const BASICOS = ['sin_equipo', 'mancuernas', 'banda', 'tobilleras', 'banco', 'banco_inclinado', 'cajon_step', 'fitball', 'kettlebell', 'pared']
const inc = {
  musculo: entrenables.filter(e => !META[e.id].principales.some(x => MUSCULOS[x].grupos.includes(e.muscle))).map(e => e.id),
  lado: entrenables.filter(e => !e.unilateral && META[e.id].lado === 'unilateral').map(e => e.id),
  alterna: entrenables.filter(e => !e.unilateral && META[e.id].lado === 'alternado').map(e => e.id),
  secundario: entrenables.filter(e => NO_SON_MUSCULOS.test(e.secondary) && e.secondary !== '—').map(e => e.id),
  repetido: entrenables.filter(e => e.secondary.split(' ')[0] === e.muscle).map(e => e.id),
  altFuera: exercises.filter(e => !porNombreLaxo.has(e.alt.toLowerCase())).map(e => e.id),
  altMayus: exercises.filter(e => !porNombre.has(e.alt) && porNombreLaxo.has(e.alt.toLowerCase())).map(e => e.id),
  altMusculo: exercises.filter(e => { const a = porNombreLaxo.get(e.alt.toLowerCase()); return a && a.muscle !== e.muscle }).map(e => e.id),
  equipo: exercises.filter(e => isBasicEquip(e.equip) !== META[e.id].equipo.some(o => o.every(x => BASICOS.includes(x)))).map(e => e.id),
  lumbar: entrenables.filter(e => META[e.id].columna.cargaExterna === 'alta' && !e.cargaLumbar).map(e => e.id),
  sostenida: entrenables.filter(e => ['media', 'alta'].includes(META[e.id].columna.demandaLumbar) && !e.cargaEspaldaBaja).map(e => e.id),
}
const porConfianza = (c) => exercises.filter(e => META[e.id].confianza === c).map(e => e.id)
const conDecision = exercises.filter(e => META[e.id].decision).map(e => e.id)
const aplazados = exercises.filter(e => META[e.id].aplazado).map(e => e.id)
const variables = exercises.filter(e => META[e.id].ejecucion === 'variable').map(e => e.id)
const porRegion = (r) => exercises.filter(e => META[e.id].region === r).map(e => e.id)
const porLado = exercises.filter(e => META[e.id].porLado).map(e => e.id)
const sinAlternativa = exercises.filter(e => !META[e.id].alternativasIds.length).map(e => e.id)
const contar = (valores) => Object.entries(valores.reduce((n, v) => ({ ...n, [v]: (n[v] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])
const cuenta = (valores) => contar(valores).map(([v, n]) => `${texto(v)} ${n}`).join(' · ')

// Alternativas nuevas, con lo que cambia respecto del original.
const EQUIPO_ALT = { igual: 'mismo equipo', sin_equipo: 'sin equipo', sin_maquina: 'sin máquina', sin_barra: 'sin barra', otro: 'otro equipo' }
const ESTABILIDAD_ALT = { mas: 'exige más estabilidad', menos: 'exige menos estabilidad', igual: 'misma estabilidad' }
const alternativas = (id) => alternativasDe({ id })
  .map(a => `${ref(a.id)} (${[EQUIPO_ALT[a.equipo], ESTABILIDAD_ALT[a.estabilidad]].filter(Boolean).join(', ')})`)

// Problema del `alt` actual del catálogo, o null si es coherente. revisar: hay que reemplazarlo.
const MOTIVO = { mismo: 'es el mismo ejercicio', tipo: 'es de otro tipo', musculo: 'no comparte ningún principal', patron: 'el patrón no es compatible' }
const problemaAlt = (e) => {
  const a = porNombreLaxo.get(e.alt.toLowerCase())
  if (!a) return { grupo: 'fuera', detalle: 'No existe en el catálogo' }
  const motivos = problemasAlternativa(e.id, a.id).map(p => MOTIVO[p])
  const otra = a.muscle !== e.muscle ? `Otra categoría en pantalla (${a.muscle})` : ''
  if (motivos.length) return { grupo: 'incoherente', detalle: [otra, motivos.join(' y ')].filter(Boolean).join('; ').replace(/^./, c => c.toUpperCase()) }
  return otra ? { grupo: 'categoria', detalle: `${otra}, pero comparte un principal y el patrón es compatible: puede quedar` } : null
}
const propuestas = exercises.map(e => ({ e, p: problemaAlt(e) })).filter(x => x.p)
const delGrupo = (g) => propuestas.filter(x => x.p.grupo === g)
const familias = {}
for (const e of exercises) (familias[META[e.id].familia] ??= []).push(e.id)
const estados = (s) => exercises.filter(e => clasificarEjercicio(e).estado === s).length

// ─── Inventario ──────────────────────────────────────────────────────────────────────────────────────────
const ficha = (e) => {
  const m = META[e.id]
  const l = [`#### \`${e.id}\` · ${e.name}`, '']
  if (m.movilidad) {
    l.push(`- **En pantalla:** ${e.muscle} · ${e.group}`,
      `- **Estira o moviliza:** ${musculos(m.movilidad.estira)} (${m.movilidad.articulaciones.map(texto).join(', ')})`,
      '- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza')
  } else {
    l.push(`- **En pantalla:** ${e.muscle} · ${e.group} · secundario "${e.secondary}"`,
      `- **Principales:** ${musculos(m.principales)}`, `- **Secundarios:** ${musculos(m.secundarios)}`,
      `- **Estabilizadores:** ${musculos(m.estabilizadores)}`)
  }
  l.push(`- **Patrón anatómico:** ${texto(m.patron)}${m.acciones ? ` (${m.acciones.map(a => texto(a).toLowerCase()).join(', ')})` : ''} · **patrón del motor:** \`${e.pattern}\``)
  l.push(`- **Tipo:** ${texto(e.tipo)}${m.mecanica ? ` · ${texto(m.mecanica).toLowerCase()}` : ''} · nivel ${e.level} · se mide en ${e.unit === 'secs' ? 'segundos' : 'reps'}${e.runner ? ' · corredores' : ''}`)
  if (!m.movilidad) {
    l.push(`- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** ${m.tecnica} / ${m.estabilidad} / ${m.exigencia}`,
      `- **Columna (${m.columna.base === 'evidencia' ? 'con evidencia' : 'heurística'}):** carga externa ${m.columna.cargaExterna} · demanda lumbar sostenida ${m.columna.demandaLumbar} · estabilización del tronco ${m.columna.tronco}${e.cargaLumbar ? ' · `cargaLumbar`' : ''}${e.cargaEspaldaBaja ? ' · `cargaEspaldaBaja`' : ''}`,
      `- **Lado y apoyo:** ${texto(m.lado)} · ${texto(m.apoyo).toLowerCase()}`)
  }
  l.push(`- **Equipo:** ${equipo(m)} (catálogo: "${e.equip}")`, `- **Familia:** ${texto(m.familia)} · **alternativa actual:** ${nombreActual(e.alt)}`,
    `- **Alternativas por id:** ${alternativas(e.id).join(' · ') || 'ninguna coherente en el catálogo'}`,
    `- **Región:** ${texto(m.region).toLowerCase()} · **se cuenta por lado:** ${m.porLado ? 'sí' : 'no'}`,
    `- **Progresión (heurística):** ${m.progresion.vias.map(v => texto(v).toLowerCase()).join(' → ')} · **carga:** ${texto(m.progresion.carga).toLowerCase()}`,
    `- **Confianza:** ${m.confianza} · **fuentes:** ${m.evidencia.map(([f, r]) => `${f} (${r})`).join(', ')}`)
  if (EXERCISE_NOMBRES_ANTERIORES[e.id]) l.push(`- **Nombre anterior:** ${EXERCISE_NOMBRES_ANTERIORES[e.id].join(', ')}`)
  if (m.opciones) l.push(`- **Ejecución variable:** ${m.opciones.join(' o ')}`)
  if (m.nota) l.push(`- **Observaciones:** ${m.nota}`)
  if (m.decision) l.push(`- **Por decidir:** ${m.decision}`)
  if (m.aplazado) l.push(`- **Queda para después:** ${m.aplazado}`)
  return l.join('\n')
}
const grupos = [...new Set(exercises.map(e => (e.tipo === 'fuerza' ? e.muscle : texto(e.tipo))))]
const enGrupo = (g) => exercises.filter(e => (e.tipo === 'fuerza' ? e.muscle : texto(e.tipo)) === g)

const inventario = `# Inventario de la biblioteca de ejercicios

> Archivo generado con \`node scripts/generar-biblioteca.mjs\`. No editarlo a mano: los datos están en
> \`src/data/exerciseMetadata.js\` y \`src/data/exerciseSources.js\`. Referencias: [REFERENCIAS.md](REFERENCIAS.md).

**Estado: Fase 2 cerrada.** Los metadatos no los usa ninguna regla de la app. La clasificación está apoyada en fuentes, pero no es una validación científica: de los estudios se leyó el resumen, no el artículo completo, y de ACE y NSCA casi siempre un extracto de buscador.

## Resumen

| | Cantidad |
|---|---|
| Ejercicios | ${exercises.length} (${['fuerza', 'pliometria', 'movilidad'].map(t => `${exercises.filter(e => e.tipo === t).length} de ${texto(t).toLowerCase()}`).join(', ')}) |
| Confianza alta | ${porConfianza('alto').length} |
| Confianza media | ${porConfianza('medio').length} |
| Heurística aceptada | ${porConfianza('heuristica').length} |
| Pendientes de validación | ${porConfianza('pendiente').length} |
| Clasificación completa / parcial | ${estados('completo')} / ${estados('parcial')} |
| Con una decisión abierta | ${conDecision.length} |
| De ejecución variable | ${variables.length} |
| Con un cambio de catálogo para después | ${aplazados.length} |
${REGIONES.map(r => `| Región: ${texto(r).toLowerCase()} | ${porRegion(r).length} |`).join('\n')}
| Se cuentan por lado | ${porLado.length} |
| Sin una alternativa coherente en el catálogo | ${sinAlternativa.length} |
| Familias (las de movilidad incluidas) | ${Object.keys(familias).length} |

- **Alto:** al menos una fuente de este mismo ejercicio, más la anatomía. Un extracto de ACE solo no alcanza.
- **Medio:** fuentes de variantes cercanas, o una directa que no midió los músculos.
- **Heurística aceptada:** no se encontró una fuente directa; la clasificación se infirió y se aceptó así: ${lista(porConfianza('heuristica'))}.
- **Pendiente:** sin fuente directa y con el nombre o la ejecución sin definir.
- **Heurística:** técnica, estabilidad y exigencia son siempre criterio del motor. La columna también, salvo donde dice "con evidencia".

## A. Inconsistencias encontradas

### Músculo en pantalla que no coincide

| Ejercicio | En pantalla | Principales | Qué sigue |
|---|---|---|---|
${inc.musculo.map(id => `| ${ref(id)} | ${exercises.find(e => e.id === id).muscle} | ${musculos(META[id].principales)} | ${META[id].aplazado ?? 'Se conserva: es una tarea de tronco, y que agarre y trapecio sean los principales es inferencia'} |`).join('\n')}

### Otras

Siguen igual en el catálogo: corregirlas cambia pantallas, historial o rutinas.

| Qué | Ejercicios |
|---|---|
| Se hace por lado y dice \`unilateral: false\` | ${lista(inc.lado)} |
| Alterna lados y dice \`unilateral: false\` (puede ser a propósito) | ${lista(inc.alterna)} |
| El secundario no es un músculo ("Cardio", "Tobillo", "Core") | ${lista(inc.secundario)} |
| El secundario repite al músculo principal | ${lista(inc.repetido)} |
| La alternativa trabaja otra categoría muscular | ${lista(inc.altMusculo)} |
| La alternativa no existe en el catálogo (sin unidad, tipo ni progresión propios) | ${lista(inc.altFuera)} |
| La alternativa está escrita distinto (mayúsculas) y no se reconoce por nombre | ${lista(inc.altMayus)} |
| "Solo básico" no coincide con el equipo real | ${lista(inc.equipo)} |
| Carga externa alta en la columna sin \`cargaLumbar\` | ${lista(inc.lumbar)} |
| Demanda lumbar sostenida media o alta sin \`cargaEspaldaBaja\` | ${lista(inc.sostenida)} |

### Alternativas propuestas

Reemplazos para el \`alt\` del catálogo cuando no existe o no es coherente. **El catálogo no cambió.** Van de la más cercana a la menos, con lo que cambia de equipo y de estabilidad.

- **No existe en el catálogo:** ${delGrupo('fuera').length}
- **Existe, pero es incoherente:** ${delGrupo('incoherente').length}
- **Otra categoría en pantalla, pero coherente:** ${delGrupo('categoria').length}

| Ejercicio | \`alt\` actual | Problema | Alternativas por id |
|---|---|---|---|
${propuestas.map(({ e, p }) => `| ${ref(e.id)} | ${nombreActual(e.alt)} | ${p.detalle} | ${alternativas(e.id).join(' · ') || 'Ninguna coherente en el catálogo'} |`).join('\n')}

**Sin una alternativa coherente** (ningún otro ejercicio del catálogo comparte un principal, el tipo y el patrón): ${lista(sinAlternativa)}.

### Vistas al leer el código

- **Antirrotación y estabilización lateral figuran como \`core_rotacion\`:** ${lista(['cor_02', 'plancha-arrastre-mancuerna', 'obl_02', 'obl_03'])}. El motor puede creer que varía cuando repite un giro, o al revés.
- **\`cor_03\` Bird Dog figura como antiextensión** y trabaja sobre todo extensores y glúteo.
- **\`abi_02\` Elevación de piernas colgado:** unos 3000 N de compresión lumbar medidos y ninguna marca de espalda.
- **Zonas "Superior" e "Inferior" del abdomen:** la evidencia leída no respalda que se entrenen por separado.
- **"Evitar peso en la espalda" no cambió ninguna de 96 semanas de prueba** (2 a 5 días, 45 a 90 minutos, 6 enfoques). Solo saca \`cua_01\` e \`isq_01\`, y el plan no los elige. Sí tiene efecto en el generador.
- **\`isq_03\` Sentadilla con puntas sobre disco** está en Glúteos y la evidencia no respalda al glúteo por encima del cuádriceps. Los dos figuran como principales.
- **Niveles:** \`hom_06\` es C aunque es compuesto; \`bic_01\` es B aunque es de una sola articulación. Se conservan.
- **Ejercicios propios:** si no se elige músculo, el formulario guarda "Glúteos" y nivel C. Ese dato puede ser un valor por defecto, no una elección.

## B. Qué se amplió

- **Músculos:** ${entrenables.length} ejercicios con principales, secundarios y estabilizadores separados; ${exercises.length - entrenables.length} de movilidad con lo que estiran.
- **Patrón anatómico** en los ${exercises.length}, separado del patrón del motor.
- **Equipo** como alternativas o combinaciones, **columna** en tres ejes y **familia** de movimiento.
- **Región, conteo por lado, vías de progresión y alternativas por id** (Fase 2b) en los ${exercises.length}.
- **Correcciones al catálogo:** solo 10 nombres. El resto de los campos no cambió.

### Renombres

El nombre anterior se sigue reconociendo en el historial, las alternativas y los buscadores.

| ID | Nombre anterior | Nombre actual |
|---|---|---|
${Object.entries(EXERCISE_NOMBRES_ANTERIORES).map(([id, v]) => `| \`${id}\` | ${v.join(', ')} | ${nombre.get(id)} |`).join('\n')}

## C. Abierto

${conDecision.length ? conDecision.map(id => `- **${ref(id)}:** ${META[id].decision}`).join('\n') : 'Nada.'}

Un ejercicio con una decisión abierta figura siempre como "parcial".

## Queda para después

Ya está decidido y no depende de la clasificación. No se hizo ahora porque cambia rutinas, pantallas o historial.

### Cambios al catálogo

${aplazados.map(id => `- **${ref(id)}:** ${META[id].aplazado}`).join('\n')}
- **Ejercicio nuevo "Tijera cruzada":** paso aparte. Hoy las dos tijeras están en ${ref('abi_04')}.

### Espalda (Fase 3)

- **Marcas que faltan:** ${lista(['glut_03', 'esp_02', 'cor_05', 'cor_06', 'abi_02'])}. Los dos últimos y el paseo del granjero no tienen ninguna; el swing y el remo tienen \`cargaEspaldaBaja\`, pero no \`cargaLumbar\`.
- **Rediseñar "Evitar peso en la espalda":** hoy no cambia el plan semanal.

## D. Campos nuevos

Están en \`exerciseMetadata.js\` y se leen con \`clasificarEjercicio\` (\`utils/exerciseModel.js\`).

| Campo | Contenido |
|---|---|
| \`principales\`, \`secundarios\`, \`estabilizadores\` | Listas de músculos, sin porcentajes |
| \`movilidad\` | Qué estira y qué articulación mueve (solo movilidad) |
| \`patron\`, \`acciones\` | Patrón anatómico y acciones articulares |
| \`familia\` | Variantes del mismo movimiento |
| \`mecanica\`, \`lado\`, \`apoyo\` | Cuántas articulaciones, lateralidad real y posición |
| \`tecnica\`, \`estabilidad\`, \`exigencia\` | Heurísticas: baja, media o alta |
| \`columna\` | \`cargaExterna\`, \`demandaLumbar\`, \`tronco\` y \`base\` (evidencia o heurística) |
| \`equipo\` | Alternativas; dentro de cada una, lo que hace falta a la vez |
| \`ejecucion\`, \`opciones\` | Admite más de una forma; estabilidad y columna son las de la más exigente |
| \`region\` | ${REGIONES.map(r => `\`${r}\``).join(', ')} |
| \`porLado\` | Cada serie se hace una vez por lado y lleva más tiempo. Hoy no cambia la duración calculada |
| \`progresion\` | \`vias\` en orden de preferencia, \`carga\` (qué se incrementa) y \`base\` (siempre heurística) |
| \`alternativasIds\` | Hasta 3 ids, del más cercano al menos; \`[]\` si no hay uno coherente. \`alternativasDe\` agrega el cambio de equipo y de estabilidad |
| \`evidencia\`, \`confianza\`, \`nota\` | Respaldo e incertidumbre |
| \`decision\` | Pregunta abierta; impide que quede completo |
| \`aplazado\` | Cambio del catálogo acordado para después |

**Listas vacías:** \`[]\` es "se revisó y no hay ninguno relevante"; \`'sin_definir'\` es "no se sabe" (hoy no hay ninguna).

**Ejercicios propios y fuera del catálogo:** \`completo\` (todo definido), \`parcial\` (falta algo, o solo se conoce el músculo) o \`desconocido\`. No se asocian por el nombre ni se les inventan músculos.

### Región, lado y progresión

- **Fuera de la región que da el motor:** ${ref('cor_05')} es de cuerpo completo. El motor lo trata como core.
- **Se cuentan por lado y el catálogo dice \`unilateral: false\`:** ${lista(porLado.filter(id => !exercises.find(e => e.id === id).unilateral))}.
- **Alternan y no se cuentan por lado:** ${lista(exercises.filter(e => META[e.id].lado === 'alternado' && !META[e.id].porLado).map(e => e.id))}. Las repeticiones de los dos lados van en la misma serie.
- **Vías de progresión (cuántos ejercicios las tienen):** ${cuenta(exercises.flatMap(e => META[e.id].progresion.vias))}.
- **Primera vía:** ${cuenta(exercises.map(e => META[e.id].progresion.vias[0]))}.
- **Carga:** ${cuenta(exercises.map(e => META[e.id].progresion.carga))}.
- **Sin uso todavía:** ${[...VIAS_PROGRESION, ...CARGAS].filter(v => !exercises.some(e => META[e.id].progresion.vias.includes(v) || META[e.id].progresion.carga === v)).map(texto).join(', ') || 'ninguno'}.

### Familias

${Object.entries(familias).sort().map(([f, ids]) => `- **${texto(f)}:** ${lista(ids)}`).join('\n')}

## E. Compatibilidad con el motor

- En la Fase 2 solo cambiaron 10 nombres en \`exercises.js\`. La Fase 3 corrigió el músculo en pantalla de \`abd_02\` (Aductores) y \`adu_04\` (Cuádriceps), y el \`pattern\` de \`abd_02\` (aducción) y \`gem_06\` (dorsiflexión). \`secondary\` sigue siendo texto.
- Desde la Fase 3 el plan, el filtro "evitar peso en la espalda" y los nombres de las sesiones usan los metadatos. La progresión no.
- Un test compara los 110 ejercicios y la progresión de cada uno con una referencia calculada con el código de la Fase 1 (commit 44abfe3). Las semanas se comparan con \`scripts/simular-semanas.mjs\`.
- No se escribió nada en Firestore.

## F. Recomendaciones para la Fase 3

1. **Hecho en la Fase 3:** corregir el músculo de \`abd_02\` y \`adu_04\`, y que \`gem_06\` no cuente como gemelos.
2. **Contar el volumen por músculo del modelo**, con los principales como estímulo directo y los secundarios aparte. Cuánto vale una serie indirecta es una regla del motor: no sacarla de la EMG.
3. **No sumar \`gem_06\` como pantorrilla** ni la movilidad como volumen.
4. **Recuperación:** mirar la superposición de principales y secundarios entre días, no solo la categoría en pantalla. Ejemplo: press de banca y press de hombros comparten tríceps y deltoides anterior.
5. **Redundancia:** limitar cuántos ejercicios de una misma \`familia\` entran en una sesión.
6. **Espalda:** rediseñar el filtro con los tres ejes de \`columna\`. Ningún valor significa "seguro para una lesión".
7. **Un grupo propio para el tibial anterior**, que hoy no existe en la app.
8. **Leer los artículos completos** de los ejercicios que pasen a decidir reglas.

## Inventario por ejercicio

${grupos.map(g => `### ${g}\n\n${enGrupo(g).map(ficha).join('\n\n')}`).join('\n\n')}
`

// ─── Referencias ─────────────────────────────────────────────────────────────────────────────────────────
const usos = {}
for (const e of exercises) for (const [f, r] of META[e.id].evidencia) (usos[f] ??= []).push(`\`${e.id}\`${r === 'variante' ? ' (variante)' : ''}`)
const fuente = ([id, f]) => `#### ${id}\n\n${f.cita}${f.pmid ? ` PMID ${f.pmid}.` : ''}${f.doi ? ` DOI [${f.doi}](https://doi.org/${f.doi}).` : ''} [Enlace](${f.enlace})\n\n- **Se leyó:** ${f.acceso}\n- **Respalda:** ${f.hallazgo}\n- **Ejercicios:** ${usos[id]?.join(', ') ?? 'ninguno en particular; criterio general'}`
const deTipo = (t) => Object.entries(EXERCISE_SOURCES).filter(([, f]) => f.tipo === t)
const acceso = (a) => Object.values(EXERCISE_SOURCES).filter(f => f.acceso === a).length
const referencias = `# Referencias de la biblioteca de ejercicios

> Archivo generado con \`node scripts/generar-biblioteca.mjs\`. Inventario: [INVENTARIO.md](INVENTARIO.md).

## Cómo leerlas

- **${Object.keys(EXERCISE_SOURCES).length} fuentes**, consultadas el 18/12/2026: ${deTipo('estudio').length} estudios o revisiones de PubMed, ${deTipo('manual').length} secciones de OpenStax y ${deTipo('profesional').length} materiales de ACE y NSCA.
- **Qué se leyó:** \`texto\` (${acceso('texto')}) es la página; \`resumen\` (${acceso('resumen')}) es el resumen de PubMed, no el artículo completo; \`extracto\` (${acceso('extracto')}) es lo que mostró un buscador, sin abrir el documento.
- **Límites de acceso:** NSCA rechazó la lectura automática y ACE puso un control contra bots después de las primeras páginas. No se esquivó ninguno de los dos.
- **Relación con el ejercicio:** \`directa\`, \`variante\` (un ejercicio cercano: el resultado no se traslada en magnitud) o \`anatomia\` (la acción del músculo).
- **Confianza \`heuristica\`:** no se encontró una fuente directa y la clasificación se aceptó como inferencia.
- **Sin fuente propia:** la región sale de los músculos principales; las vías de progresión y las alternativas son criterio del motor (heurística).
- **Electromiografía:** compara actividad eléctrica. No dice cuánto se fatiga, cuánta fuerza hace ni cuánto crece un músculo (vigotsky2017). Por eso no hay porcentajes de participación.
- **Tres tipos de afirmación:** la acción de un músculo es un hecho anatómico; asignarlo a un ejercicio sin medición es una inferencia biomecánica; técnica, estabilidad, exigencia y niveles de columna sin evidencia son decisiones del motor.
- **Muestras:** muchas son chicas, de gente joven y entrenada, y a menudo solo de hombres.

## Por ejercicio

| ID | Ejercicio | Confianza | Fuentes | Variantes y limitaciones |
|---|---|---|---|---|
${exercises.map(e => { const m = META[e.id]; return `| \`${e.id}\` | ${e.name} | ${m.confianza} | ${m.evidencia.map(([f, r]) => `[${f}](#${f}) (${r})`).join(', ')} | ${[m.nota, m.opciones && `Ejecución variable: ${m.opciones.join(' o ')}.`, m.decision && `**Por decidir:** ${m.decision}`].filter(Boolean).join(' ') || '—'} |` }).join('\n')}

## Alias

El historial con un id viejo usa la clasificación del actual: ${Object.entries(EXERCISE_ALIASES).map(([a, b]) => `\`${a}\` → \`${b}\``).join(', ')}.

## Estudios y revisiones

${deTipo('estudio').map(fuente).join('\n\n')}

## Manuales

${deTipo('manual').map(fuente).join('\n\n')}

## ACE y NSCA

${deTipo('profesional').map(fuente).join('\n\n')}
`

const carpeta = new URL('../docs/biblioteca/', import.meta.url)
writeFileSync(new URL('INVENTARIO.md', carpeta), inventario)
writeFileSync(new URL('REFERENCIAS.md', carpeta), referencias)
console.log(JSON.stringify({ regiones: Object.fromEntries(REGIONES.map(r => [r, porRegion(r).length])), porLado: porLado.length, propuestas: propuestas.length, alto: porConfianza('alto').length, medio: porConfianza('medio').length, pendiente: porConfianza('pendiente').length, completo: estados('completo'), parcial: estados('parcial'), decisiones: conDecision.length, familias: Object.keys(familias).length, fuentes: Object.keys(EXERCISE_SOURCES).length }))
