// Modelo muscular (musculos.js) y auditor de reglas del entrenador (auditor.js), con semanas armadas a mano.
import { describe, it, expect } from 'vitest'
import {
  ZONAS, MAYORES, MENORES, ABAJO, ARRIBA, patronPiernas, tipoArriba, pesado, resumirSesion, normalizarSesion, ejercicio,
  PATRON_PIERNAS, seriesZona, exposicionZona,
} from './musculos.js'
import { auditarSemana } from './auditor.js'
import { GRUPO_DE_MUSCULO } from '../exerciseModel.js'
import { MUSCULOS } from '../../data/exerciseMetadata.js'
import { exercises, MUSCLE_GROUPS } from '../../data/exercises.js'
import { addDays } from '../weeks.js'

const LUNES = '2026-12-14'
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
const fecha = (dia) => addDays(LUNES, DIAS.indexOf(dia))
// semana({ lun: ['glut_01', ...] | { tipo, ids, hechas, soloArriba } }): el resto, descanso. Un array = gimnasio planificado.
function semana(def) {
  return DIAS.map(d => {
    const x = def[d]
    if (!x) return { fecha: fecha(d), tipo: 'descanso', sesiones: [] }
    if (Array.isArray(x)) return { fecha: fecha(d), tipo: 'gimnasio', sesiones: [{ ids: x }] }
    return {
      fecha: fecha(d), tipo: x.tipo ?? 'gimnasio', soloArriba: x.soloArriba,
      sesiones: [...(x.ids ? [{ ids: x.ids }] : []), ...(x.hechas ?? [])],
    }
  })
}
// Entrenamiento hecho: { exercises: [{ exerciseId, sets }] } con n series de 10 reps.
const hecho = (pares) => ({ type: 'fuerza', exercises: pares.map(([exerciseId, n]) => ({ exerciseId, sets: Array.from({ length: n }, () => ({ reps: 10, weight: 20 })) })) })
const codigos = (lista) => [...new Set(lista.map(x => x.codigo))].sort()

// Semana que cumple todo: gimnasio lun, mie y vie (3 series por ejercicio), running el martes y running largo el sábado.
const LUN = ['glut_01', 'cua_03', 'esp_03', 'pec_01', 'gem_02', 'abi_02']
const MIE = ['isq_06', 'abd_04', 'esp_04', 'hom_01', 'bic_02', 'tri_02']
const VIE = ['glut_07', 'cua_08', 'isq_04', 'esp_05', 'pec_02', 'hom_02', 'gem_03', 'adu_02']
const BIEN = { lun: LUN, mar: { tipo: 'running' }, mie: MIE, vie: VIE, sab: { tipo: 'running_largo' } }
const auditar = (def, prioridades = ['gluteos']) => auditarSemana({ dias: semana(def), prioridades })

describe('modelo muscular', () => {
  it('zonas: glúteos con abductores; piernas sin abductores; las claves no cambian', () => {
    expect(Object.keys(ZONAS)).toEqual(['gluteos', 'piernas', 'espalda', 'pecho', 'hombros', 'brazos', 'abdomen'])
    expect(ZONAS.gluteos.grupos).toEqual(['Glúteos', 'Abductores'])
    expect(ZONAS.piernas.grupos).toEqual(['Cuádriceps', 'Isquios', 'Aductores', 'Gemelos'])
    expect(ZONAS.brazos.grupos).toEqual(['Bíceps', 'Tríceps'])
    expect(ZONAS.abdomen.grupos).toEqual(['Abdominales', 'Core & Estabilidad'])
    const todos = Object.values(ZONAS).flatMap(z => z.grupos)
    expect(new Set(todos).size).toBe(todos.length) // ningún grupo en dos zonas
    for (const g of todos) expect(MUSCLE_GROUPS).toContain(g)
  })
  it('mayores, menores, abajo y arriba', () => {
    expect(MAYORES).toEqual(['Glúteos', 'Cuádriceps', 'Isquios', 'Espalda', 'Pecho', 'Hombros'])
    expect(MENORES).toEqual(['Gemelos', 'Abductores', 'Aductores', 'Bíceps', 'Tríceps', 'Core'])
    expect(ABAJO).toHaveLength(6)
    expect(ARRIBA).toHaveLength(5)
  })
  it('patrón de piernas: todos los patterns de piernas del catálogo están clasificados', () => {
    expect(patronPiernas(ejercicio('glut_01'))).toBe('cadera')   // empuje de cadera
    expect(patronPiernas(ejercicio('isq_01'))).toBe('cadera')    // bisagra
    expect(patronPiernas(ejercicio('isq_06'))).toBe('cadera')    // curl femoral
    expect(patronPiernas(ejercicio('glut_10'))).toBe('cadera')   // extensión de cadera
    expect(patronPiernas(ejercicio('cua_02'))).toBe('rodilla')   // prensa (sentadilla)
    expect(patronPiernas(ejercicio('cua_07'))).toBe('rodilla')   // isométrica de cuádriceps
    expect(patronPiernas(ejercicio('glut_04'))).toBe('rodilla')  // búlgara (zancada)
    expect(patronPiernas(ejercicio('cua_08'))).toBe('rodilla')   // extensión de rodilla
    for (const id of ['abd_04', 'adu_02', 'gem_02']) expect(patronPiernas(ejercicio(id))).toBe('liviano')
    expect(patronPiernas(ejercicio('pec_01'))).toBeNull()
    const piernas = exercises.filter(e => ABAJO.includes(e.muscle) && e.tipo === 'fuerza').map(e => e.pattern)
    for (const p of piernas.filter(x => x !== 'dorsiflexion')) expect(Object.keys(PATRON_PIERNAS), p).toContain(p)
    // El tibial anterior se muestra en Gemelos, pero no cuenta como gemelos ni como liviano.
    expect(patronPiernas(ejercicio('gem_06'))).toBeNull()
    expect(resumirSesion({ ids: ['gem_06', 'esp_04'] })).toMatchObject({ musculos: { Espalda: 3 }, abajo: false })
  })
  it('tipo de arriba y pesado', () => {
    expect(tipoArriba(ejercicio('esp_04'))).toBe('traccion_horizontal')
    expect(tipoArriba(ejercicio('esp_01'))).toBe('traccion_vertical')
    for (const id of ['pec_01', 'hom_01', 'pec_03', 'pec_04', 'tri_01']) expect(tipoArriba(ejercicio(id)), id).toBe('empuje')
    for (const id of ['tri_02', 'bic_01', 'hom_02', 'esp_07']) expect(tipoArriba(ejercicio(id)), id).toBeNull()
    expect([pesado(ejercicio('glut_01')), pesado(ejercicio('cua_03')), pesado(ejercicio('cua_08'))]).toEqual([true, true, false])
  })
  it('H7 también mira la demanda lumbar de los metadatos: la sentadilla libre carga la espalda baja', () => {
    expect(resumirSesion({ ids: ['cua_01'] }).espaldaBaja).toBe(true)
    expect(resumirSesion({ ids: ['cua_03'] }).espaldaBaja).toBe(false)
    const r = auditar({ ...BIEN, mar: ['cua_01', 'esp_06'], mie: ['isq_02', 'abd_04', 'esp_04', 'hom_01', 'bic_02', 'tri_02'] })
    expect(r.duras.find(x => x.codigo === 'H7')).toMatchObject({ dias: [fecha('mar'), fecha('mie')], ejercicios: ['cua_01', 'isq_02'] })
  })
  it('dos capas: series directas (principal) y exposición (secundario, la mitad)', () => {
    const r = resumirSesion({ ids: ['glut_04', 'esp_05', 'cor_01'] }) // búlgara, remo con mancuerna, plancha
    expect(r.musculos).toEqual({ Glúteos: 3, Cuádriceps: 3, Espalda: 3, Abdominales: 3 })
    expect(r.exposicion).toEqual({ Glúteos: 3, Cuádriceps: 3, Isquios: 1.5, Aductores: 1.5, Espalda: 3, Bíceps: 1.5, Hombros: 1.5, Abdominales: 3 })
    // Un ejercicio que trabaja dos grupos de la zona suma una vez; los propios no cuentan.
    expect([seriesZona('piernas', r), exposicionZona('piernas', r), seriesZona('gluteos', r)]).toEqual([3, 3, 3])
    expect(resumirSesion(hecho([['propio-1', 3]])).exposicion).toEqual({})
  })
  it('cada músculo del modelo tiene grupo o está documentado sin grupo, y todo grupo existe en la app', () => {
    expect(Object.keys(GRUPO_DE_MUSCULO).sort()).toEqual(Object.keys(MUSCULOS).sort())
    for (const g of Object.values(GRUPO_DE_MUSCULO).filter(Boolean)) expect(MUSCLE_GROUPS).toContain(g)
  })
  it('resumen: planificada con 3 series; hecha con series reales; un músculo cuenta con 2+ series', () => {
    const plan = resumirSesion({ ids: ['glut_01', 'esp_04', 'pec_01'] })
    expect(plan.musculos).toEqual({ Glúteos: 3, Espalda: 3, Pecho: 3 })
    expect(plan.piernasPesado).toEqual(['cadera'])
    expect([plan.traccion, plan.empuje, plan.abajo, plan.arriba]).toEqual([3, 3, true, true])
    const suelta = resumirSesion(hecho([['pec_01', 1], ['cua_03', 1], ['isq_01', 4]]))
    expect(suelta.musculos).toEqual({ Isquios: 4, Glúteos: 4 }) // el peso muerto tiene los dos como principales
    expect(suelta.piernasPesado).toEqual(['cadera']) // la sentadilla de 1 serie no es pesada
    expect(suelta.espaldaBaja).toBe(true)
    expect(normalizarSesion(hecho([['pec_01', 2]])).planificada).toBe(false)
  })
})

describe('auditor: semana que cumple todo', () => {
  it('sin violaciones duras ni blandas', () => {
    expect(auditar(BIEN)).toEqual({ duras: [], blandas: [] })
  })
  it('lee las prioridades de las respuestas si no vienen aparte', () => {
    expect(auditarSemana({ dias: semana(BIEN), respuestas: { prioridades: ['gluteos'] } })).toEqual({ duras: [], blandas: [] })
  })
})

describe('auditor: cada regla dura', () => {
  it('H1: cadera pesado dos días seguidos (también rodilla)', () => {
    const r = auditar({ ...BIEN, mar: ['glut_02', 'esp_01', 'pec_03'] })
    expect(r.duras.filter(x => x.codigo === 'H1').map(x => x.detalle)).toEqual([expect.stringContaining('cadera')])
    const rod = auditar({ ...BIEN, mar: ['glut_04', 'esp_01'] })
    expect(rod.duras.some(x => x.codigo === 'H1' && x.detalle.includes('rodilla'))).toBe(true)
  })
  it('H2: pecho como principal dos días seguidos', () => {
    const r = auditar({ ...BIEN, mar: ['abd_03', 'pec_03', 'esp_01'] })
    expect(r.duras.find(x => x.codigo === 'H2')).toMatchObject({ dia: fecha('mar'), detalle: expect.stringContaining('Pecho') })
  })
  it('H2: espalda en días seguidos solo alternando horizontal ↔ vertical y sin repetir ejercicio', () => {
    // lun: jalón (vertical) → mar: remo (horizontal): permitido.
    const lunMar = (def) => auditar(def).duras.filter(x => x.codigo === 'H2' && x.dia === fecha('mar'))
    expect(lunMar({ ...BIEN, mar: ['abd_03', 'esp_06', 'gem_01'] })).toEqual([])
    // ...y el miércoles (remo, horizontal) después de un martes horizontal sí choca.
    // y además son 3 días seguidos con espalda.
    expect(auditar({ ...BIEN, mar: ['abd_03', 'esp_06', 'gem_01'] }).duras.filter(x => x.codigo === 'H2' && x.dia === fecha('mie')).map(x => x.detalle.split(' (')[0]))
      .toEqual(['Espalda dos días seguidos sin alternar tracción horizontal y vertical', 'Espalda como principal 3 días seguidos'])
    // lun: jalón (vertical) → mar: dominadas (vertical): no.
    expect(lunMar({ ...BIEN, mar: ['abd_03', 'esp_01'] })).toHaveLength(1)
  })
  it('H2: espalda 3 días seguidos es dura aunque alterne; S6: 2 días seguidos advierte', () => {
    const dia = (espalda, resto) => [espalda, ...resto]
    const tres = { lun: dia('esp_03', ['glut_01', 'pec_01']), mar: dia('esp_06', ['cua_03', 'hom_01']), mie: dia('esp_01', ['isq_06', 'bic_02']) }
    const r = auditar(tres, [])
    expect(r.duras.filter(x => x.codigo === 'H2')).toMatchObject([{ dia: fecha('mie'), dias: ['lun', 'mar', 'mie'].map(fecha), ejercicios: ['esp_03', 'esp_06', 'esp_01'] }])
    const dos = auditar({ ...tres, mie: null }, [])
    expect(dos.duras.filter(x => x.codigo === 'H2')).toEqual([])
    expect(dos.blandas.filter(x => x.codigo === 'S6')).toMatchObject([{ gravedad: 'blanda', dias: [fecha('lun'), fecha('mar')] }])
    // Un día en el medio sin espalda corta la racha.
    expect(auditar({ ...tres, mar: ['cua_03', 'hom_01'] }, []).blandas.filter(x => x.codigo === 'S6')).toEqual([])
    // El sábado y el domingo anteriores también cuentan.
    const diaAnterior = { fecha: addDays(LUNES, -1), sesiones: [hecho([['esp_06', 3]])], anterior: { fecha: addDays(LUNES, -2), sesiones: [hecho([['esp_01', 3]])] } }
    expect(auditarSemana({ dias: semana({ lun: ['glut_01', 'esp_03'] }), diaAnterior }).duras.filter(x => x.codigo === 'H2')).toHaveLength(1)
  })
  it('H6: tracción en la mitad de los días, hacia arriba; el empuje de más ya entrenado no bloquea', () => {
    const sin = ['glut_07', 'bic_02']
    const h6 = (def) => auditar(def, []).duras.filter(x => x.codigo === 'H6')
    expect(h6({ lun: ['glut_01', 'esp_03'], mie: ['cua_03', 'esp_04'], vie: sin, dom: ['cua_08', 'tri_02'] })).toEqual([])
    expect(h6({ lun: ['glut_01', 'esp_03'], mie: sin, vie: ['cua_08', 'tri_02'] })).toMatchObject([{ detalle: 'Tracción en 1 de 3 días de gimnasio (mínimo 2)' }])
    const empuje = { hechas: [hecho([['pec_01', 3], ['pec_03', 3], ['esp_04', 3]])] }
    const r = auditar({ lun: empuje, mie: ['cua_03', 'hom_01', 'esp_03'] }, [])
    expect(r.duras.filter(x => x.codigo === 'H6')).toEqual([])
    expect(r.blandas.find(x => x.codigo === 'H6')).toBeTruthy()
    // Si lo planificado suma más empuje, sí.
    expect(h6({ lun: empuje, mie: ['cua_03', 'hom_01'] })).not.toEqual([])
  })
  it('H3: sesión planificada sin abajo o sin arriba (salvo soloArriba)', () => {
    const r = auditar({ ...BIEN, vie: ['glut_07', 'cua_08', 'isq_04', 'gem_03', 'adu_02'] })
    expect(r.duras.filter(x => x.codigo === 'H3')).toMatchObject([{ codigo: 'H3', dia: fecha('vie'), detalle: expect.stringContaining('arriba') }])
    const solo = auditar({ ...BIEN, jue: { ids: ['bic_03', 'tri_03'], soloArriba: true } })
    expect(solo.duras.filter(x => x.codigo === 'H3')).toEqual([])
  })
  it('H4: un mayor que no aparece en la semana', () => {
    const r = auditar({ ...BIEN, mie: ['isq_06', 'abd_04', 'esp_04', 'bic_02', 'tri_02'], vie: VIE.filter(id => id !== 'hom_02') })
    expect(r.duras.find(x => x.codigo === 'H4')?.detalle).toContain('Hombros')
  })
  it('H5: la prioridad no está en 2 días no seguidos', () => {
    const r = auditar(BIEN, ['pecho', 'brazos'])
    expect(r.duras.filter(x => x.codigo === 'H5').map(x => x.detalle)).toEqual([expect.stringContaining('Brazos')])
  })
  it('H6: menos tracción que empuje, y más de un día sin tracción', () => {
    const r = auditar({ ...BIEN, lun: ['glut_01', 'cua_03', 'pec_01', 'pec_04', 'gem_02', 'abi_02'], mie: ['isq_06', 'abd_04', 'hom_01', 'bic_02', 'tri_02'] })
    expect(r.duras.filter(x => x.codigo === 'H6')).toHaveLength(2)
  })
  it('H7: carga en la espalda baja dos días seguidos; bisagra + remo con carga el mismo día', () => {
    const seg = auditar({ ...BIEN, mar: ['isq_02', 'esp_06'], mie: ['hiperextensiones', 'abd_04', 'esp_04', 'hom_01', 'bic_02', 'tri_02'] })
    expect(seg.duras.some(x => x.codigo === 'H7' && x.detalle.includes('seguidos'))).toBe(true)
    const mismo = auditar({ ...BIEN, mie: ['isq_01', 'abd_04', 'esp_02', 'hom_01', 'bic_02', 'tri_02'] })
    expect(mismo.duras.some(x => x.codigo === 'H7' && x.detalle.includes('mismo día'))).toBe(true)
  })
  it('H8: ejercicio repetido entre sesiones planificadas (las hechas libres no cuentan)', () => {
    const r = auditar({ ...BIEN, vie: [...VIE, 'pec_01'] })
    expect(r.duras.find(x => x.codigo === 'H8')).toMatchObject({ dia: fecha('vie'), detalle: expect.stringContaining('Press de Banca') })
    const libre = auditar({ ...BIEN, vie: { hechas: [hecho([...VIE.map(id => [id, 3]), ['pec_01', 3]])] } })
    expect(libre.duras.filter(x => x.codigo === 'H8')).toEqual([])
  })
})

describe('auditor: reglas blandas (no bloquean)', () => {
  it('S1: piernas pesadas el día antes del running largo', () => {
    const r = auditar({ ...BIEN, vie: VIE.map(id => (id === 'cua_08' ? 'cua_09' : id)) }) // Hack Squat: rodilla pesado
    expect(r.blandas.find(x => x.codigo === 'S1')).toMatchObject({ dia: fecha('vie') })
    expect(r.duras.filter(x => x.codigo === 'S1')).toEqual([])
  })
  it('S2: con 3+ días, cada menor al menos una vez; gemelos 2 veces con running', () => {
    const r = auditar({ ...BIEN, vie: VIE.filter(id => id !== 'gem_03') })
    expect(r.blandas.find(x => x.codigo === 'S2')?.detalle).toContain('Gemelos: 1 vez')
    const sinRunning = auditar({ ...BIEN, mar: null, sab: null, vie: VIE.filter(id => id !== 'gem_03') })
    expect(sinRunning.blandas.filter(x => x.codigo === 'S2')).toEqual([])
  })
  it('S3: exposición de la prioridad fuera del rango de su zona', () => {
    const r = auditar(BIEN, ['espalda'])
    expect(r.blandas.find(x => x.codigo === 'S3')).toBeUndefined() // espalda: 9 series
    const poco = auditar(BIEN, ['pecho'])
    expect(poco.blandas.find(x => x.codigo === 'S3')?.detalle).toContain('Pecho (prioridad): exposición de 7,5 en la semana, 6 series directas (entre 10 y 14)')
  })
  it('S3: glúteos con running tiene tope; un mayor con un ejercicio llega al mínimo', () => {
    const mas = { ...BIEN, mie: [...MIE, 'glut_04', 'glut_05', 'isq_05'] }
    expect(auditar(mas, []).blandas.find(x => x.codigo === 'S3')?.detalle).toContain('Glúteos: exposición de')
    expect(auditar({ ...mas, mar: null, sab: null }, []).blandas.filter(x => x.codigo === 'S3')).toEqual([])
    expect(auditar({ lun: ['cua_03', 'esp_03'] }, []).blandas.filter(x => x.codigo === 'S3').map(x => x.detalle.split(':')[0])).toEqual(['Glúteos', 'Cuádriceps', 'Isquios', 'Espalda', 'Pecho', 'Hombros'])
  })
  it('S5: el mismo mayor con exposición alta dos días seguidos, también glúteos entre rodilla y cadera', () => {
    const glut = { mar: ['cua_04', 'glut_07', 'hom_01', 'esp_03'], mie: ['glut_01', 'isq_05', 'pec_01', 'esp_04'] }
    const r = auditar(glut, [])
    expect(r.duras.filter(x => ['H1', 'H2'].includes(x.codigo))).toEqual([])
    expect(r.blandas.find(x => x.codigo === 'S5')).toMatchObject({ gravedad: 'blanda', dias: [fecha('mar'), fecha('mie')], ejercicios: ['cua_04', 'glut_07', 'glut_01', 'isq_05'] })
    expect(auditar({ mar: glut.mar, jue: glut.mie }, []).blandas.filter(x => x.codigo === 'S5')).toEqual([])
    // Con un día por debajo del umbral, no.
    expect(auditar({ ...glut, mar: ['cua_03', 'hom_01', 'esp_03'] }, []).blandas.filter(x => x.codigo === 'S5')).toEqual([])
  })
  it('S4: con 3+ días, cada mayor en 2 días', () => {
    const r = auditar({ ...BIEN, vie: VIE.filter(id => id !== 'pec_02'), mie: [...MIE, 'pec_04'] })
    expect(r.blandas.filter(x => x.codigo === 'S4')).toEqual([])
    const uno = auditar({ ...BIEN, vie: VIE.filter(id => id !== 'pec_02') })
    expect(uno.blandas.find(x => x.codigo === 'S4')?.detalle).toContain('Pecho en 1 día')
  })
})

describe('auditor: sesiones hechas', () => {
  it('lo hecho cuenta: un entrenamiento libre de pecho el martes choca con el pecho del lunes', () => {
    const r = auditar({ ...BIEN, mar: { tipo: 'running', hechas: [hecho([['pec_03', 3], ['esp_01', 3]])] } })
    expect(codigos(r.duras)).toContain('H2')
  })
  it('una serie suelta no bloquea (un músculo cuenta con 2+ series)', () => {
    const r = auditar({ ...BIEN, mar: { tipo: 'running', hechas: [hecho([['pec_03', 1]])] } })
    expect(r.duras.filter(x => x.codigo === 'H2')).toEqual([])
  })
  it('un día hecho reemplaza al planificado en la cuenta', () => {
    const r = auditar({ ...BIEN, vie: { hechas: [hecho(VIE.map(id => [id, 3]))] } })
    expect(r).toEqual({ duras: [], blandas: [] })
  })
})

describe('formato de las violaciones', () => {
  const CAMPOS = ['codigo', 'detalle', 'dia', 'dias', 'ejercicios', 'gravedad', 'sugerencia']
  // Una semana mala que dispara muchas reglas a la vez.
  const mala = auditar({
    lun: ['glut_01', 'pec_01', 'isq_01', 'esp_02'], mar: ['glut_02', 'pec_02', 'isq_02', 'glut_01'], jue: ['abi_01'],
    vie: ['cua_03', 'hom_01'], sab: { tipo: 'running_largo' },
  }, ['brazos'])
  it('todas traen código, gravedad, días, ejercicios, detalle, sugerencia y dia', () => {
    expect(codigos(mala.duras)).toEqual(expect.arrayContaining(['H1', 'H2', 'H3', 'H5', 'H6', 'H7', 'H8']))
    expect(codigos(mala.blandas)).toEqual(expect.arrayContaining(['S1', 'S2', 'S3', 'S4']))
    for (const [gravedad, lista] of [['dura', mala.duras], ['blanda', mala.blandas]]) {
      for (const x of lista) {
        expect(Object.keys(x).sort()).toEqual(CAMPOS)
        expect(x.gravedad).toBe(gravedad)
        for (const t of [x.detalle, x.sugerencia]) expect(t).toMatch(/\S/)
        for (const d of x.dias) expect(d).toMatch(/^2026-12-\d\d$/)
        for (const id of x.ejercicios) expect(ejercicio(id), id).toBeTruthy()
        if (x.dia) expect(x.dias).toContain(x.dia)
      }
    }
  })
  it('días y ejercicios responsables de cada regla', () => {
    const de = (codigo, texto = '') => [...mala.duras, ...mala.blandas].find(x => x.codigo === codigo && x.detalle.includes(texto))
    const [lun, mar, vie, sab] = ['lun', 'mar', 'vie', 'sab'].map(fecha)
    expect(de('H1')).toMatchObject({ dia: mar, dias: [lun, mar], ejercicios: ['glut_01', 'isq_01', 'glut_02', 'isq_02'] })
    expect(de('H2', 'Pecho')).toMatchObject({ dia: mar, dias: [lun, mar], ejercicios: ['pec_01', 'pec_02'] })
    expect(de('H7', 'mismo día')).toMatchObject({ dias: [lun], ejercicios: ['isq_01', 'esp_02'] })
    expect(de('H8')).toMatchObject({ dia: mar, dias: [lun, mar], ejercicios: ['glut_01'] })
    expect(de('S1')).toMatchObject({ dia: vie, dias: [vie, sab], ejercicios: ['cua_03'] })
    expect(de('H5')).toMatchObject({ dia: null, dias: [], ejercicios: [] })
    expect(de('H6', 'días de gimnasio').dias).toEqual([mar, fecha('jue'), vie])
  })
  it('una prioridad limitada informa H5 como blanda', () => {
    const dias = semana({ lun: ['glut_01', 'esp_04'], jue: ['cua_03', 'esp_03'] })
    expect(codigos(auditarSemana({ dias, prioridades: ['pecho'] }).duras)).toContain('H5')
    const r = auditarSemana({ dias, prioridades: ['pecho'], limitadas: ['pecho'] })
    expect(codigos(r.duras)).not.toContain('H5')
    expect(r.blandas.find(x => x.codigo === 'H5')).toMatchObject({ gravedad: 'blanda', dia: null })
  })
})
