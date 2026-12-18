# Inventario de la biblioteca de ejercicios

> Archivo generado con `node scripts/generar-biblioteca.mjs`. No editarlo a mano: los datos están en
> `src/data/exerciseMetadata.js` y `src/data/exerciseSources.js`. Referencias: [REFERENCIAS.md](REFERENCIAS.md).

**Estado: Fase 2 cerrada.** Los metadatos no los usa ninguna regla de la app. La clasificación está apoyada en fuentes, pero no es una validación científica: de los estudios se leyó el resumen, no el artículo completo, y de ACE y NSCA casi siempre un extracto de buscador.

## Resumen

| | Cantidad |
|---|---|
| Ejercicios | 110 (92 de fuerza, 7 de pliometría, 11 de movilidad) |
| Confianza alta | 58 |
| Confianza media | 50 |
| Heurística aceptada | 2 |
| Pendientes de validación | 0 |
| Clasificación completa / parcial | 110 / 0 |
| Con una decisión abierta | 0 |
| De ejecución variable | 8 |
| Con un cambio de catálogo para después | 4 |
| Región: inferior | 52 |
| Región: superior | 27 |
| Región: core | 19 |
| Región: cuerpo completo | 1 |
| Región: movilidad | 11 |
| Se cuentan por lado | 35 |
| Sin una alternativa coherente en el catálogo | 7 |
| Familias (las de movilidad incluidas) | 47 |

- **Alto:** al menos una fuente de este mismo ejercicio, más la anatomía. Un extracto de ACE solo no alcanza.
- **Medio:** fuentes de variantes cercanas, o una directa que no midió los músculos.
- **Heurística aceptada:** no se encontró una fuente directa; la clasificación se infirió y se aceptó así: `cor_04` Hollow Body Hold · `mov_01` 90/90 de cadera (por lado).
- **Pendiente:** sin fuente directa y con el nombre o la ejecución sin definir.
- **Heurística:** técnica, estabilidad y exigencia son siempre criterio del motor. La columna también, salvo donde dice "con evidencia".

## A. Inconsistencias encontradas

### Músculo en pantalla que no coincide

| Ejercicio | En pantalla | Principales | Qué sigue |
|---|---|---|---|
| `abd_02` Apertura y cierre de piernas con tobilleras | Abductores | Aductores | Fase 3: cambiar el músculo en pantalla (hoy Abductores; trabaja los aductores). |
| `adu_04` Sentadilla sumo con mancuerna | Aductores | Cuádriceps, Glúteo mayor | Fase 3: cambiar el músculo en pantalla (hoy Aductores; trabaja sobre todo cuádriceps y glúteo). |
| `gem_06` Elevación de tibial anterior | Gemelos | Tibial anterior | Fase 3: cambiar el músculo en pantalla (hoy Gemelos; el tibial anterior es el antagonista y la app no tiene un grupo para él). |
| `cor_05` Paseo del granjero | Core & Estabilidad | Flexores del antebrazo (agarre), Trapecio superior | Se conserva: es una tarea de tronco, y que agarre y trapecio sean los principales es inferencia |

### Otras

Siguen igual en el catálogo: corregirlas cambia pantallas, historial o rutinas.

| Qué | Ejercicios |
|---|---|
| Se hace por lado y dice `unilateral: false` | `glut_10` Patada de glúteo · `abd_03` Abducción en cuadrupedia · `abd_04` Hip Abduction de pie con banda · `glut_09` Clamshell · `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) · `glut_abd_pausa` Plancha lateral en banco con abducción · `obl_03` Plancha lateral · `cor_02` Press Pallof |
| Alterna lados y dice `unilateral: false` (puede ser a propósito) | `abd_01` Caminata lateral con banda · `abs_02` Plancha arriba-abajo · `abs_04` Bicycle Crunch · `abs_05` One arm toe touch · `abi_01` Mountain Climber · `abi_04` Tijeras (frontal o cruzada) · `obl_01` Giros rusos · `obl_02` Rolling Plank · `obl_04` Dead Bug · `cor_03` Bird Dog · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna · `pli_06` Bounds (zancadas saltadas largas) · `pli_07` Skipping |
| El secundario no es un músculo ("Cardio", "Tobillo", "Core") | `glut_03` Kettlebell swing · `isq_04` Curl femoral fitball · `isq_08` Nordic Curl · `cua_06` Sentadilla con talones sobre disco · `abd_03` Abducción en cuadrupedia · `glut_09` Clamshell · `adu_03` Aducción de pie con banda o polea · `gem_01` Salto a la soga · `gem_05` Elevación de talones a una pierna · `gem_06` Elevación de tibial anterior · `hom_06` Press de hombros unilateral · `abs_03` Crunch · `abi_01` Mountain Climber · `abi_03` Reverse Crunch · `obl_02` Rolling Plank · `obl_03` Plancha lateral · `obl_04` Dead Bug · `pli_01` Pogos (saltos de tobillo) |
| El secundario repite al músculo principal | `gem_03` Elevación de talones sentada · `tri_02` Copa tríceps · `tri_03` Kick-back tríceps · `tri_04` Extensión de tríceps con banda hacia abajo · `tri_05` Press Francés · `tri_06` Extensión en Polea · `bic_04` Curl concentrado |
| La alternativa trabaja otra categoría muscular | `glut_03` Kettlebell swing · `glut_04` Sentadillas búlgaras · `isq_03` Sentadilla con puntas sobre disco · `isq_05` Puente pies elevados · `adu_04` Sentadilla sumo con mancuerna · `abs_02` Plancha arriba-abajo · `cor_02` Press Pallof · `cor_06` Paseo de maleta |
| La alternativa no existe en el catálogo (sin unidad, tipo ni progresión propios) | `glut_02` Hip Thrust a una pierna · `glut_06` Zancadas atrás · `glut_07` Puente de Glúteo · `glut_10` Patada de glúteo · `glut_reverse_frog` Reverse frog en banco · `hiperextensiones` Hiperextensiones · `cua_03` Sentadilla goblet · `cua_04` Estocada en el lugar · `abd_01` Caminata lateral con banda · `abd_02` Apertura y cierre de piernas con tobilleras · `abd_03` Abducción en cuadrupedia · `abd_04` Hip Abduction de pie con banda · `glut_09` Clamshell · `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) · `gem_01` Salto a la soga · `gem_02` Elevación de talones de pie · `gem_03` Elevación de talones sentada · `gem_04` Prensa en punta de pies · `gem_06` Elevación de tibial anterior · `esp_05` Remo con Mancuerna · `esp_07` Face Pull · `cruces-polea` Cruces en Polea · `pec_02` Press inclinado mancuernas · `pec_03` Flexiones de brazos · `pec_04` Aperturas mancuernas · `hom_01` Press hombros · `hom_02` Elevaciones laterales · `hom_03` Vuelo posterior · `tri_01` Fondos de banco · `tri_02` Copa tríceps · `tri_03` Kick-back tríceps · `tri_04` Extensión de tríceps con banda hacia abajo · `bic_02` Curl mancuernas · `bic_03` Curl martillo · `bic_04` Curl concentrado · `abs_04` Bicycle Crunch · `abi_01` Mountain Climber · `abi_04` Tijeras (frontal o cruzada) · `obl_01` Giros rusos · `obl_02` Rolling Plank · `obl_03` Plancha lateral · `obl_04` Dead Bug · `cor_01` La Plancha · `cor_03` Bird Dog |
| La alternativa está escrita distinto (mayúsculas) y no se reconoce por nombre | `cua_07` Sentadilla isométrica |
| "Solo básico" no coincide con el equipo real | `isq_03` Sentadilla con puntas sobre disco · `isq_08` Nordic Curl |
| Carga externa alta en la columna sin `cargaLumbar` | `glut_03` Kettlebell swing · `esp_02` Remo con barra · `cor_05` Paseo del granjero · `cor_06` Paseo de maleta |
| Demanda lumbar sostenida media o alta sin `cargaEspaldaBaja` | `glut_01` Hip Thrust · `glut_10` Patada de glúteo · `cua_01` Sentadilla Libre · `cua_03` Sentadilla goblet · `cua_06` Sentadilla con talones sobre disco · `glut_abd_pausa` Plancha lateral en banco con abducción · `adu_01` Plancha Copenhague · `adu_04` Sentadilla sumo con mancuerna · `esp_04` Remo polea baja · `hom_01` Press hombros · `hom_03` Vuelo posterior · `hom_05` Arnold Press · `hom_06` Press de hombros unilateral · `tri_03` Kick-back tríceps · `obl_01` Giros rusos · `cor_05` Paseo del granjero · `cor_06` Paseo de maleta |

### Alternativas propuestas

Reemplazos para el `alt` del catálogo cuando no existe o no es coherente. **El catálogo no cambió.** Van de la más cercana a la menos, con lo que cambia de equipo y de estabilidad.

- **No existe en el catálogo:** 44
- **Existe, pero es incoherente:** 5
- **Otra categoría en pantalla, pero coherente:** 8

| Ejercicio | `alt` actual | Problema | Alternativas por id |
|---|---|---|---|
| `glut_02` Hip Thrust a una pierna | Puente de Glúteo unilateral | No existe en el catálogo | `glut_01` Hip Thrust (mismo equipo, exige menos estabilidad) · `glut_07` Puente de Glúteo (sin equipo, exige menos estabilidad) |
| `glut_03` Kettlebell swing | Peso muerto B-stance | Otra categoría en pantalla (Isquios), pero comparte un principal y el patrón es compatible: puede quedar | `isq_02` Peso muerto B-stance (otro equipo, exige más estabilidad) · `landmine-rdl` Landmine RDL (otro equipo, misma estabilidad) · `isq_01` Peso muerto convencional (otro equipo, misma estabilidad) |
| `glut_04` Sentadillas búlgaras | Estocada en el lugar | Otra categoría en pantalla (Cuádriceps), pero comparte un principal y el patrón es compatible: puede quedar | `cua_04` Estocada en el lugar (otro equipo, misma estabilidad) · `glut_06` Zancadas atrás (otro equipo, misma estabilidad) · `glut_05` Step-ups al cajón alto (otro equipo, misma estabilidad) |
| `glut_06` Zancadas atrás | Estocada sin peso | No existe en el catálogo | `cua_04` Estocada en el lugar (mismo equipo, misma estabilidad) · `cua_05` Estocadas caminando (mismo equipo, misma estabilidad) · `glut_05` Step-ups al cajón alto (otro equipo, misma estabilidad) |
| `glut_07` Puente de Glúteo | Hip Thrust con mancuerna | No existe en el catálogo | `isq_05` Puente pies elevados (otro equipo, exige más estabilidad) · `glut_01` Hip Thrust (otro equipo, exige más estabilidad) · `glut_reverse_frog` Reverse frog en banco (otro equipo, misma estabilidad) |
| `glut_10` Patada de glúteo | Patada en cuadrupedia sin peso | No existe en el catálogo | `glut_07` Puente de Glúteo (sin equipo, exige menos estabilidad) · `glut_reverse_frog` Reverse frog en banco (otro equipo, exige menos estabilidad) · `glut_02` Hip Thrust a una pierna (otro equipo, exige más estabilidad) |
| `glut_reverse_frog` Reverse frog en banco | Patada de glúteo en cuadrupedia | No existe en el catálogo | `glut_10` Patada de glúteo (otro equipo, exige más estabilidad) · `glut_07` Puente de Glúteo (sin equipo, misma estabilidad) |
| `isq_03` Sentadilla con puntas sobre disco | Sentadilla goblet | Otra categoría en pantalla (Cuádriceps), pero comparte un principal y el patrón es compatible: puede quedar | `cua_03` Sentadilla goblet (otro equipo, misma estabilidad) · `cua_06` Sentadilla con talones sobre disco (mismo equipo, misma estabilidad) · `cua_01` Sentadilla Libre (otro equipo, exige más estabilidad) |
| `isq_04` Curl femoral fitball | Puente pies elevados | El patrón no es compatible | `isq_06` Curl femoral acostado (otro equipo, exige menos estabilidad) · `isq_08` Nordic Curl (otro equipo, exige menos estabilidad) |
| `isq_05` Puente pies elevados | Puente de Glúteo | Otra categoría en pantalla (Glúteos), pero comparte un principal y el patrón es compatible: puede quedar | `glut_07` Puente de Glúteo (sin equipo, exige menos estabilidad) · `glut_01` Hip Thrust (otro equipo, misma estabilidad) |
| `hiperextensiones` Hiperextensiones | Buenos días con mancuerna | No existe en el catálogo | `landmine-rdl` Landmine RDL (otro equipo, exige más estabilidad) · `isq_02` Peso muerto B-stance (otro equipo, exige más estabilidad) · `isq_05` Puente pies elevados (otro equipo, exige más estabilidad) |
| `cua_03` Sentadilla goblet | Sentadilla sin peso | No existe en el catálogo | `cua_06` Sentadilla con talones sobre disco (otro equipo, misma estabilidad) · `cua_01` Sentadilla Libre (otro equipo, exige más estabilidad) · `cua_02` Prensa (otro equipo, exige menos estabilidad) |
| `cua_04` Estocada en el lugar | Estocada sin peso | No existe en el catálogo | `glut_06` Zancadas atrás (mismo equipo, misma estabilidad) · `glut_04` Sentadillas búlgaras (otro equipo, misma estabilidad) · `cua_05` Estocadas caminando (mismo equipo, misma estabilidad) |
| `abd_01` Caminata lateral con banda | Paso lateral sin banda | No existe en el catálogo | `abd_04` Hip Abduction de pie con banda (mismo equipo, misma estabilidad) · `glut_09` Clamshell (mismo equipo, exige menos estabilidad) · `glut_08` Abducción con banda (mismo equipo, misma estabilidad) |
| `abd_02` Apertura y cierre de piernas con tobilleras | Abducción lateral en suelo | No existe en el catálogo | `adu_02` Aducción en máquina (otro equipo, misma estabilidad) · `adu_03` Aducción de pie con banda o polea (otro equipo, exige más estabilidad) · `adu_01` Plancha Copenhague (otro equipo, exige más estabilidad) |
| `abd_03` Abducción en cuadrupedia | Abducción sin tobilleras | No existe en el catálogo | `glut_09` Clamshell (otro equipo, exige menos estabilidad) · `abd_04` Hip Abduction de pie con banda (otro equipo, misma estabilidad) · `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) (mismo equipo, misma estabilidad) |
| `abd_04` Hip Abduction de pie con banda | Abducción lateral en suelo | No existe en el catálogo | `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) (otro equipo, misma estabilidad) · `abd_01` Caminata lateral con banda (mismo equipo, misma estabilidad) · `glut_09` Clamshell (mismo equipo, exige menos estabilidad) |
| `glut_09` Clamshell | Clamshell sin banda | No existe en el catálogo | `glut_08` Abducción con banda (mismo equipo, exige más estabilidad) · `abd_03` Abducción en cuadrupedia (otro equipo, exige más estabilidad) · `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) (otro equipo, exige más estabilidad) |
| `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) | Abducción en suelo con banda | No existe en el catálogo | `abd_04` Hip Abduction de pie con banda (otro equipo, misma estabilidad) · `abd_03` Abducción en cuadrupedia (mismo equipo, misma estabilidad) · `glut_09` Clamshell (otro equipo, exige menos estabilidad) |
| `adu_04` Sentadilla sumo con mancuerna | Sentadilla goblet | Otra categoría en pantalla (Cuádriceps), pero comparte un principal y el patrón es compatible: puede quedar | `cua_03` Sentadilla goblet (mismo equipo, misma estabilidad) · `cua_06` Sentadilla con talones sobre disco (otro equipo, misma estabilidad) · `cua_01` Sentadilla Libre (otro equipo, exige más estabilidad) |
| `gem_01` Salto a la soga | Salto en el lugar | No existe en el catálogo | Ninguna coherente en el catálogo |
| `gem_02` Elevación de talones de pie | Elevación en suelo | No existe en el catálogo | `gem_05` Elevación de talones a una pierna (mismo equipo, exige más estabilidad) · `gem_04` Prensa en punta de pies (otro equipo, exige menos estabilidad) · `gem_03` Elevación de talones sentada (otro equipo, exige menos estabilidad) |
| `gem_03` Elevación de talones sentada | Elevación en suelo | No existe en el catálogo | `gem_04` Prensa en punta de pies (otro equipo, misma estabilidad) · `gem_02` Elevación de talones de pie (otro equipo, exige más estabilidad) |
| `gem_04` Prensa en punta de pies | Elevación de talones en suelo | No existe en el catálogo | `gem_02` Elevación de talones de pie (sin máquina, exige más estabilidad) · `gem_05` Elevación de talones a una pierna (sin máquina, exige más estabilidad) |
| `gem_06` Elevación de tibial anterior | Caminata en talones | No existe en el catálogo | Ninguna coherente en el catálogo |
| `esp_05` Remo con Mancuerna | Remo en polea | No existe en el catálogo | `esp_06` Remo en prono (mismo equipo, exige menos estabilidad) · `esp_04` Remo polea baja (otro equipo, exige menos estabilidad) · `esp_02` Remo con barra (otro equipo, misma estabilidad) |
| `esp_07` Face Pull | Face Pull con banda | No existe en el catálogo | `hom_03` Vuelo posterior (otro equipo, exige más estabilidad) · `esp_06` Remo en prono (otro equipo, misma estabilidad) |
| `cruces-polea` Cruces en Polea | Aperturas con Mancuernas | No existe en el catálogo | `pec_04` Aperturas mancuernas (sin máquina, misma estabilidad) · `pec_03` Flexiones de brazos (sin equipo, misma estabilidad) |
| `pec_02` Press inclinado mancuernas | Flexiones inclinadas | No existe en el catálogo | `pec_01` Press de Banca (otro equipo, misma estabilidad) · `pec_03` Flexiones de brazos (sin equipo, misma estabilidad) |
| `pec_03` Flexiones de brazos | Flexiones en rodillas | No existe en el catálogo | `pec_01` Press de Banca (otro equipo, misma estabilidad) · `pec_02` Press inclinado mancuernas (otro equipo, misma estabilidad) |
| `pec_04` Aperturas mancuernas | Aperturas en suelo | No existe en el catálogo | `cruces-polea` Cruces en Polea (otro equipo, misma estabilidad) · `pec_03` Flexiones de brazos (sin equipo, misma estabilidad) · `pec_01` Press de Banca (otro equipo, misma estabilidad) |
| `hom_01` Press hombros | Press con banda | No existe en el catálogo | `hom_05` Arnold Press (mismo equipo, misma estabilidad) · `hom_06` Press de hombros unilateral (mismo equipo, exige más estabilidad) |
| `hom_02` Elevaciones laterales | Elevaciones con banda | No existe en el catálogo | `hom_01` Press hombros (mismo equipo, exige más estabilidad) · `hom_05` Arnold Press (mismo equipo, exige más estabilidad) |
| `hom_03` Vuelo posterior | Vuelo posterior con banda | No existe en el catálogo | `esp_07` Face Pull (otro equipo, exige menos estabilidad) |
| `tri_01` Fondos de banco | Fondos en suelo | No existe en el catálogo | `tri_04` Extensión de tríceps con banda hacia abajo (otro equipo, misma estabilidad) · `tri_06` Extensión en Polea (otro equipo, misma estabilidad) · `tri_05` Press Francés (otro equipo, exige más estabilidad) |
| `tri_02` Copa tríceps | Copa con banda | No existe en el catálogo | `tri_05` Press Francés (otro equipo, exige más estabilidad) · `tri_06` Extensión en Polea (otro equipo, misma estabilidad) · `tri_04` Extensión de tríceps con banda hacia abajo (otro equipo, misma estabilidad) |
| `tri_03` Kick-back tríceps | Extensión con banda | No existe en el catálogo | `tri_04` Extensión de tríceps con banda hacia abajo (otro equipo, exige menos estabilidad) · `tri_06` Extensión en Polea (otro equipo, exige menos estabilidad) · `tri_02` Copa tríceps (mismo equipo, exige menos estabilidad) |
| `tri_04` Extensión de tríceps con banda hacia abajo | Tríceps banda | No existe en el catálogo | `tri_06` Extensión en Polea (otro equipo, misma estabilidad) · `tri_03` Kick-back tríceps (otro equipo, exige más estabilidad) · `tri_02` Copa tríceps (otro equipo, misma estabilidad) |
| `bic_02` Curl mancuernas | Curl con banda | No existe en el catálogo | `bic_01` Curl en barra Z (otro equipo, misma estabilidad) · `bic_03` Curl martillo (mismo equipo, misma estabilidad) · `bic_04` Curl concentrado (otro equipo, misma estabilidad) |
| `bic_03` Curl martillo | Curl martillo con banda | No existe en el catálogo | `bic_02` Curl mancuernas (mismo equipo, misma estabilidad) · `bic_01` Curl en barra Z (otro equipo, misma estabilidad) |
| `bic_04` Curl concentrado | Curl con banda | No existe en el catálogo | `bic_02` Curl mancuernas (otro equipo, misma estabilidad) · `bic_01` Curl en barra Z (otro equipo, misma estabilidad) |
| `abs_02` Plancha arriba-abajo | La Plancha | Otra categoría en pantalla (Core & Estabilidad), pero comparte un principal y el patrón es compatible: puede quedar | `cor_01` La Plancha (mismo equipo, exige menos estabilidad) · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna (otro equipo, misma estabilidad) · `abi_01` Mountain Climber (mismo equipo, exige menos estabilidad) |
| `abs_04` Bicycle Crunch | Bicycle lento | No existe en el catálogo | `abs_05` One arm toe touch (mismo equipo, misma estabilidad) · `obl_01` Giros rusos (mismo equipo, exige más estabilidad) · `abs_03` Crunch (mismo equipo, misma estabilidad) |
| `abi_01` Mountain Climber | Mountain Climber lento | No existe en el catálogo | `abs_02` Plancha arriba-abajo (mismo equipo, exige más estabilidad) · `cor_01` La Plancha (mismo equipo, misma estabilidad) |
| `abi_04` Tijeras (frontal o cruzada) | Scissors lento | No existe en el catálogo | `abi_03` Reverse Crunch (mismo equipo, exige menos estabilidad) · `abi_02` Elevación de piernas colgado (otro equipo, misma estabilidad) |
| `obl_01` Giros rusos | Giros sin peso | No existe en el catálogo | `abs_04` Bicycle Crunch (mismo equipo, exige menos estabilidad) · `abs_05` One arm toe touch (mismo equipo, exige menos estabilidad) |
| `obl_02` Rolling Plank | Plancha lateral estática | No existe en el catálogo | `obl_03` Plancha lateral (mismo equipo, exige menos estabilidad) · `abs_02` Plancha arriba-abajo (mismo equipo, misma estabilidad) · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna (otro equipo, misma estabilidad) |
| `obl_03` Plancha lateral | Plancha lateral rodilla | No existe en el catálogo | `obl_02` Rolling Plank (mismo equipo, exige más estabilidad) · `cor_06` Paseo de maleta (otro equipo, exige más estabilidad) · `cor_02` Press Pallof (otro equipo, misma estabilidad) |
| `obl_04` Dead Bug | Dead Bug simplificado | No existe en el catálogo | `cor_04` Hollow Body Hold (mismo equipo, misma estabilidad) · `cor_01` La Plancha (mismo equipo, misma estabilidad) |
| `cor_01` La Plancha | Plancha en rodillas | No existe en el catálogo | `cor_04` Hollow Body Hold (mismo equipo, misma estabilidad) · `abs_02` Plancha arriba-abajo (mismo equipo, exige más estabilidad) · `obl_04` Dead Bug (mismo equipo, misma estabilidad) |
| `cor_02` Press Pallof | Plancha lateral | Otra categoría en pantalla (Abdominales), pero comparte un principal y el patrón es compatible: puede quedar | `obl_03` Plancha lateral (sin equipo, misma estabilidad) · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna (otro equipo, exige más estabilidad) · `obl_02` Rolling Plank (sin equipo, exige más estabilidad) |
| `cor_03` Bird Dog | Bird Dog simplificado | No existe en el catálogo | Ninguna coherente en el catálogo |
| `cor_05` Paseo del granjero | La Plancha | No comparte ningún principal | Ninguna coherente en el catálogo |
| `cor_06` Paseo de maleta | Plancha lateral | Otra categoría en pantalla (Abdominales), pero comparte un principal y el patrón es compatible: puede quedar | `obl_03` Plancha lateral (sin equipo, exige menos estabilidad) · `cor_02` Press Pallof (otro equipo, exige menos estabilidad) |
| `mov_07` Estiramiento de isquios (por lado) | Paloma (por lado) | No comparte ningún principal | Ninguna coherente en el catálogo |
| `mov_10` Apertura de pecho en pared (por lado) | Estiramiento de hombro cruzado (por lado) | No comparte ningún principal | Ninguna coherente en el catálogo |
| `mov_11` Estiramiento de hombro cruzado (por lado) | Apertura de pecho en pared (por lado) | No comparte ningún principal | Ninguna coherente en el catálogo |

**Sin una alternativa coherente** (ningún otro ejercicio del catálogo comparte un principal, el tipo y el patrón): `gem_01` Salto a la soga · `gem_06` Elevación de tibial anterior · `cor_03` Bird Dog · `cor_05` Paseo del granjero · `mov_07` Estiramiento de isquios (por lado) · `mov_10` Apertura de pecho en pared (por lado) · `mov_11` Estiramiento de hombro cruzado (por lado).

### Vistas al leer el código

- **Antirrotación y estabilización lateral figuran como `core_rotacion`:** `cor_02` Press Pallof · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna · `obl_02` Rolling Plank · `obl_03` Plancha lateral. El motor puede creer que varía cuando repite un giro, o al revés.
- **`cor_03` Bird Dog figura como antiextensión** y trabaja sobre todo extensores y glúteo.
- **`abi_02` Elevación de piernas colgado:** unos 3000 N de compresión lumbar medidos y ninguna marca de espalda.
- **Zonas "Superior" e "Inferior" del abdomen:** la evidencia leída no respalda que se entrenen por separado.
- **"Evitar peso en la espalda" no cambió ninguna de 96 semanas de prueba** (2 a 5 días, 45 a 90 minutos, 6 enfoques). Solo saca `cua_01` e `isq_01`, y el plan no los elige. Sí tiene efecto en el generador.
- **`isq_03` Sentadilla con puntas sobre disco** está en Glúteos y la evidencia no respalda al glúteo por encima del cuádriceps. Los dos figuran como principales.
- **Niveles:** `hom_06` es C aunque es compuesto; `bic_01` es B aunque es de una sola articulación. Se conservan.
- **Ejercicios propios:** si no se elige músculo, el formulario guarda "Glúteos" y nivel C. Ese dato puede ser un valor por defecto, no una elección.

## B. Qué se amplió

- **Músculos:** 99 ejercicios con principales, secundarios y estabilizadores separados; 11 de movilidad con lo que estiran.
- **Patrón anatómico** en los 110, separado del patrón del motor.
- **Equipo** como alternativas o combinaciones, **columna** en tres ejes y **familia** de movimiento.
- **Región, conteo por lado, vías de progresión y alternativas por id** (Fase 2b) en los 110.
- **Correcciones al catálogo:** solo 10 nombres. El resto de los campos no cambió.

### Renombres

El nombre anterior se sigue reconociendo en el historial, las alternativas y los buscadores.

| ID | Nombre anterior | Nombre actual |
|---|---|---|
| `isq_01` | Peso Muerto | Peso muerto convencional |
| `isq_03` | Sentadilla punta pies elevados | Sentadilla con puntas sobre disco |
| `cua_06` | Sentadilla talones elevados | Sentadilla con talones sobre disco |
| `glut_reverse_frog` | Reverse Frog | Reverse frog en banco |
| `glut_abd_pausa` | Abducción con pausa | Plancha lateral en banco con abducción |
| `tri_04` | Tríceps banda elástica | Extensión de tríceps con banda hacia abajo |
| `abs_02` | Plancha con flexión | Plancha arriba-abajo |
| `abd_02` | Abducción piernas tobilleras | Apertura y cierre de piernas con tobilleras |
| `glut_patada_lateral` | Patada lateral con tobillera | Patada lateral con tobillera (de pie o de costado) |
| `abi_04` | Scissors Abs | Tijeras (frontal o cruzada) |

## C. Abierto

Nada.

Un ejercicio con una decisión abierta figura siempre como "parcial".

## Queda para después

Ya está decidido y no depende de la clasificación. No se hizo ahora porque cambia rutinas, pantallas o historial.

### Cambios al catálogo

- **`abd_02` Apertura y cierre de piernas con tobilleras:** Fase 3: cambiar el músculo en pantalla (hoy Abductores; trabaja los aductores).
- **`adu_04` Sentadilla sumo con mancuerna:** Fase 3: cambiar el músculo en pantalla (hoy Aductores; trabaja sobre todo cuádriceps y glúteo).
- **`gem_01` Salto a la soga:** Paso aparte: pasarlo de fuerza a pliometría, porque cambia las rutinas automáticas.
- **`gem_06` Elevación de tibial anterior:** Fase 3: cambiar el músculo en pantalla (hoy Gemelos; el tibial anterior es el antagonista y la app no tiene un grupo para él).
- **Ejercicio nuevo "Tijera cruzada":** paso aparte. Hoy las dos tijeras están en `abi_04` Tijeras (frontal o cruzada).

### Espalda (Fase 3)

- **Marcas que faltan:** `glut_03` Kettlebell swing · `esp_02` Remo con barra · `cor_05` Paseo del granjero · `cor_06` Paseo de maleta · `abi_02` Elevación de piernas colgado. Los dos últimos y el paseo del granjero no tienen ninguna; el swing y el remo tienen `cargaEspaldaBaja`, pero no `cargaLumbar`.
- **Rediseñar "Evitar peso en la espalda":** hoy no cambia el plan semanal.

## D. Campos nuevos

Están en `exerciseMetadata.js` y se leen con `clasificarEjercicio` (`utils/exerciseModel.js`).

| Campo | Contenido |
|---|---|
| `principales`, `secundarios`, `estabilizadores` | Listas de músculos, sin porcentajes |
| `movilidad` | Qué estira y qué articulación mueve (solo movilidad) |
| `patron`, `acciones` | Patrón anatómico y acciones articulares |
| `familia` | Variantes del mismo movimiento |
| `mecanica`, `lado`, `apoyo` | Cuántas articulaciones, lateralidad real y posición |
| `tecnica`, `estabilidad`, `exigencia` | Heurísticas: baja, media o alta |
| `columna` | `cargaExterna`, `demandaLumbar`, `tronco` y `base` (evidencia o heurística) |
| `equipo` | Alternativas; dentro de cada una, lo que hace falta a la vez |
| `ejecucion`, `opciones` | Admite más de una forma; estabilidad y columna son las de la más exigente |
| `region` | `inferior`, `superior`, `core`, `cuerpo_completo`, `movilidad` |
| `porLado` | Cada serie se hace una vez por lado y lleva más tiempo. Hoy no cambia la duración calculada |
| `progresion` | `vias` en orden de preferencia, `carga` (qué se incrementa) y `base` (siempre heurística) |
| `alternativasIds` | Hasta 3 ids, del más cercano al menos; `[]` si no hay uno coherente. `alternativasDe` agrega el cambio de equipo y de estabilidad |
| `evidencia`, `confianza`, `nota` | Respaldo e incertidumbre |
| `decision` | Pregunta abierta; impide que quede completo |
| `aplazado` | Cambio del catálogo acordado para después |

**Listas vacías:** `[]` es "se revisó y no hay ninguno relevante"; `'sin_definir'` es "no se sabe" (hoy no hay ninguna).

**Ejercicios propios y fuera del catálogo:** `completo` (todo definido), `parcial` (falta algo, o solo se conoce el músculo) o `desconocido`. No se asocian por el nombre ni se les inventan músculos.

### Región, lado y progresión

- **Fuera de la región que da el motor:** `cor_05` Paseo del granjero es de cuerpo completo. El motor lo trata como core.
- **Se cuentan por lado y el catálogo dice `unilateral: false`:** `glut_10` Patada de glúteo · `abd_03` Abducción en cuadrupedia · `abd_04` Hip Abduction de pie con banda · `glut_08` Abducción con banda · `glut_09` Clamshell · `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) · `glut_abd_pausa` Plancha lateral en banco con abducción · `obl_03` Plancha lateral · `cor_02` Press Pallof.
- **Alternan y no se cuentan por lado:** `abd_01` Caminata lateral con banda · `abs_02` Plancha arriba-abajo · `abs_04` Bicycle Crunch · `abs_05` One arm toe touch · `abi_01` Mountain Climber · `abi_04` Tijeras (frontal o cruzada) · `obl_01` Giros rusos · `obl_02` Rolling Plank · `obl_04` Dead Bug · `cor_03` Bird Dog · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna · `pli_06` Bounds (zancadas saltadas largas) · `pli_07` Skipping. Las repeticiones de los dos lados van en la misma serie.
- **Vías de progresión (cuántos ejercicios las tienen):** Repeticiones 90 · Tempo 78 · Carga 65 · Rango 28 · Tiempo 20 · Palanca 17 · Unilateral 10 · Altura 6 · Inestabilidad 2.
- **Primera vía:** Repeticiones 66 · Carga 24 · Tiempo 20.
- **Carga:** Mancuerna 31 · Peso corporal 29 · Sin carga 19 · Máquina polea 11 · Barra 8 · Banda 7 · Tobillera 4 · Kettlebell 1.
- **Sin uso todavía:** ninguno.

### Familias

- **Abducción pierna extendida:** `abd_04` Hip Abduction de pie con banda · `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado)
- **Abducción rodilla flexionada:** `abd_03` Abducción en cuadrupedia · `glut_08` Abducción con banda · `glut_09` Clamshell
- **Aducción:** `abd_02` Apertura y cierre de piernas con tobilleras · `adu_01` Plancha Copenhague · `adu_02` Aducción en máquina · `adu_03` Aducción de pie con banda o polea
- **Antirrotación:** `cor_02` Press Pallof
- **Aperturas:** `cruces-polea` Cruces en Polea · `pec_04` Aperturas mancuernas
- **Bisagra:** `isq_01` Peso muerto convencional · `isq_02` Peso muerto B-stance · `landmine-rdl` Landmine RDL
- **Bisagra balística:** `glut_03` Kettlebell swing
- **Carga transportada:** `cor_05` Paseo del granjero · `cor_06` Paseo de maleta
- **Crunch:** `abs_03` Crunch · `abs_04` Bicycle Crunch · `abs_05` One arm toe touch · `abi_03` Reverse Crunch
- **Curl bíceps:** `bic_01` Curl en barra Z · `bic_02` Curl mancuernas · `bic_03` Curl martillo · `bic_04` Curl concentrado
- **Curl femoral:** `isq_04` Curl femoral fitball · `isq_06` Curl femoral acostado · `isq_08` Nordic Curl
- **Dorsiflexión:** `gem_06` Elevación de tibial anterior
- **Elevación hombro:** `hom_02` Elevaciones laterales
- **Elevación piernas:** `abi_02` Elevación de piernas colgado · `abi_04` Tijeras (frontal o cruzada)
- **Elevación talones rodilla extendida:** `gem_02` Elevación de talones de pie · `gem_04` Prensa en punta de pies · `gem_05` Elevación de talones a una pierna
- **Elevación talones rodilla flexionada:** `gem_03` Elevación de talones sentada
- **Estabilidad suelo:** `obl_04` Dead Bug · `cor_03` Bird Dog · `cor_04` Hollow Body Hold
- **Estocada:** `glut_06` Zancadas atrás · `cua_05` Estocadas caminando
- **Extensión codo:** `tri_02` Copa tríceps · `tri_03` Kick-back tríceps · `tri_04` Extensión de tríceps con banda hacia abajo · `tri_05` Press Francés · `tri_06` Extensión en Polea
- **Extensión rodilla:** `cua_08` Extensión Cuádriceps
- **Extensión tronco:** `hiperextensiones` Hiperextensiones
- **Fondos:** `tri_01` Fondos de banco
- **Hombro posterior:** `esp_07` Face Pull · `hom_03` Vuelo posterior
- **Jalón dominada:** `esp_01` Dominadas · `esp_03` Jalón al pecho
- **Movilidad cadera:** `mov_01` 90/90 de cadera (por lado) · `mov_02` Estiramiento de flexor de cadera en rodilla (por lado) · `mov_06` Paloma (por lado) · `mov_07` Estiramiento de isquios (por lado) · `mov_08` Estiramiento de cuádriceps de pie (por lado)
- **Movilidad columna:** `mov_05` Gato-vaca
- **Movilidad columna torácica:** `mov_04` Rotación torácica en cuadrupedia (por lado)
- **Movilidad hombro:** `mov_10` Apertura de pecho en pared (por lado) · `mov_11` Estiramiento de hombro cruzado (por lado)
- **Movilidad tobillo:** `mov_03` Movilidad de tobillo en pared (por lado) · `mov_09` Estiramiento de gemelo y sóleo en pared (por lado)
- **Paso lateral banda:** `abd_01` Caminata lateral con banda
- **Patada glúteo:** `glut_10` Patada de glúteo · `glut_reverse_frog` Reverse frog en banco
- **Plancha dinámica:** `abs_02` Plancha arriba-abajo · `abi_01` Mountain Climber · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna
- **Plancha frontal:** `cor_01` La Plancha
- **Plancha lateral:** `glut_abd_pausa` Plancha lateral en banco con abducción · `obl_02` Rolling Plank · `obl_03` Plancha lateral
- **Prensa hack:** `cua_02` Prensa · `cua_09` Hack Squat
- **Press hombros:** `hom_01` Press hombros · `hom_05` Arnold Press · `hom_06` Press de hombros unilateral
- **Press pecho:** `pec_01` Press de Banca · `pec_02` Press inclinado mancuernas · `pec_03` Flexiones de brazos
- **Puente hip thrust:** `glut_01` Hip Thrust · `glut_02` Hip Thrust a una pierna · `glut_07` Puente de Glúteo · `isq_05` Puente pies elevados
- **Remo:** `esp_02` Remo con barra · `esp_04` Remo polea baja · `esp_05` Remo con Mancuerna · `esp_06` Remo en prono
- **Rollout:** `abs_01` Rueda abdominal
- **Rotación tronco:** `obl_01` Giros rusos
- **Salto bilateral:** `pli_02` Saltos en sentadilla · `pli_03` Saltos al cajón
- **Salto tobillo:** `gem_01` Salto a la soga · `pli_01` Pogos (saltos de tobillo) · `pli_07` Skipping
- **Salto unilateral:** `pli_04` Skater (salto lateral a una pierna) · `pli_05` Zancadas con salto · `pli_06` Bounds (zancadas saltadas largas)
- **Sentadilla:** `isq_03` Sentadilla con puntas sobre disco · `cua_01` Sentadilla Libre · `cua_03` Sentadilla goblet · `cua_06` Sentadilla con talones sobre disco · `cua_07` Sentadilla isométrica · `adu_04` Sentadilla sumo con mancuerna
- **Split squat:** `glut_04` Sentadillas búlgaras · `cua_04` Estocada en el lugar
- **Step up:** `glut_05` Step-ups al cajón alto

## E. Compatibilidad con el motor

- En `exercises.js` solo cambiaron 10 nombres: mismos ids, orden y demás campos. `secondary` sigue siendo texto.
- Ningún módulo de la app importa los metadatos, así que no cambian las rutinas, el plan, la progresión ni el peso de la app.
- Un test compara los 110 ejercicios, 7 semanas del plan (por día y ejercicio), las rutinas del generador y la progresión de cada ejercicio con una referencia calculada con el código de la Fase 1 (commit 44abfe3).
- No se escribió nada en Firestore.

## F. Recomendaciones para la Fase 3

1. **Empezar por "Queda para después".** Corregir el músculo de `abd_02`, `adu_04`, `gem_06` antes de contar volumen.
2. **Contar el volumen por músculo del modelo**, con los principales como estímulo directo y los secundarios aparte. Cuánto vale una serie indirecta es una regla del motor: no sacarla de la EMG.
3. **No sumar `gem_06` como pantorrilla** ni la movilidad como volumen.
4. **Recuperación:** mirar la superposición de principales y secundarios entre días, no solo la categoría en pantalla. Ejemplo: press de banca y press de hombros comparten tríceps y deltoides anterior.
5. **Redundancia:** limitar cuántos ejercicios de una misma `familia` entran en una sesión.
6. **Espalda:** rediseñar el filtro con los tres ejes de `columna`. Ningún valor significa "seguro para una lesión".
7. **Un grupo propio para el tibial anterior**, que hoy no existe en la app.
8. **Leer los artículos completos** de los ejercicios que pasen a decidir reglas.

## Inventario por ejercicio

### Glúteos

#### `glut_01` · Hip Thrust

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Isquios"
- **Principales:** Glúteo mayor
- **Secundarios:** Isquiosurales, Cuádriceps
- **Estabilizadores:** Erectores espinales, Glúteo medio, Oblicuos
- **Patrón anatómico:** Extensión cadera (extensión cadera, extensión rodilla) · **patrón del motor:** `empuje_cadera`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · banco espalda
- **Equipo:** Barra y discos + Banco **o** Mancuernas + Banco (catálogo: "Barra/Mancuerna")
- **Familia:** Puente hip thrust · **alternativa actual:** Puente de Glúteo
- **Alternativas por id:** `glut_02` Hip Thrust a una pierna (mismo equipo, exige más estabilidad) · `glut_07` Puente de Glúteo (sin equipo, exige menos estabilidad) · `isq_05` Puente pies elevados (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo → unilateral · **carga:** barra
- **Confianza:** alto · **fuentes:** neto2020 (directa), mccurdy2021 (directa), delgado2019 (directa), nsca_gluteos (directa), openstax_11_6 (anatomia)
- **Observaciones:** El equipo del catálogo no nombra el banco donde se apoya la espalda.

#### `glut_02` · Hip Thrust a una pierna

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Isquios"
- **Principales:** Glúteo mayor
- **Secundarios:** Isquiosurales, Cuádriceps
- **Estabilizadores:** Glúteo medio, Oblicuos, Erectores espinales
- **Patrón anatómico:** Extensión cadera (extensión cadera, extensión rodilla) · **patrón del motor:** `empuje_cadera`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / alta / media
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Unilateral · banco espalda
- **Equipo:** Mancuernas + Banco **o** Barra y discos + Banco (catálogo: "Barra/Mancuerna")
- **Familia:** Puente hip thrust · **alternativa actual:** Puente de Glúteo unilateral
- **Alternativas por id:** `glut_01` Hip Thrust (mismo equipo, exige menos estabilidad) · `glut_07` Puente de Glúteo (sin equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** neto2020 (variante), lehecka2017 (variante), mccurdy2021 (variante), openstax_11_6 (anatomia)
- **Observaciones:** La evidencia leída es de hip thrust bilateral y de puente a una pierna en el piso, no de esta variante exacta. Falta el banco en el equipo.

#### `glut_03` · Kettlebell swing

- **En pantalla:** Glúteos · Isquios · secundario "Core"
- **Principales:** Glúteo mayor, Isquiosurales
- **Secundarios:** Erectores espinales, Glúteo medio
- **Estabilizadores:** Recto abdominal, Oblicuos, Flexores del antebrazo (agarre), Dorsal ancho
- **Patrón anatómico:** Bisagra cadera (extensión cadera) · **patrón del motor:** `bisagra`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / media / alta
- **Columna (con evidencia):** carga externa alta · demanda lumbar sostenida alta · estabilización del tronco alta · `cargaEspaldaBaja`
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Kettlebell (catálogo: "Kettlebell")
- **Familia:** Bisagra balística · **alternativa actual:** Peso muerto B-stance
- **Alternativas por id:** `isq_02` Peso muerto B-stance (otro equipo, exige más estabilidad) · `landmine-rdl` Landmine RDL (otro equipo, misma estabilidad) · `isq_01` Peso muerto convencional (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones · **carga:** kettlebell
- **Confianza:** alto · **fuentes:** mcgill2012 (directa), zebis2013 (directa), delmonte2020 (directa), ace_hamstrings (directa), openstax_11_6 (anatomia)
- **Observaciones:** Es balístico: su exigencia no se compara serie a serie con un ejercicio lento. El catálogo lo muestra en Glúteos con grupo "Isquios"; la evidencia respalda a los dos. Compresión lumbar medida alta, sin cargaLumbar.

#### `glut_04` · Sentadillas búlgaras

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Cuádriceps"
- **Principales:** Glúteo mayor, Cuádriceps
- **Secundarios:** Isquiosurales, Aductores
- **Estabilizadores:** Glúteo medio, Erectores espinales, Gastrocnemio
- **Patrón anatómico:** Zancada unilateral (extensión cadera, extensión rodilla) · **patrón del motor:** `zancada`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · de pie unilateral
- **Equipo:** Mancuernas + Banco (catálogo: "Mancuernas")
- **Familia:** Split squat · **alternativa actual:** Estocada en el lugar
- **Alternativas por id:** `cua_04` Estocada en el lugar (otro equipo, misma estabilidad) · `glut_06` Zancadas atrás (otro equipo, misma estabilidad) · `glut_05` Step-ups al cajón alto (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** carga → repeticiones → rango → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** mccurdy2021 (directa), aygun2025 (directa), neto2020 (variante), nsca_gluteos (variante), openstax_11_6 (anatomia)
- **Observaciones:** Inclinar el tronco orienta más a glúteo; vertical, más a cuádriceps. El equipo no nombra el banco del pie de atrás.

#### `glut_05` · Step-ups al cajón alto

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Cuádriceps"
- **Principales:** Glúteo mayor, Cuádriceps
- **Secundarios:** Isquiosurales, Glúteo medio
- **Estabilizadores:** Gastrocnemio, Erectores espinales
- **Patrón anatómico:** Zancada unilateral (extensión cadera, extensión rodilla) · **patrón del motor:** `zancada`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · de pie unilateral
- **Equipo:** Cajón, step o escalón **o** Cajón, step o escalón + Mancuernas (catálogo: "Cajón / Cajón + Mancuernas")
- **Familia:** Step up · **alternativa actual:** Zancadas atrás
- **Alternativas por id:** `glut_06` Zancadas atrás (otro equipo, misma estabilidad) · `glut_04` Sentadillas búlgaras (otro equipo, misma estabilidad) · `cua_04` Estocada en el lugar (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** carga → repeticiones → altura → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** neto2020 (directa), simenz2012 (directa), ekstrom2007 (variante), openstax_11_6 (anatomia)
- **Observaciones:** La altura del cajón cambia el reparto entre glúteo y cuádriceps.

#### `glut_06` · Zancadas atrás

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Cuádriceps"
- **Principales:** Glúteo mayor, Cuádriceps
- **Secundarios:** Isquiosurales, Aductores
- **Estabilizadores:** Glúteo medio, Gastrocnemio, Erectores espinales
- **Patrón anatómico:** Zancada unilateral (extensión cadera, extensión rodilla) · **patrón del motor:** `zancada`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · de pie unilateral
- **Equipo:** Mancuernas (catálogo: "Mancuernas")
- **Familia:** Estocada · **alternativa actual:** Estocada sin peso
- **Alternativas por id:** `cua_04` Estocada en el lugar (mismo equipo, misma estabilidad) · `cua_05` Estocadas caminando (mismo equipo, misma estabilidad) · `glut_05` Step-ups al cajón alto (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** bezerra2021 (variante), muyor2020 (variante), neto2020 (variante), nsca_gluteos (variante), openstax_11_6 (anatomia)
- **Observaciones:** Los estudios leídos son de estocada estática, adelante o caminando; no hay uno de la zancada atrás.

#### `glut_07` · Puente de Glúteo

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Isquios"
- **Principales:** Glúteo mayor
- **Secundarios:** Isquiosurales
- **Estabilizadores:** Erectores espinales, Multífidos, Glúteo medio, Transverso del abdomen
- **Patrón anatómico:** Extensión cadera (extensión cadera) · **patrón del motor:** `empuje_cadera`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Puente hip thrust · **alternativa actual:** Hip Thrust con mancuerna
- **Alternativas por id:** `isq_05` Puente pies elevados (otro equipo, exige más estabilidad) · `glut_01` Hip Thrust (otro equipo, exige más estabilidad) · `glut_reverse_frog` Reverse frog en banco (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → unilateral · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** colonna2025 (directa), ho2020 (directa), selkowitz2013 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Con la rodilla más flexionada baja el trabajo de isquiosurales.

#### `glut_10` · Patada de glúteo

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Isquios"
- **Principales:** Glúteo mayor
- **Secundarios:** Isquiosurales
- **Estabilizadores:** Erectores espinales, Oblicuos, Glúteo medio
- **Patrón anatómico:** Extensión cadera (extensión cadera) · **patrón del motor:** `extension_cadera`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Unilateral · variable
- **Equipo:** Tobilleras **o** Polea **o** Banda (catálogo: "Tobilleras/Polea/Banda")
- **Familia:** Patada glúteo · **alternativa actual:** Patada en cuadrupedia sin peso
- **Alternativas por id:** `glut_07` Puente de Glúteo (sin equipo, exige menos estabilidad) · `glut_reverse_frog` Reverse frog en banco (otro equipo, exige menos estabilidad) · `glut_02` Hip Thrust a una pierna (otro equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** tobillera
- **Confianza:** medio · **fuentes:** selkowitz2013 (variante), kwon2013 (variante), openstax_11_6 (anatomia)
- **Ejecución variable:** cuadrupedia con tobilleras o de pie en polea
- **Observaciones:** Se hace por lado, pero el catálogo la marca bilateral. Demanda lumbar: la de la versión de pie en polea, que sostiene el tronco inclinado; en cuadrupedia es menor.

#### `glut_reverse_frog` · Reverse frog en banco

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Isquios"
- **Principales:** Glúteo mayor
- **Secundarios:** Glúteo medio, Rotadores externos de cadera
- **Estabilizadores:** Erectores espinales, Isquiosurales
- **Patrón anatómico:** Extensión cadera (extensión cadera, rotación externa cadera) · **patrón del motor:** `extension_cadera`
- **Tipo:** Fuerza · monoarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · tendido prono
- **Equipo:** Banco (catálogo: "Sin equipamiento")
- **Familia:** Patada glúteo · **alternativa actual:** Patada de glúteo en cuadrupedia
- **Alternativas por id:** `glut_10` Patada de glúteo (otro equipo, exige más estabilidad) · `glut_07` Puente de Glúteo (sin equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → rango · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** shin2025 (variante), kwon2013 (variante), nsca_gluteos (variante), openstax_11_6 (anatomia)
- **Nombre anterior:** Reverse Frog
- **Observaciones:** Boca abajo sobre un banco, rodillas flexionadas y abiertas, se elevan los muslos. Con la rodilla flexionada los isquiosurales participan poco: pasan a estabilizadores, aunque el catálogo los muestra como secundario. El catálogo dice "Sin equipamiento" y necesita un banco.

#### `isq_03` · Sentadilla con puntas sobre disco

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Cuádriceps"
- **Principales:** Cuádriceps, Glúteo mayor
- **Secundarios:** Aductores
- **Estabilizadores:** Erectores espinales, Tibial anterior
- **Patrón anatómico:** Sentadilla (extensión cadera, extensión rodilla) · **patrón del motor:** `sentadilla`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Disco (catálogo: "Sin equipamiento")
- **Familia:** Sentadilla · **alternativa actual:** Sentadilla goblet
- **Alternativas por id:** `cua_03` Sentadilla goblet (otro equipo, misma estabilidad) · `cua_06` Sentadilla con talones sobre disco (mismo equipo, misma estabilidad) · `cua_01` Sentadilla Libre (otro equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → rango · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** clark2012 (variante), paoli2009 (variante), openstax_11_6 (anatomia)
- **Nombre anterior:** Sentadilla punta pies elevados
- **Observaciones:** Puntas de los pies sobre un disco. La evidencia no respalda al glúteo por encima del cuádriceps: el catálogo la muestra en Glúteos. El catálogo dice "Sin equipamiento" y necesita un disco.

### Isquios

#### `isq_01` · Peso muerto convencional

- **En pantalla:** Isquios · Isquios / Glúteo · secundario "Espalda baja"
- **Principales:** Isquiosurales, Glúteo mayor
- **Secundarios:** Erectores espinales, Cuádriceps, Aductor mayor
- **Estabilizadores:** Dorsal ancho, Trapecio superior, Flexores del antebrazo (agarre), Oblicuos, Recto abdominal
- **Patrón anatómico:** Bisagra cadera (extensión cadera, extensión rodilla, extensión tronco) · **patrón del motor:** `bisagra`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / media / alta
- **Columna (con evidencia):** carga externa alta · demanda lumbar sostenida alta · estabilización del tronco alta · `cargaLumbar` · `cargaEspaldaBaja`
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Barra y discos (catálogo: "Barra")
- **Familia:** Bisagra · **alternativa actual:** Peso muerto B-stance
- **Alternativas por id:** `landmine-rdl` Landmine RDL (otro equipo, misma estabilidad) · `isq_02` Peso muerto B-stance (sin barra, exige más estabilidad) · `hiperextensiones` Hiperextensiones (sin barra, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones · **carga:** barra
- **Confianza:** alto · **fuentes:** martin2020pm (directa), cholewicki1991 (directa), openstax_11_6 (anatomia), openstax_11_3 (anatomia)
- **Nombre anterior:** Peso Muerto
- **Observaciones:** Convencional, desde el piso. La revisión encuentra más activación de erectores y cuádriceps que de glúteo e isquiosurales: el cuádriceps falta en el secundario del catálogo.

#### `isq_02` · Peso muerto B-stance

- **En pantalla:** Isquios · Isquios · secundario "Glúteo mayor"
- **Principales:** Isquiosurales, Glúteo mayor
- **Secundarios:** Erectores espinales, Aductor mayor
- **Estabilizadores:** Glúteo medio, Flexores del antebrazo (agarre), Oblicuos
- **Patrón anatómico:** Bisagra cadera (extensión cadera) · **patrón del motor:** `bisagra`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / alta / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida alta · estabilización del tronco alta · `cargaEspaldaBaja`
- **Lado y apoyo:** Asimétrico · de pie asimétrico
- **Equipo:** Mancuernas (catálogo: "Mancuernas")
- **Familia:** Bisagra · **alternativa actual:** Landmine RDL
- **Alternativas por id:** `landmine-rdl` Landmine RDL (otro equipo, exige menos estabilidad) · `isq_01` Peso muerto convencional (otro equipo, exige menos estabilidad) · `hiperextensiones` Hiperextensiones (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** carga → repeticiones → tempo → unilateral · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** mo2023 (variante), zebis2013 (variante), andersen2021 (variante), ace_rdl (variante), openstax_11_6 (anatomia)
- **Observaciones:** Apoyo asimétrico: no es una pierna pura. La evidencia es del RDL a dos y a una pierna; no hay estudio del B-stance.

#### `isq_04` · Curl femoral fitball

- **En pantalla:** Isquios · Isquios · secundario "Core"
- **Principales:** Isquiosurales
- **Secundarios:** Glúteo mayor, Gastrocnemio
- **Estabilizadores:** Erectores espinales, Oblicuos, Transverso del abdomen
- **Patrón anatómico:** Flexión rodilla (flexión rodilla, extensión cadera) · **patrón del motor:** `curl_femoral`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Fitball (catálogo: "Fitball")
- **Familia:** Curl femoral · **alternativa actual:** Puente pies elevados
- **Alternativas por id:** `isq_06` Curl femoral acostado (otro equipo, exige menos estabilidad) · `isq_08` Nordic Curl (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → unilateral · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** monajati2017 (directa), hirose2018 (variante), openstax_11_6 (anatomia)
- **Observaciones:** La cadera se sostiene extendida: es curl y puente a la vez.

#### `isq_05` · Puente pies elevados

- **En pantalla:** Isquios · Isquios · secundario "Glúteos"
- **Principales:** Isquiosurales, Glúteo mayor
- **Secundarios:** —
- **Estabilizadores:** Erectores espinales, Multífidos, Glúteo medio, Transverso del abdomen
- **Patrón anatómico:** Extensión cadera (extensión cadera) · **patrón del motor:** `empuje_cadera`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Banco (catálogo: "Banco")
- **Familia:** Puente hip thrust · **alternativa actual:** Puente de Glúteo
- **Alternativas por id:** `glut_07` Puente de Glúteo (sin equipo, exige menos estabilidad) · `glut_01` Hip Thrust (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → unilateral → altura · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** colonna2025 (directa), ho2020 (variante), hirose2018 (variante), openstax_11_6 (anatomia)
- **Observaciones:** El reparto entre isquiosurales y glúteo depende de la flexión de rodilla.

#### `isq_06` · Curl femoral acostado

- **En pantalla:** Isquios · Isquios · secundario "Gemelos"
- **Principales:** Isquiosurales
- **Secundarios:** Gastrocnemio
- **Estabilizadores:** Glúteo mayor, Erectores espinales
- **Patrón anatómico:** Flexión rodilla (flexión rodilla) · **patrón del motor:** `curl_femoral`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · máquina prono
- **Equipo:** Máquina (catálogo: "Máquina")
- **Familia:** Curl femoral · **alternativa actual:** Curl femoral fitball
- **Alternativas por id:** `isq_04` Curl femoral fitball (sin máquina, exige más estabilidad) · `isq_08` Nordic Curl (sin máquina, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** máquina polea
- **Confianza:** alto · **fuentes:** cadeo2023 (directa), marchetti2021 (directa), openstax_11_6 (anatomia)
- **Observaciones:** El gastrocnemio también cruza la rodilla: el secundario actual está respaldado.

#### `isq_08` · Nordic Curl

- **En pantalla:** Isquios · Isquios · secundario "Core"
- **Principales:** Isquiosurales
- **Secundarios:** Gastrocnemio
- **Estabilizadores:** Glúteo mayor, Erectores espinales, Recto abdominal, Oblicuos
- **Patrón anatómico:** Flexión rodilla (flexión rodilla) · **patrón del motor:** `curl_femoral`
- **Tipo:** Fuerza · monoarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / media / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · arrodillado
- **Equipo:** Anclaje de pies o compañero (catálogo: "Sin equipamiento")
- **Familia:** Curl femoral · **alternativa actual:** Curl femoral fitball
- **Alternativas por id:** `isq_04` Curl femoral fitball (otro equipo, exige más estabilidad) · `isq_06` Curl femoral acostado (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → rango → tempo · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** bourne2017 (directa), monajati2017 (directa), llurda2021 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Necesita fijar los tobillos (compañero, anclaje o máquina): "Sin equipamiento" es incompleto.

#### `hiperextensiones` · Hiperextensiones

- **En pantalla:** Isquios · Isquios / Lumbar · secundario "Glúteos / Lumbar"
- **Principales:** Isquiosurales, Glúteo mayor
- **Secundarios:** Erectores espinales, Multífidos
- **Estabilizadores:** Oblicuos
- **Patrón anatómico:** Bisagra cadera (extensión cadera, extensión tronco) · **patrón del motor:** `bisagra`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / baja / media
- **Columna (con evidencia):** carga externa baja · demanda lumbar sostenida alta · estabilización del tronco media · `cargaEspaldaBaja`
- **Lado y apoyo:** Bilateral · banco romano
- **Equipo:** Banco romano (catálogo: "Banco Romano")
- **Familia:** Extensión tronco · **alternativa actual:** Buenos días con mancuerna
- **Alternativas por id:** `landmine-rdl` Landmine RDL (otro equipo, exige más estabilidad) · `isq_02` Peso muerto B-stance (otro equipo, exige más estabilidad) · `isq_05` Puente pies elevados (otro equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → carga · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** andersen2021 (directa), dasilva2009 (directa), steele2015 (variante), openstax_11_3 (anatomia), openstax_11_6 (anatomia)
- **Observaciones:** Si se flexiona la columna, los erectores pasan a ser motores; con columna neutra, sostienen.

#### `landmine-rdl` · Landmine RDL

- **En pantalla:** Isquios · Isquios · secundario "Glúteos"
- **Principales:** Isquiosurales, Glúteo mayor
- **Secundarios:** Erectores espinales, Aductor mayor
- **Estabilizadores:** Flexores del antebrazo (agarre), Oblicuos, Dorsal ancho
- **Patrón anatómico:** Bisagra cadera (extensión cadera) · **patrón del motor:** `bisagra`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida alta · estabilización del tronco media · `cargaEspaldaBaja`
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Barra con landmine (catálogo: "Barra + soporte landmine")
- **Familia:** Bisagra · **alternativa actual:** Peso muerto B-stance
- **Alternativas por id:** `isq_02` Peso muerto B-stance (sin barra, exige más estabilidad) · `isq_01` Peso muerto convencional (otro equipo, misma estabilidad) · `hiperextensiones` Hiperextensiones (sin barra, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** barra
- **Confianza:** medio · **fuentes:** andersen2021 (variante), coratella2022 (variante), ace_rdl (variante), openstax_11_6 (anatomia)
- **Observaciones:** No hay un estudio del RDL con landmine; se extrapola la bisagra, no la magnitud.

### Cuádriceps

#### `cua_01` · Sentadilla Libre

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteos / Core"
- **Principales:** Cuádriceps, Glúteo mayor
- **Secundarios:** Aductores, Isquiosurales
- **Estabilizadores:** Erectores espinales, Multífidos, Recto abdominal, Oblicuos
- **Patrón anatómico:** Sentadilla (extensión cadera, extensión rodilla) · **patrón del motor:** `sentadilla`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / alta / alta
- **Columna (heurística):** carga externa alta · demanda lumbar sostenida alta · estabilización del tronco alta · `cargaLumbar`
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Barra y discos (catálogo: "Barra")
- **Familia:** Sentadilla · **alternativa actual:** Sentadilla goblet
- **Alternativas por id:** `cua_03` Sentadilla goblet (sin barra, exige menos estabilidad) · `cua_09` Hack Squat (sin barra, exige menos estabilidad) · `cua_02` Prensa (sin barra, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → rango → tempo · **carga:** barra
- **Confianza:** alto · **fuentes:** clark2012 (directa), delgado2019 (directa), coratella2021 (directa), ace_backsquat (directa), collings2026 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Tiene cargaLumbar pero no cargaEspaldaBaja: los dos campos miden cosas distintas.

#### `cua_02` · Prensa

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteos"
- **Principales:** Cuádriceps
- **Secundarios:** Glúteo mayor, Aductores
- **Estabilizadores:** Isquiosurales, Gastrocnemio
- **Patrón anatómico:** Sentadilla (extensión cadera, extensión rodilla) · **patrón del motor:** `sentadilla`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / alta
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · máquina sentado
- **Equipo:** Máquina (catálogo: "Máquina")
- **Familia:** Prensa hack · **alternativa actual:** Sentadilla goblet
- **Alternativas por id:** `cua_09` Hack Squat (mismo equipo, misma estabilidad) · `cua_03` Sentadilla goblet (sin máquina, exige más estabilidad) · `cua_06` Sentadilla con talones sobre disco (sin máquina, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → rango → tempo · **carga:** máquina polea
- **Confianza:** alto · **fuentes:** martin2020lp (directa), escamilla2001 (directa), openstax_11_6 (anatomia)
- **Observaciones:** La posición de los pies y la inclinación de la máquina cambian el reparto.

#### `cua_03` · Sentadilla goblet

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteos"
- **Principales:** Cuádriceps
- **Secundarios:** Glúteo mayor, Aductores
- **Estabilizadores:** Erectores espinales, Recto abdominal, Oblicuos, Bíceps
- **Patrón anatómico:** Sentadilla (extensión cadera, extensión rodilla) · **patrón del motor:** `sentadilla`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / media
- **Columna (heurística):** carga externa media · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Mancuernas **o** Kettlebell (catálogo: "Mancuerna")
- **Familia:** Sentadilla · **alternativa actual:** Sentadilla sin peso
- **Alternativas por id:** `cua_06` Sentadilla con talones sobre disco (otro equipo, misma estabilidad) · `cua_01` Sentadilla Libre (otro equipo, exige más estabilidad) · `cua_02` Prensa (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** collins2021 (directa), clark2012 (variante), openstax_11_6 (anatomia)
- **Observaciones:** La carga adelante exige sostener el tronco y los brazos.

#### `cua_04` · Estocada en el lugar

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteo mayor"
- **Principales:** Cuádriceps, Glúteo mayor
- **Secundarios:** Isquiosurales, Aductores
- **Estabilizadores:** Glúteo medio, Erectores espinales, Gastrocnemio
- **Patrón anatómico:** Zancada unilateral (extensión cadera, extensión rodilla) · **patrón del motor:** `zancada`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · de pie unilateral
- **Equipo:** Mancuernas (catálogo: "Mancuernas")
- **Familia:** Split squat · **alternativa actual:** Estocada sin peso
- **Alternativas por id:** `glut_06` Zancadas atrás (mismo equipo, misma estabilidad) · `glut_04` Sentadillas búlgaras (otro equipo, misma estabilidad) · `cua_05` Estocadas caminando (mismo equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** stastny2015 (directa), bezerra2021 (directa), openstax_11_6 (anatomia)
- **Observaciones:** La versión estática activa menos el glúteo mayor que la caminada.

#### `cua_05` · Estocadas caminando

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteos"
- **Principales:** Cuádriceps, Glúteo mayor
- **Secundarios:** Isquiosurales, Aductores
- **Estabilizadores:** Glúteo medio, Erectores espinales, Gastrocnemio
- **Patrón anatómico:** Zancada unilateral (extensión cadera, extensión rodilla) · **patrón del motor:** `zancada`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Alternado · de pie unilateral
- **Equipo:** Mancuernas (catálogo: "Mancuernas")
- **Familia:** Estocada · **alternativa actual:** Estocada en el lugar
- **Alternativas por id:** `glut_06` Zancadas atrás (mismo equipo, misma estabilidad) · `cua_04` Estocada en el lugar (mismo equipo, misma estabilidad) · `glut_05` Step-ups al cajón alto (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** carga → repeticiones · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** stastny2015 (directa), bezerra2021 (directa), openstax_11_6 (anatomia)
- **Observaciones:** El glúteo mayor está bien respaldado como principal junto con el cuádriceps.

#### `cua_06` · Sentadilla con talones sobre disco

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Core"
- **Principales:** Cuádriceps
- **Secundarios:** Glúteo mayor, Aductores
- **Estabilizadores:** Erectores espinales, Recto abdominal, Oblicuos
- **Patrón anatómico:** Sentadilla (extensión cadera, extensión rodilla) · **patrón del motor:** `sentadilla`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / media
- **Columna (heurística):** carga externa media · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Disco **o** Disco + Mancuernas (catálogo: "Disco")
- **Familia:** Sentadilla · **alternativa actual:** Sentadilla goblet
- **Alternativas por id:** `cua_03` Sentadilla goblet (otro equipo, misma estabilidad) · `cua_09` Hack Squat (otro equipo, exige menos estabilidad) · `cua_02` Prensa (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** cai2026 (variante), clark2012 (variante), openstax_11_6 (anatomia)
- **Nombre anterior:** Sentadilla talones elevados
- **Observaciones:** El disco va bajo los talones: es la cuña, no la carga. La fuente más cercana midió sentadillas con carga en hombres con poca movilidad de tobillo. El secundario "Core" es un estabilizador; falta el glúteo.

#### `cua_07` · Sentadilla isométrica

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Abductores"
- **Principales:** Cuádriceps
- **Secundarios:** Glúteo mayor
- **Estabilizadores:** Aductores, Gastrocnemio
- **Patrón anatómico:** Sentadilla (extensión rodilla) · **patrón del motor:** `sentadilla`
- **Tipo:** Fuerza · estabilización · nivel C · se mide en segundos
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · pared
- **Equipo:** Pared (catálogo: "Pared")
- **Familia:** Sentadilla · **alternativa actual:** Sentadilla Goblet
- **Alternativas por id:** `cua_03` Sentadilla goblet (otro equipo, exige más estabilidad) · `cua_08` Extensión Cuádriceps (otro equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** tiempo → rango → unilateral · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** escamilla2001 (variante), openstax_11_6 (anatomia)
- **Observaciones:** No se encontró un estudio de EMG de la sentadilla contra la pared; es inferencia anatómica. Nada respalda "Abductores" como secundario.

#### `cua_08` · Extensión Cuádriceps

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "—"
- **Principales:** Cuádriceps
- **Secundarios:** —
- **Estabilizadores:** —
- **Patrón anatómico:** Extensión rodilla (extensión rodilla) · **patrón del motor:** `extension_rodilla`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida ninguna · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · máquina sentado
- **Equipo:** Máquina (catálogo: "Máquina")
- **Familia:** Extensión rodilla · **alternativa actual:** Sentadilla isométrica
- **Alternativas por id:** `cua_07` Sentadilla isométrica (sin máquina, misma estabilidad) · `cua_02` Prensa (mismo equipo, misma estabilidad) · `cua_03` Sentadilla goblet (sin máquina, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** máquina polea
- **Confianza:** alto · **fuentes:** larsen2025 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Sin secundarios relevantes: el "—" es correcto.

#### `cua_09` · Hack Squat

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteos"
- **Principales:** Cuádriceps
- **Secundarios:** Glúteo mayor, Aductores
- **Estabilizadores:** Isquiosurales, Gastrocnemio
- **Patrón anatómico:** Sentadilla (extensión cadera, extensión rodilla) · **patrón del motor:** `sentadilla`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / baja / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · máquina de pie
- **Equipo:** Máquina (catálogo: "Máquina")
- **Familia:** Prensa hack · **alternativa actual:** Sentadilla con talones sobre disco
- **Alternativas por id:** `cua_02` Prensa (mismo equipo, misma estabilidad) · `cua_01` Sentadilla Libre (sin máquina, exige más estabilidad) · `cua_06` Sentadilla con talones sobre disco (sin máquina, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → rango → tempo · **carga:** máquina polea
- **Confianza:** medio · **fuentes:** clark2019 (variante), coratella2021 (variante), openstax_11_6 (anatomia)
- **Observaciones:** El estudio leído midió solo el tronco, y el resumen no aclara si era hack con barra o en máquina.

### Abductores

#### `abd_01` · Caminata lateral con banda

- **En pantalla:** Abductores · Glúteo medio · secundario "Glúteo mayor"
- **Principales:** Glúteo medio
- **Secundarios:** Glúteo mayor, Glúteo menor, Tensor de la fascia lata
- **Estabilizadores:** Oblicuos, Erectores espinales, Cuádriceps
- **Patrón anatómico:** Abducción cadera (abducción cadera) · **patrón del motor:** `abduccion`
- **Tipo:** Fuerza · monoarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Alternado · de pie
- **Equipo:** Banda (catálogo: "Banda elástica")
- **Familia:** Paso lateral banda · **alternativa actual:** Paso lateral sin banda
- **Alternativas por id:** `abd_04` Hip Abduction de pie con banda (mismo equipo, misma estabilidad) · `glut_09` Clamshell (mismo equipo, exige menos estabilidad) · `glut_08` Abducción con banda (mismo equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga · **carga:** banda
- **Confianza:** alto · **fuentes:** berry2015 (directa), selkowitz2013 (directa), distefano2009 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Semiflexionado trabaja más el glúteo y menos el tensor.

#### `abd_02` · Apertura y cierre de piernas con tobilleras

- **En pantalla:** Abductores · Glúteo menor · secundario "TFL"
- **Principales:** Aductores
- **Secundarios:** —
- **Estabilizadores:** Psoas ilíaco (flexores de cadera), Cuádriceps, Recto abdominal, Transverso del abdomen
- **Patrón anatómico:** Aducción cadera (aducción cadera) · **patrón del motor:** `abduccion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Tobilleras (catálogo: "Tobilleras")
- **Familia:** Aducción · **alternativa actual:** Abducción lateral en suelo
- **Alternativas por id:** `adu_02` Aducción en máquina (otro equipo, misma estabilidad) · `adu_03` Aducción de pie con banda o polea (otro equipo, exige más estabilidad) · `adu_01` Plancha Copenhague (otro equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → rango → tempo · **carga:** tobillera
- **Confianza:** medio · **fuentes:** brandt2013 (variante), serner2014 (variante), openstax_11_6 (anatomia)
- **Nombre anterior:** Abducción piernas tobilleras
- **Observaciones:** Boca arriba con las piernas elevadas: los aductores controlan la apertura y cierran. Las fuentes son de aducción con banda y en máquina. Por esta ejecución no es un ejercicio de abductores, aunque el catálogo lo muestra ahí.
- **Queda para después:** Fase 3: cambiar el músculo en pantalla (hoy Abductores; trabaja los aductores).

#### `abd_03` · Abducción en cuadrupedia

- **En pantalla:** Abductores · Glúteo medio · secundario "Core"
- **Principales:** Glúteo medio
- **Secundarios:** Glúteo mayor, Glúteo menor, Rotadores externos de cadera
- **Estabilizadores:** Oblicuos, Erectores espinales
- **Patrón anatómico:** Abducción cadera (abducción cadera, rotación externa cadera) · **patrón del motor:** `abduccion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · cuadrupedia
- **Equipo:** Tobilleras (catálogo: "Tobilleras")
- **Familia:** Abducción rodilla flexionada · **alternativa actual:** Abducción sin tobilleras
- **Alternativas por id:** `glut_09` Clamshell (otro equipo, exige menos estabilidad) · `abd_04` Hip Abduction de pie con banda (otro equipo, misma estabilidad) · `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) (mismo equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** tobillera
- **Confianza:** medio · **fuentes:** ebert2017 (variante), macadam2015 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Se hace por lado. En la revisión leída, los ejercicios en cuadrupedia suelen cargar poco o moderado el glúteo medio.

#### `abd_04` · Hip Abduction de pie con banda

- **En pantalla:** Abductores · Glúteo medio · secundario "TFL"
- **Principales:** Glúteo medio
- **Secundarios:** Glúteo menor, Tensor de la fascia lata
- **Estabilizadores:** Oblicuos, Erectores espinales
- **Patrón anatómico:** Abducción cadera (abducción cadera) · **patrón del motor:** `abduccion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · de pie unilateral
- **Equipo:** Banda (catálogo: "Banda elástica")
- **Familia:** Abducción pierna extendida · **alternativa actual:** Abducción lateral en suelo
- **Alternativas por id:** `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) (otro equipo, misma estabilidad) · `abd_01` Caminata lateral con banda (mismo equipo, misma estabilidad) · `glut_09` Clamshell (mismo equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** banda
- **Confianza:** alto · **fuentes:** sinsurin2015 (directa), brandt2013 (directa), moore2020 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Se hace por lado; también trabaja el glúteo medio de la pierna de apoyo.

#### `glut_08` · Abducción con banda

- **En pantalla:** Abductores · Glúteo medio · secundario "Glúteo menor"
- **Principales:** Glúteo medio
- **Secundarios:** Glúteo mayor, Glúteo menor, Tensor de la fascia lata
- **Estabilizadores:** Oblicuos, Erectores espinales
- **Patrón anatómico:** Abducción cadera (abducción cadera) · **patrón del motor:** `abduccion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Variable · variable
- **Equipo:** Banda (catálogo: "Banda elástica")
- **Familia:** Abducción rodilla flexionada · **alternativa actual:** Abducción en cuadrupedia
- **Alternativas por id:** `glut_09` Clamshell (mismo equipo, exige menos estabilidad) · `abd_01` Caminata lateral con banda (mismo equipo, misma estabilidad) · `abd_04` Hip Abduction de pie con banda (mismo equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** banda
- **Confianza:** medio · **fuentes:** macadam2015 (variante), almeida2022 (variante), sinsurin2015 (variante), openstax_11_6 (anatomia)
- **Ejecución variable:** sentada o acostada o de pie
- **Observaciones:** Sin posición fija. Sentada o acostada trabajan las dos piernas a la vez; de pie, una. Estabilidad y columna: las de la versión de pie, la más exigente.

#### `glut_09` · Clamshell

- **En pantalla:** Abductores · Glúteo medio · secundario "Core lateral"
- **Principales:** Glúteo medio
- **Secundarios:** Glúteo mayor, Rotadores externos de cadera, Tensor de la fascia lata
- **Estabilizadores:** Oblicuos
- **Patrón anatómico:** Abducción cadera (abducción cadera, rotación externa cadera) · **patrón del motor:** `abduccion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida ninguna · estabilización del tronco baja
- **Lado y apoyo:** Unilateral · tendido lateral
- **Equipo:** Banda (catálogo: "Banda elástica")
- **Familia:** Abducción rodilla flexionada · **alternativa actual:** Clamshell sin banda
- **Alternativas por id:** `glut_08` Abducción con banda (mismo equipo, exige más estabilidad) · `abd_03` Abducción en cuadrupedia (otro equipo, exige más estabilidad) · `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) (otro equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** banda
- **Confianza:** alto · **fuentes:** selkowitz2013 (directa), mcbeth2012 (directa), distefano2009 (directa), almeida2022 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Fuentes en desacuerdo: unas destacan su relación glúteo-tensor; otra encuentra más trabajo de los flexores de cadera que del glúteo medio.

#### `glut_patada_lateral` · Patada lateral con tobillera (de pie o de costado)

- **En pantalla:** Abductores · Glúteo menor · secundario "TFL"
- **Principales:** Glúteo medio
- **Secundarios:** Glúteo menor, Tensor de la fascia lata
- **Estabilizadores:** Oblicuos, Erectores espinales
- **Patrón anatómico:** Abducción cadera (abducción cadera) · **patrón del motor:** `abduccion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · variable
- **Equipo:** Tobilleras (catálogo: "Tobilleras")
- **Familia:** Abducción pierna extendida · **alternativa actual:** Abducción en suelo con banda
- **Alternativas por id:** `abd_04` Hip Abduction de pie con banda (otro equipo, misma estabilidad) · `abd_03` Abducción en cuadrupedia (mismo equipo, misma estabilidad) · `glut_09` Clamshell (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** tobillera
- **Confianza:** alto · **fuentes:** mcbeth2012 (directa), distefano2009 (directa), sinsurin2015 (directa), openstax_11_6 (anatomia)
- **Nombre anterior:** Patada lateral con tobillera
- **Ejecución variable:** de pie o acostada de costado
- **Observaciones:** Se hace por lado y el catálogo la marca bilateral. Estabilidad y tronco: los de la versión de pie, la más exigente. "Glúteo menor" como grupo no tiene respaldo por encima del glúteo medio.

#### `glut_abd_pausa` · Plancha lateral en banco con abducción

- **En pantalla:** Abductores · Glúteo medio · secundario "Glúteo mayor"
- **Principales:** Glúteo medio, Oblicuos
- **Secundarios:** Glúteo menor, Tensor de la fascia lata, Cuadrado lumbar
- **Estabilizadores:** Glúteo mayor, Transverso del abdomen, Serrato anterior, Deltoides medio, Erectores espinales
- **Patrón anatómico:** Abducción cadera (abducción cadera, antiinclinación lateral tronco) · **patrón del motor:** `abduccion`
- **Tipo:** Fuerza · estabilización · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida media · estabilización del tronco alta
- **Lado y apoyo:** Unilateral · plancha lateral
- **Equipo:** Banco **o** Banco + Banda (catálogo: "Sin equipamiento / Banda")
- **Familia:** Plancha lateral · **alternativa actual:** Hip Abduction de pie con banda
- **Alternativas por id:** `glut_patada_lateral` Patada lateral con tobillera (de pie o de costado) (otro equipo, exige menos estabilidad) · `abd_04` Hip Abduction de pie con banda (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → tempo · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** macadam2015 (variante), ekstrom2007 (variante), escamilla2016 (variante), distefano2009 (variante), openstax_11_6 (anatomia), openstax_11_4 (anatomia)
- **Nombre anterior:** Abducción con pausa
- **Observaciones:** Antebrazo en el banco y cadera en el aire; se eleva la pierna de arriba con pausa. Trabaja el glúteo medio de las dos piernas: la de arriba se mueve y la de abajo sostiene. La revisión leída ubica el puente lateral con abducción entre los de mayor actividad del glúteo medio, pero en el piso. Se hace por lado y el catálogo la marca bilateral y sin banco.

### Aductores

#### `adu_01` · Plancha Copenhague

- **En pantalla:** Aductores · Aductores · secundario "Oblicuos"
- **Principales:** Aductores
- **Secundarios:** Oblicuos
- **Estabilizadores:** Cuadrado lumbar, Glúteo medio, Transverso del abdomen
- **Patrón anatómico:** Aducción cadera (aducción cadera, antiinclinación lateral tronco) · **patrón del motor:** `aduccion`
- **Tipo:** Fuerza · estabilización · nivel C · se mide en segundos · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / alta / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida media · estabilización del tronco alta
- **Lado y apoyo:** Unilateral · plancha lateral
- **Equipo:** Banco **o** Anclaje de pies o compañero (catálogo: "Sin equipamiento / Banco")
- **Familia:** Aducción · **alternativa actual:** Aducción de pie con banda o polea
- **Alternativas por id:** `adu_03` Aducción de pie con banda o polea (otro equipo, exige menos estabilidad) · `adu_02` Aducción en máquina (otro equipo, exige menos estabilidad) · `abd_02` Apertura y cierre de piernas con tobilleras (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → palanca · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** serner2014 (directa), collings2026 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Necesita un banco o un compañero que sostenga la pierna. El glúteo medio y el cuadrado lumbar son inferencia.

#### `adu_02` · Aducción en máquina

- **En pantalla:** Aductores · Aductores · secundario "Grácil / Pectíneo"
- **Principales:** Aductores
- **Secundarios:** —
- **Estabilizadores:** —
- **Patrón anatómico:** Aducción cadera (aducción cadera) · **patrón del motor:** `aduccion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida ninguna · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · máquina sentado
- **Equipo:** Máquina (catálogo: "Máquina")
- **Familia:** Aducción · **alternativa actual:** Aducción de pie con banda o polea
- **Alternativas por id:** `adu_03` Aducción de pie con banda o polea (sin máquina, exige más estabilidad) · `abd_02` Apertura y cierre de piernas con tobilleras (sin máquina, misma estabilidad) · `adu_01` Plancha Copenhague (sin máquina, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** máquina polea
- **Confianza:** alto · **fuentes:** brandt2013 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Grácil y pectíneo son aductores: el secundario actual repite al principal.

#### `adu_03` · Aducción de pie con banda o polea

- **En pantalla:** Aductores · Aductores · secundario "Core"
- **Principales:** Aductores
- **Secundarios:** —
- **Estabilizadores:** Glúteo medio, Oblicuos, Erectores espinales
- **Patrón anatómico:** Aducción cadera (aducción cadera) · **patrón del motor:** `aduccion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · de pie unilateral
- **Equipo:** Banda **o** Polea (catálogo: "Banda/Polea")
- **Familia:** Aducción · **alternativa actual:** Aducción en máquina
- **Alternativas por id:** `adu_02` Aducción en máquina (otro equipo, exige menos estabilidad) · `abd_02` Apertura y cierre de piernas con tobilleras (otro equipo, exige menos estabilidad) · `adu_01` Plancha Copenhague (otro equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** banda
- **Confianza:** alto · **fuentes:** serner2014 (directa), brandt2013 (directa), openstax_11_6 (anatomia)
- **Observaciones:** La versión en polea se infiere de la de banda.

#### `adu_04` · Sentadilla sumo con mancuerna

- **En pantalla:** Aductores · Aductor mayor · secundario "Glúteos"
- **Principales:** Cuádriceps, Glúteo mayor
- **Secundarios:** Aductores, Isquiosurales
- **Estabilizadores:** Erectores espinales, Oblicuos
- **Patrón anatómico:** Sentadilla (extensión cadera, extensión rodilla, aducción cadera) · **patrón del motor:** `sentadilla`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / media
- **Columna (heurística):** carga externa media · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Mancuernas (catálogo: "Mancuerna")
- **Familia:** Sentadilla · **alternativa actual:** Sentadilla goblet
- **Alternativas por id:** `cua_03` Sentadilla goblet (mismo equipo, misma estabilidad) · `cua_06` Sentadilla con talones sobre disco (otro equipo, misma estabilidad) · `cua_01` Sentadilla Libre (otro equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → rango → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** coratella2021 (variante), paoli2009 (variante), delmore2014 (variante), collings2026 (variante), openstax_11_6 (anatomia)
- **Observaciones:** La postura sumo suma trabajo de aductores, pero quedó última para el aductor largo entre seis ejercicios. Los principales son cuádriceps y glúteo.
- **Queda para después:** Fase 3: cambiar el músculo en pantalla (hoy Aductores; trabaja sobre todo cuádriceps y glúteo).

### Gemelos

#### `gem_01` · Salto a la soga

- **En pantalla:** Gemelos · Gemelos · secundario "Cardio"
- **Principales:** Gastrocnemio, Sóleo
- **Secundarios:** Cuádriceps
- **Estabilizadores:** Tibial anterior, Peroneos, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Salto reactivo (flexión plantar) · **patrón del motor:** `gemelos`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Soga (catálogo: "Soga para saltar")
- **Familia:** Salto tobillo · **alternativa actual:** Salto en el lugar
- **Alternativas por id:** ninguna coherente en el catálogo
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → unilateral · **carga:** sin carga
- **Confianza:** medio · **fuentes:** kaewja2025 (directa), haug2026 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Es un ejercicio reactivo, pero el catálogo lo cuenta como fuerza y en reps. "Cardio" no es un músculo.
- **Queda para después:** Paso aparte: pasarlo de fuerza a pliometría, porque cambia las rutinas automáticas.

#### `gem_02` · Elevación de talones de pie

- **En pantalla:** Gemelos · Gemelos · secundario "Sóleo"
- **Principales:** Gastrocnemio, Sóleo
- **Secundarios:** —
- **Estabilizadores:** Peroneos, Tibial anterior
- **Patrón anatómico:** Flexión plantar (flexión plantar) · **patrón del motor:** `gemelos`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Cajón, step o escalón **o** Cajón, step o escalón + Mancuernas **o** Mancuernas (catálogo: "Escalón/Mancuerna")
- **Familia:** Elevación talones rodilla extendida · **alternativa actual:** Elevación en suelo
- **Alternativas por id:** `gem_05` Elevación de talones a una pierna (mismo equipo, exige más estabilidad) · `gem_04` Prensa en punta de pies (otro equipo, exige menos estabilidad) · `gem_03` Elevación de talones sentada (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → rango → tempo → unilateral · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** kinoshita2023 (directa), hebert2012 (directa), ace_calf (directa), openstax_11_6 (anatomia)

#### `gem_03` · Elevación de talones sentada

- **En pantalla:** Gemelos · Sóleo · secundario "Gemelos"
- **Principales:** Sóleo
- **Secundarios:** Gastrocnemio
- **Estabilizadores:** —
- **Patrón anatómico:** Flexión plantar (flexión plantar) · **patrón del motor:** `gemelos`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida ninguna · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · sentado
- **Equipo:** Mancuernas + Banco (catálogo: "Mancuerna en rodillas")
- **Familia:** Elevación talones rodilla flexionada · **alternativa actual:** Elevación en suelo
- **Alternativas por id:** `gem_04` Prensa en punta de pies (otro equipo, misma estabilidad) · `gem_02` Elevación de talones de pie (otro equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** kinoshita2023 (directa), hebert2012 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Con la rodilla flexionada el gastrocnemio aporta menos. Falta el asiento en el equipo.

#### `gem_04` · Prensa en punta de pies

- **En pantalla:** Gemelos · Gemelos · secundario "Sóleo"
- **Principales:** Gastrocnemio, Sóleo
- **Secundarios:** —
- **Estabilizadores:** —
- **Patrón anatómico:** Flexión plantar (flexión plantar) · **patrón del motor:** `gemelos`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · máquina sentado
- **Equipo:** Máquina (catálogo: "Máquina de prensa")
- **Familia:** Elevación talones rodilla extendida · **alternativa actual:** Elevación de talones en suelo
- **Alternativas por id:** `gem_02` Elevación de talones de pie (sin máquina, exige más estabilidad) · `gem_05` Elevación de talones a una pierna (sin máquina, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → rango → tempo · **carga:** máquina polea
- **Confianza:** medio · **fuentes:** kinoshita2023 (variante), hebert2012 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Rodilla extendida, como de pie; no hay estudio leído en prensa.

#### `gem_05` · Elevación de talones a una pierna

- **En pantalla:** Gemelos · Gemelos / Sóleo · secundario "Tobillo"
- **Principales:** Gastrocnemio, Sóleo
- **Secundarios:** —
- **Estabilizadores:** Peroneos, Tibial anterior, Glúteo medio
- **Patrón anatómico:** Flexión plantar (flexión plantar) · **patrón del motor:** `gemelos`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Unilateral · de pie unilateral
- **Equipo:** Cajón, step o escalón **o** Cajón, step o escalón + Mancuernas **o** Mancuernas (catálogo: "Escalón/Mancuerna")
- **Familia:** Elevación talones rodilla extendida · **alternativa actual:** Elevación de talones de pie
- **Alternativas por id:** `gem_02` Elevación de talones de pie (mismo equipo, exige menos estabilidad) · `gem_04` Prensa en punta de pies (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → rango → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** hebert2012 (directa), kinoshita2023 (variante), openstax_11_6 (anatomia)
- **Observaciones:** "Tobillo" es una articulación, no un músculo secundario.

#### `gem_06` · Elevación de tibial anterior

- **En pantalla:** Gemelos · Tibial anterior · secundario "Tobillo"
- **Principales:** Tibial anterior
- **Secundarios:** —
- **Estabilizadores:** Gastrocnemio, Sóleo
- **Patrón anatómico:** Flexión dorsal (flexión dorsal) · **patrón del motor:** `gemelos`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida ninguna · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Sin equipo **o** Pared (catálogo: "Sin equipamiento")
- **Familia:** Dorsiflexión · **alternativa actual:** Caminata en talones
- **Alternativas por id:** ninguna coherente en el catálogo
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → unilateral · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** ace_calf (variante), baldim2024 (variante), openstax_11_6 (anatomia)
- **Observaciones:** El tibial anterior es antagonista de los gemelos: si en la Fase 3 se suma por categoría, contaría volumen falso de pantorrilla.
- **Queda para después:** Fase 3: cambiar el músculo en pantalla (hoy Gemelos; el tibial anterior es el antagonista y la app no tiene un grupo para él).

### Espalda

#### `esp_01` · Dominadas

- **En pantalla:** Espalda · Dorsal ancho · secundario "Bíceps"
- **Principales:** Dorsal ancho
- **Secundarios:** Bíceps, Braquial, Trapecio inferior, Deltoides posterior
- **Estabilizadores:** Romboides, Manguito rotador, Recto abdominal, Oblicuos, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Tracción vertical (aducción hombro, extensión hombro, flexión codo) · **patrón del motor:** `traccion_vertical`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / media / alta
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · colgado
- **Equipo:** Barra de dominadas (catálogo: "Barra dominadas")
- **Familia:** Jalón dominada · **alternativa actual:** Jalón al pecho
- **Alternativas por id:** `esp_03` Jalón al pecho (otro equipo, exige menos estabilidad) · `esp_04` Remo polea baja (otro equipo, exige menos estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → carga · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** youdas2010 (directa), rabello2024 (directa), openstax_11_5 (anatomia)
- **Observaciones:** El agarre supino suma bíceps y pectoral; el prono, trapecio inferior.

#### `esp_02` · Remo con barra

- **En pantalla:** Espalda · Dorsal / Romboides · secundario "Trapecio"
- **Principales:** Dorsal ancho, Romboides, Trapecio medio
- **Secundarios:** Bíceps, Braquial, Deltoides posterior, Trapecio inferior
- **Estabilizadores:** Erectores espinales, Multífidos, Isquiosurales, Glúteo mayor, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Tracción horizontal (extensión hombro, retracción escapular, flexión codo) · **patrón del motor:** `traccion_horizontal`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / media / alta
- **Columna (con evidencia):** carga externa alta · demanda lumbar sostenida alta · estabilización del tronco alta · `cargaEspaldaBaja`
- **Lado y apoyo:** Bilateral · inclinado sin apoyo
- **Equipo:** Barra y discos (catálogo: "Barra")
- **Familia:** Remo · **alternativa actual:** Remo con Mancuerna
- **Alternativas por id:** `esp_06` Remo en prono (sin barra, exige menos estabilidad) · `esp_05` Remo con Mancuerna (sin barra, misma estabilidad) · `esp_04` Remo polea baja (sin barra, exige menos estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** barra
- **Confianza:** alto · **fuentes:** fenwick2009 (directa), openstax_11_5 (anatomia)
- **Observaciones:** El tronco inclinado sin apoyo es lo que agrega la demanda lumbar.

#### `esp_03` · Jalón al pecho

- **En pantalla:** Espalda · Dorsal ancho · secundario "Bíceps"
- **Principales:** Dorsal ancho
- **Secundarios:** Bíceps, Braquial, Trapecio medio, Trapecio inferior, Deltoides posterior
- **Estabilizadores:** Manguito rotador, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Tracción vertical (aducción hombro, extensión hombro, flexión codo) · **patrón del motor:** `traccion_vertical`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · sentado
- **Equipo:** Polea (catálogo: "Polea")
- **Familia:** Jalón dominada · **alternativa actual:** Dominadas
- **Alternativas por id:** `esp_01` Dominadas (sin máquina, exige más estabilidad) · `esp_04` Remo polea baja (mismo equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** máquina polea
- **Confianza:** alto · **fuentes:** andersen2014 (directa), lusk2010 (directa), difonza2026 (directa), openstax_11_5 (anatomia)

#### `esp_04` · Remo polea baja

- **En pantalla:** Espalda · Romboides + Trapecio · secundario "Dorsal"
- **Principales:** Dorsal ancho, Romboides, Trapecio medio
- **Secundarios:** Bíceps, Braquial, Deltoides posterior, Trapecio inferior
- **Estabilizadores:** Erectores espinales, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Tracción horizontal (extensión hombro, retracción escapular, flexión codo) · **patrón del motor:** `traccion_horizontal`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / media
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · sentado
- **Equipo:** Polea (catálogo: "Polea")
- **Familia:** Remo · **alternativa actual:** Remo con Mancuerna
- **Alternativas por id:** `esp_06` Remo en prono (sin máquina, misma estabilidad) · `esp_05` Remo con Mancuerna (sin máquina, exige más estabilidad) · `esp_02` Remo con barra (sin máquina, exige más estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** máquina polea
- **Confianza:** alto · **fuentes:** padovan2025 (directa), difonza2026 (directa), openstax_11_5 (anatomia)
- **Observaciones:** Con agarre angosto y codo bajo se orienta más al dorsal.

#### `esp_05` · Remo con Mancuerna

- **En pantalla:** Espalda · Dorsal ancho · secundario "Bíceps"
- **Principales:** Dorsal ancho, Romboides
- **Secundarios:** Bíceps, Braquial, Deltoides posterior, Trapecio medio
- **Estabilizadores:** Erectores espinales, Oblicuos, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Tracción horizontal (extensión hombro, retracción escapular, flexión codo) · **patrón del motor:** `traccion_horizontal`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / media
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Unilateral · apoyo mano
- **Equipo:** Mancuernas + Banco **o** Mancuernas (catálogo: "Mancuerna")
- **Familia:** Remo · **alternativa actual:** Remo en polea
- **Alternativas por id:** `esp_06` Remo en prono (mismo equipo, exige menos estabilidad) · `esp_04` Remo polea baja (otro equipo, exige menos estabilidad) · `esp_02` Remo con barra (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** sí
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** fenwick2009 (variante), zhu2025 (variante), openstax_11_5 (anatomia)
- **Observaciones:** El apoyo de la mano es una condición de la ejecución; sin apoyo habría que tratarlo como remo inclinado.

#### `esp_06` · Remo en prono

- **En pantalla:** Espalda · Trapecio + Deltoides · secundario "Trapecio medio"
- **Principales:** Romboides, Trapecio medio, Dorsal ancho
- **Secundarios:** Bíceps, Braquial, Deltoides posterior, Trapecio inferior
- **Estabilizadores:** Manguito rotador, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Tracción horizontal (extensión hombro, retracción escapular, flexión codo) · **patrón del motor:** `traccion_horizontal`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · apoyo pecho
- **Equipo:** Banco + Mancuernas (catálogo: "Banco + Mancuernas")
- **Familia:** Remo · **alternativa actual:** Remo con Mancuerna
- **Alternativas por id:** `esp_05` Remo con Mancuerna (mismo equipo, exige más estabilidad) · `esp_04` Remo polea baja (otro equipo, misma estabilidad) · `esp_02` Remo con barra (otro equipo, exige más estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** ekstrom2003 (variante), fenwick2009 (variante), openstax_11_5 (anatomia)
- **Observaciones:** Con el pecho apoyado baja mucho la exigencia de sostener el tronco.

#### `esp_07` · Face Pull

- **En pantalla:** Espalda · Trapecio medio · secundario "Deltoides post."
- **Principales:** Deltoides posterior, Trapecio medio
- **Secundarios:** Manguito rotador, Romboides, Trapecio inferior
- **Estabilizadores:** Trapecio superior, Oblicuos, Bíceps
- **Patrón anatómico:** Abducción horizontal hombro (abducción horizontal hombro, rotación externa hombro, retracción escapular) · **patrón del motor:** `deltoides_posterior`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Polea **o** Banda (catálogo: "Polea/Banda elástica")
- **Familia:** Hombro posterior · **alternativa actual:** Face Pull con banda
- **Alternativas por id:** `hom_03` Vuelo posterior (otro equipo, exige más estabilidad) · `esp_06` Remo en prono (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** máquina polea
- **Confianza:** medio · **fuentes:** zhu2025 (directa), fukunaga2022 (variante), rabello2024 (variante), openstax_11_5 (anatomia)
- **Observaciones:** La fuente directa es un modelo muscular con 10 hombres, no EMG. El deltoides posterior es co-principal; hoy figura como secundario.

### Pecho

#### `pec_01` · Press de Banca

- **En pantalla:** Pecho · Pectoral mayor · secundario "Tríceps / Hombro"
- **Principales:** Pectoral mayor
- **Secundarios:** Tríceps, Deltoides anterior
- **Estabilizadores:** Serrato anterior, Manguito rotador, Dorsal ancho
- **Patrón anatómico:** Empuje horizontal (aducción horizontal hombro, extensión codo) · **patrón del motor:** `empuje_horizontal`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / alta
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Barra y discos + Banco (catálogo: "Banco + Barra")
- **Familia:** Press pecho · **alternativa actual:** Flexiones de brazos
- **Alternativas por id:** `pec_03` Flexiones de brazos (sin equipo, misma estabilidad) · `pec_02` Press inclinado mancuernas (sin barra, misma estabilidad) · `pec_04` Aperturas mancuernas (sin barra, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** barra
- **Confianza:** alto · **fuentes:** stastny2017 (directa), ridao2020 (directa), solstad2020 (directa), openstax_11_5 (anatomia)

#### `cruces-polea` · Cruces en Polea

- **En pantalla:** Pecho · Pectoral mayor · secundario "Hombro ant."
- **Principales:** Pectoral mayor
- **Secundarios:** Deltoides anterior
- **Estabilizadores:** Bíceps, Serrato anterior, Oblicuos
- **Patrón anatómico:** Aducción horizontal hombro (aducción horizontal hombro) · **patrón del motor:** `aperturas`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Polea (catálogo: "Polea")
- **Familia:** Aperturas · **alternativa actual:** Aperturas con Mancuernas
- **Alternativas por id:** `pec_04` Aperturas mancuernas (sin máquina, misma estabilidad) · `pec_03` Flexiones de brazos (sin equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** máquina polea
- **Confianza:** medio · **fuentes:** schutz2022 (directa), welsch2005 (variante), openstax_11_5 (anatomia)
- **Observaciones:** La fuente directa mide movimiento y carga articular, no activación.

#### `pec_02` · Press inclinado mancuernas

- **En pantalla:** Pecho · Pectoral superior · secundario "Tríceps"
- **Principales:** Pectoral mayor, porción clavicular
- **Secundarios:** Pectoral mayor, Deltoides anterior, Tríceps
- **Estabilizadores:** Serrato anterior, Manguito rotador
- **Patrón anatómico:** Empuje horizontal (aducción horizontal hombro, flexión hombro, extensión codo) · **patrón del motor:** `empuje_horizontal`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / alta
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · tendido inclinado
- **Equipo:** Banco inclinado + Mancuernas (catálogo: "Banco inclinado + Mancuernas")
- **Familia:** Press pecho · **alternativa actual:** Flexiones inclinadas
- **Alternativas por id:** `pec_01` Press de Banca (otro equipo, misma estabilidad) · `pec_03` Flexiones de brazos (sin equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** ridao2020 (variante), welsch2005 (variante), openstax_11_5 (anatomia)
- **Observaciones:** El efecto de la inclinación está respaldado con barra; pasados los 45° predomina el deltoides anterior.

#### `pec_03` · Flexiones de brazos

- **En pantalla:** Pecho · Pectoral mayor · secundario "Tríceps"
- **Principales:** Pectoral mayor
- **Secundarios:** Tríceps, Deltoides anterior
- **Estabilizadores:** Serrato anterior, Recto abdominal, Oblicuos, Glúteo mayor
- **Patrón anatómico:** Empuje horizontal (aducción horizontal hombro, extensión codo) · **patrón del motor:** `empuje_horizontal`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Bilateral · plancha
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Press pecho · **alternativa actual:** Flexiones en rodillas
- **Alternativas por id:** `pec_01` Press de Banca (otro equipo, misma estabilidad) · `pec_02` Press inclinado mancuernas (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → palanca · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** gottschall2018 (directa), kowalski2022 (directa), openstax_11_5 (anatomia)

#### `pec_04` · Aperturas mancuernas

- **En pantalla:** Pecho · Pectoral mayor · secundario "Hombro ant."
- **Principales:** Pectoral mayor
- **Secundarios:** Deltoides anterior
- **Estabilizadores:** Bíceps, Manguito rotador, Serrato anterior
- **Patrón anatómico:** Aducción horizontal hombro (aducción horizontal hombro) · **patrón del motor:** `aperturas`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Banco + Mancuernas (catálogo: "Banco + Mancuernas")
- **Familia:** Aperturas · **alternativa actual:** Aperturas en suelo
- **Alternativas por id:** `cruces-polea` Cruces en Polea (otro equipo, misma estabilidad) · `pec_03` Flexiones de brazos (sin equipo, misma estabilidad) · `pec_01` Press de Banca (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** solstad2020 (directa), welsch2005 (directa), openstax_11_5 (anatomia)

### Hombros

#### `hom_01` · Press hombros

- **En pantalla:** Hombros · Deltoides anterior · secundario "Tríceps"
- **Principales:** Deltoides anterior, Deltoides medio
- **Secundarios:** Tríceps, Trapecio superior, Pectoral mayor, porción clavicular
- **Estabilizadores:** Serrato anterior, Manguito rotador, Oblicuos, Erectores espinales
- **Patrón anatómico:** Empuje vertical (abducción hombro, flexión hombro, extensión codo) · **patrón del motor:** `empuje_vertical`
- **Tipo:** Fuerza · multiarticular · nivel A · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / alta
- **Columna (heurística):** carga externa media · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · variable
- **Equipo:** Mancuernas **o** Barra y discos (catálogo: "Mancuernas/Barra")
- **Familia:** Press hombros · **alternativa actual:** Press con banda
- **Alternativas por id:** `hom_05` Arnold Press (mismo equipo, misma estabilidad) · `hom_06` Press de hombros unilateral (mismo equipo, exige más estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** saeter2013 (directa), saeter2012 (directa), rabello2024 (variante), openstax_11_5 (anatomia)
- **Ejecución variable:** de pie o sentada
- **Observaciones:** Estabilidad y columna: las de la versión de pie, la más exigente. Sentada baja la exigencia de tronco.

#### `hom_02` · Elevaciones laterales

- **En pantalla:** Hombros · Deltoides lateral · secundario "Trapecio sup."
- **Principales:** Deltoides medio
- **Secundarios:** Deltoides anterior, Trapecio superior
- **Estabilizadores:** Manguito rotador, Serrato anterior
- **Patrón anatómico:** Abducción hombro (abducción hombro) · **patrón del motor:** `elevacion_lateral`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Mancuernas (catálogo: "Mancuernas")
- **Familia:** Elevación hombro · **alternativa actual:** Elevaciones con banda
- **Alternativas por id:** `hom_01` Press hombros (mismo equipo, exige más estabilidad) · `hom_05` Arnold Press (mismo equipo, exige más estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** coratella2020 (directa), rabello2024 (directa), openstax_11_5 (anatomia)

#### `hom_03` · Vuelo posterior

- **En pantalla:** Hombros · Deltoides posterior · secundario "Romboides"
- **Principales:** Deltoides posterior
- **Secundarios:** Romboides, Trapecio medio, Manguito rotador
- **Estabilizadores:** Erectores espinales, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Abducción horizontal hombro (abducción horizontal hombro, retracción escapular) · **patrón del motor:** `deltoides_posterior`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · variable
- **Equipo:** Mancuernas **o** Mancuernas + Banco (catálogo: "Mancuernas")
- **Familia:** Hombro posterior · **alternativa actual:** Vuelo posterior con banda
- **Alternativas por id:** `esp_07` Face Pull (otro equipo, exige menos estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** zhu2025 (directa), schoenfeld2013 (variante), franke2015 (variante), openstax_11_5 (anatomia)
- **Ejecución variable:** de pie inclinada o sentada
- **Observaciones:** Estabilidad y columna: las de la versión de pie inclinada, que sostiene la zona lumbar; no tiene cargaEspaldaBaja. La fuente directa es un modelo muscular, no EMG.

#### `hom_05` · Arnold Press

- **En pantalla:** Hombros · Deltoides completo · secundario "Tríceps"
- **Principales:** Deltoides anterior, Deltoides medio
- **Secundarios:** Tríceps, Trapecio superior, Pectoral mayor, porción clavicular
- **Estabilizadores:** Serrato anterior, Manguito rotador, Oblicuos, Erectores espinales
- **Patrón anatómico:** Empuje vertical (abducción hombro, flexión hombro, rotación externa hombro, extensión codo) · **patrón del motor:** `empuje_vertical`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / media
- **Columna (heurística):** carga externa media · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · variable
- **Equipo:** Mancuernas (catálogo: "Mancuernas")
- **Familia:** Press hombros · **alternativa actual:** Press de hombros unilateral
- **Alternativas por id:** `hom_01` Press hombros (mismo equipo, misma estabilidad) · `hom_06` Press de hombros unilateral (mismo equipo, exige más estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** carga → repeticiones → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** saeter2013 (variante), rabello2024 (variante), openstax_11_5 (anatomia)
- **Ejecución variable:** de pie o sentada
- **Observaciones:** Estabilidad y columna: las de la versión de pie, la más exigente. "Deltoides completo" no está respaldado: en los empujes el posterior participa poco. No se leyó un estudio del Arnold.

#### `hom_06` · Press de hombros unilateral

- **En pantalla:** Hombros · Deltoides anterior · secundario "Core"
- **Principales:** Deltoides anterior, Deltoides medio
- **Secundarios:** Tríceps, Trapecio superior
- **Estabilizadores:** Oblicuos, Erectores espinales, Recto abdominal, Serrato anterior, Manguito rotador
- **Patrón anatómico:** Empuje vertical (abducción hombro, flexión hombro, extensión codo, antiinclinación lateral tronco) · **patrón del motor:** `empuje_vertical`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / media
- **Columna (con evidencia):** carga externa media · demanda lumbar sostenida media · estabilización del tronco alta
- **Lado y apoyo:** Unilateral · de pie
- **Equipo:** Mancuernas (catálogo: "Mancuerna")
- **Familia:** Press hombros · **alternativa actual:** Press hombros
- **Alternativas por id:** `hom_01` Press hombros (mismo equipo, exige menos estabilidad) · `hom_05` Arnold Press (mismo equipo, exige menos estabilidad)
- **Región:** superior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** saeter2012 (directa), saeter2013 (variante), openstax_11_5 (anatomia)
- **Observaciones:** El secundario "Core" es estabilizador; el tríceps falta. Nivel C, aunque es compuesto.

### Tríceps

#### `tri_01` · Fondos de banco

- **En pantalla:** Tríceps · Tríceps · secundario "Pecho / Hombro"
- **Principales:** Tríceps
- **Secundarios:** Deltoides anterior, Pectoral mayor
- **Estabilizadores:** Romboides, Trapecio inferior, Manguito rotador
- **Patrón anatómico:** Extensión codo (extensión codo, flexión hombro) · **patrón del motor:** `triceps`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / baja / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · apoyo manos
- **Equipo:** Banco (catálogo: "Banco")
- **Familia:** Fondos · **alternativa actual:** Fondos en suelo
- **Alternativas por id:** `tri_04` Extensión de tríceps con banda hacia abajo (otro equipo, misma estabilidad) · `tri_06` Extensión en Polea (otro equipo, misma estabilidad) · `tri_05` Press Francés (otro equipo, exige más estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → palanca → tempo → carga · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** mckenzie2022 (directa), ace_triceps (directa), openstax_11_5 (anatomia)
- **Observaciones:** Pide mucha extensión de hombro; las dos fuentes lo señalan.

#### `tri_02` · Copa tríceps

- **En pantalla:** Tríceps · Tríceps largo · secundario "Tríceps"
- **Principales:** Tríceps
- **Secundarios:** —
- **Estabilizadores:** Deltoides anterior, Serrato anterior, Oblicuos
- **Patrón anatómico:** Extensión codo (extensión codo) · **patrón del motor:** `triceps`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / baja / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · variable
- **Equipo:** Mancuernas (catálogo: "Mancuerna")
- **Familia:** Extensión codo · **alternativa actual:** Copa con banda
- **Alternativas por id:** `tri_05` Press Francés (otro equipo, exige más estabilidad) · `tri_06` Extensión en Polea (otro equipo, misma estabilidad) · `tri_04` Extensión de tríceps con banda hacia abajo (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** maeo2023 (variante), alves2018 (directa), ace_triceps (directa), openstax_11_5 (anatomia)
- **Ejecución variable:** de pie o sentada
- **Observaciones:** Brazo por encima de la cabeza: cabeza larga estirada. Estabilidad y columna: las de la versión de pie. El secundario "Tríceps" repite al principal.

#### `tri_03` · Kick-back tríceps

- **En pantalla:** Tríceps · Tríceps · secundario "Tríceps lateral"
- **Principales:** Tríceps
- **Secundarios:** —
- **Estabilizadores:** Deltoides posterior, Dorsal ancho, Erectores espinales
- **Patrón anatómico:** Extensión codo (extensión codo) · **patrón del motor:** `triceps`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida media · estabilización del tronco media
- **Lado y apoyo:** Bilateral · inclinado sin apoyo
- **Equipo:** Mancuernas **o** Mancuernas + Banco (catálogo: "Mancuernas")
- **Familia:** Extensión codo · **alternativa actual:** Extensión con banda
- **Alternativas por id:** `tri_04` Extensión de tríceps con banda hacia abajo (otro equipo, exige menos estabilidad) · `tri_06` Extensión en Polea (otro equipo, exige menos estabilidad) · `tri_02` Copa tríceps (mismo equipo, exige menos estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** ace_triceps (directa), openstax_11_5 (anatomia)
- **Observaciones:** El secundario es una porción del mismo músculo. La única fuente directa es un extracto de ACE.

#### `tri_04` · Extensión de tríceps con banda hacia abajo

- **En pantalla:** Tríceps · Tríceps completo · secundario "Tríceps"
- **Principales:** Tríceps
- **Secundarios:** —
- **Estabilizadores:** Dorsal ancho, Oblicuos, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Extensión codo (extensión codo) · **patrón del motor:** `triceps`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Banda (catálogo: "Banda elástica")
- **Familia:** Extensión codo · **alternativa actual:** Tríceps banda
- **Alternativas por id:** `tri_06` Extensión en Polea (otro equipo, misma estabilidad) · `tri_03` Kick-back tríceps (otro equipo, exige más estabilidad) · `tri_02` Copa tríceps (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** banda
- **Confianza:** medio · **fuentes:** hussain2020 (variante), ace_triceps (variante), maeo2023 (variante), openstax_11_5 (anatomia)
- **Nombre anterior:** Tríceps banda elástica
- **Observaciones:** Codo hacia abajo con el brazo al costado, como en polea (tri_06). Las fuentes son de la versión en polea. La banda se fija arriba.

#### `tri_05` · Press Francés

- **En pantalla:** Tríceps · Tríceps largo · secundario "Tríceps medial"
- **Principales:** Tríceps
- **Secundarios:** —
- **Estabilizadores:** Deltoides anterior, Dorsal ancho, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Extensión codo (extensión codo) · **patrón del motor:** `triceps`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Barra Z + Banco **o** Mancuernas + Banco (catálogo: "Barra EZ / Mancuernas")
- **Familia:** Extensión codo · **alternativa actual:** Copa tríceps
- **Alternativas por id:** `tri_02` Copa tríceps (otro equipo, exige menos estabilidad) · `tri_06` Extensión en Polea (otro equipo, exige menos estabilidad) · `tri_04` Extensión de tríceps con banda hacia abajo (otro equipo, exige menos estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** barra
- **Confianza:** alto · **fuentes:** alves2018 (directa), ace_triceps (directa), openstax_11_5 (anatomia)
- **Observaciones:** Falta el banco en el equipo.

#### `tri_06` · Extensión en Polea

- **En pantalla:** Tríceps · Tríceps completo · secundario "Tríceps lateral"
- **Principales:** Tríceps
- **Secundarios:** —
- **Estabilizadores:** Dorsal ancho, Oblicuos, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Extensión codo (extensión codo) · **patrón del motor:** `triceps`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Polea (catálogo: "Polea")
- **Familia:** Extensión codo · **alternativa actual:** Extensión de tríceps con banda hacia abajo
- **Alternativas por id:** `tri_04` Extensión de tríceps con banda hacia abajo (sin máquina, misma estabilidad) · `tri_02` Copa tríceps (sin máquina, misma estabilidad) · `tri_05` Press Francés (sin máquina, exige más estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** máquina polea
- **Confianza:** alto · **fuentes:** hussain2020 (directa), ace_triceps (directa), maeo2023 (variante), openstax_11_5 (anatomia)

### Bíceps

#### `bic_01` · Curl en barra Z

- **En pantalla:** Bíceps · Bíceps / Braquial · secundario "Braquial"
- **Principales:** Bíceps, Braquial
- **Secundarios:** Braquiorradial
- **Estabilizadores:** Deltoides anterior, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Flexión codo (flexión codo) · **patrón del motor:** `biceps`
- **Tipo:** Fuerza · monoarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Barra Z (catálogo: "Barra Z")
- **Familia:** Curl bíceps · **alternativa actual:** Curl mancuernas
- **Alternativas por id:** `bic_02` Curl mancuernas (sin barra, misma estabilidad) · `bic_04` Curl concentrado (sin barra, misma estabilidad) · `bic_03` Curl martillo (sin barra, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** barra
- **Confianza:** alto · **fuentes:** marcolin2018 (directa), ace_biceps (directa), openstax_11_5 (anatomia)

#### `bic_02` · Curl mancuernas

- **En pantalla:** Bíceps · Bíceps · secundario "Antebrazo"
- **Principales:** Bíceps, Braquial
- **Secundarios:** Braquiorradial
- **Estabilizadores:** Deltoides anterior, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Flexión codo (flexión codo) · **patrón del motor:** `biceps`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Mancuernas (catálogo: "Mancuernas")
- **Familia:** Curl bíceps · **alternativa actual:** Curl con banda
- **Alternativas por id:** `bic_01` Curl en barra Z (otro equipo, misma estabilidad) · `bic_03` Curl martillo (mismo equipo, misma estabilidad) · `bic_04` Curl concentrado (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** marcolin2018 (directa), croskery2026 (directa), openstax_11_5 (anatomia)

#### `bic_03` · Curl martillo

- **En pantalla:** Bíceps · Bíceps / Braquial · secundario "Antebrazo"
- **Principales:** Braquial, Braquiorradial, Bíceps
- **Secundarios:** —
- **Estabilizadores:** Deltoides anterior, Flexores del antebrazo (agarre)
- **Patrón anatómico:** Flexión codo (flexión codo) · **patrón del motor:** `biceps`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Mancuernas (catálogo: "Mancuernas")
- **Familia:** Curl bíceps · **alternativa actual:** Curl martillo con banda
- **Alternativas por id:** `bic_02` Curl mancuernas (mismo equipo, misma estabilidad) · `bic_01` Curl en barra Z (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** croskery2026 (directa), coratella2023 (variante), openstax_11_5 (anatomia)
- **Observaciones:** El bíceps mostró la menor amplitud entre cuatro curls. Las fuentes no coinciden sobre el braquiorradial, y ninguna midió el braquial.

#### `bic_04` · Curl concentrado

- **En pantalla:** Bíceps · Bíceps · secundario "Bíceps"
- **Principales:** Bíceps, Braquial
- **Secundarios:** Braquiorradial
- **Estabilizadores:** Flexores del antebrazo (agarre)
- **Patrón anatómico:** Flexión codo (flexión codo) · **patrón del motor:** `biceps`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Unilateral · sentado
- **Equipo:** Mancuernas + Banco (catálogo: "Mancuerna")
- **Familia:** Curl bíceps · **alternativa actual:** Curl con banda
- **Alternativas por id:** `bic_02` Curl mancuernas (otro equipo, misma estabilidad) · `bic_01` Curl en barra Z (otro equipo, misma estabilidad)
- **Región:** superior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** ace_biceps (directa), croskery2026 (directa), openstax_11_5 (anatomia)
- **Observaciones:** El secundario "Bíceps" repite al principal. Falta el asiento.

### Abdominales

#### `abs_01` · Rueda abdominal

- **En pantalla:** Abdominales · Recto abdominal · secundario "Serrato"
- **Principales:** Recto abdominal, Oblicuos
- **Secundarios:** Dorsal ancho
- **Estabilizadores:** Serrato anterior, Tríceps, Glúteo mayor, Psoas ilíaco (flexores de cadera), Transverso del abdomen
- **Patrón anatómico:** Core antiextensión (antiextensión tronco, extensión hombro) · **patrón del motor:** `core_antiextension`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / alta / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Bilateral · arrodillado
- **Equipo:** Rueda abdominal (catálogo: "Rueda abdominal")
- **Familia:** Rollout · **alternativa actual:** Plancha arriba-abajo
- **Alternativas por id:** `abs_02` Plancha arriba-abajo (sin equipo, misma estabilidad) · `cor_01` La Plancha (sin equipo, exige menos estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → rango → tempo · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** escamilla2006a (variante), escamilla2006b (directa), cugliari2017 (variante), openstax_11_4 (anatomia)
- **Observaciones:** El dorsal está mejor respaldado como secundario que el serrato.

#### `abs_02` · Plancha arriba-abajo

- **En pantalla:** Abdominales · Core · secundario "Pecho"
- **Principales:** Recto abdominal, Oblicuos
- **Secundarios:** Tríceps, Pectoral mayor, Deltoides anterior
- **Estabilizadores:** Serrato anterior, Glúteo mayor, Transverso del abdomen
- **Patrón anatómico:** Core antiextensión (antiextensión tronco, antirrotación tronco, extensión codo) · **patrón del motor:** `core_antiextension`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Alternado · plancha
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Plancha dinámica · **alternativa actual:** La Plancha
- **Alternativas por id:** `cor_01` La Plancha (mismo equipo, exige menos estabilidad) · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna (otro equipo, misma estabilidad) · `abi_01` Mountain Climber (mismo equipo, exige menos estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → palanca · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** moreno2024 (variante), calatayud2017 (variante), gottschall2018 (variante), openstax_11_4 (anatomia)
- **Nombre anterior:** Plancha con flexión
- **Observaciones:** De plancha en antebrazos a plancha en manos y vuelta, alternando el brazo que empieza. Suma antirrotación en cada cambio de apoyo. No se leyó un estudio de esta versión.

#### `abs_03` · Crunch

- **En pantalla:** Abdominales · Recto abdominal · secundario "Core"
- **Principales:** Recto abdominal
- **Secundarios:** Oblicuos
- **Estabilizadores:** Transverso del abdomen
- **Patrón anatómico:** Core flexión (flexión tronco) · **patrón del motor:** `core_flexion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida ninguna · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Crunch · **alternativa actual:** Bicycle Crunch
- **Alternativas por id:** `abi_03` Reverse Crunch (mismo equipo, misma estabilidad) · `abs_05` One arm toe touch (mismo equipo, misma estabilidad) · `abs_04` Bicycle Crunch (mismo equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → palanca · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** robinson2005 (directa), escamilla2006a (directa), ace_zonas_abs (directa), openstax_11_4 (anatomia)
- **Observaciones:** "Core" es una categoría, no un músculo.

#### `abs_04` · Bicycle Crunch

- **En pantalla:** Abdominales · Oblicuos · secundario "Recto abdominal"
- **Principales:** Recto abdominal, Oblicuos
- **Secundarios:** Psoas ilíaco (flexores de cadera)
- **Estabilizadores:** Transverso del abdomen
- **Patrón anatómico:** Core rotación (flexión tronco, rotación tronco, flexión cadera) · **patrón del motor:** `core_flexion`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Alternado · tendido supino
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Crunch · **alternativa actual:** Bicycle lento
- **Alternativas por id:** `abs_05` One arm toe touch (mismo equipo, misma estabilidad) · `obl_01` Giros rusos (mismo equipo, exige más estabilidad) · `abs_03` Crunch (mismo equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → palanca · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** ace_abs2001 (directa), crommert2021 (variante), openstax_11_4 (anatomia)
- **Observaciones:** Combina flexión y rotación: el patrón actual solo refleja la flexión. La única fuente directa es un extracto de ACE.

#### `abs_05` · One arm toe touch

- **En pantalla:** Abdominales · Oblicuos · secundario "Recto abdominal"
- **Principales:** Recto abdominal, Oblicuos
- **Secundarios:** —
- **Estabilizadores:** Transverso del abdomen
- **Patrón anatómico:** Core flexión (flexión tronco, rotación tronco) · **patrón del motor:** `core_flexion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Alternado · tendido supino
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Crunch · **alternativa actual:** Tijeras (frontal o cruzada)
- **Alternativas por id:** `abs_04` Bicycle Crunch (mismo equipo, misma estabilidad) · `abs_03` Crunch (mismo equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** crommert2021 (variante), robinson2005 (variante), openstax_11_4 (anatomia)
- **Observaciones:** Acostada boca arriba, una mano al pie contrario: flexión con rotación. Se infiere del curl-up con giro.

#### `abi_01` · Mountain Climber

- **En pantalla:** Abdominales · Core / Flexores · secundario "Cardio"
- **Principales:** Recto abdominal, Oblicuos
- **Secundarios:** Psoas ilíaco (flexores de cadera), Cuádriceps
- **Estabilizadores:** Serrato anterior, Deltoides anterior, Tríceps, Glúteo mayor, Transverso del abdomen
- **Patrón anatómico:** Core antiextensión (antiextensión tronco, flexión cadera) · **patrón del motor:** `core_antiextension`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Alternado · plancha
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Plancha dinámica · **alternativa actual:** Mountain Climber lento
- **Alternativas por id:** `abs_02` Plancha arriba-abajo (mismo equipo, exige más estabilidad) · `cor_01` La Plancha (mismo equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** ace_mountain (directa), moreno2024 (variante), openstax_11_4 (anatomia), openstax_11_6 (anatomia)
- **Observaciones:** Sin un estudio de EMG leído de este ejercicio. "Cardio" no es un músculo.

#### `abi_02` · Elevación de piernas colgado

- **En pantalla:** Abdominales · Recto abdominal inf. · secundario "Flexores"
- **Principales:** Recto abdominal, Psoas ilíaco (flexores de cadera)
- **Secundarios:** Oblicuos, Cuádriceps
- **Estabilizadores:** Dorsal ancho, Flexores del antebrazo (agarre), Transverso del abdomen
- **Patrón anatómico:** Core flexión (flexión cadera, flexión tronco) · **patrón del motor:** `core_flexion`
- **Tipo:** Fuerza · multiarticular · nivel B · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / media / media
- **Columna (con evidencia):** carga externa baja · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Bilateral · colgado
- **Equipo:** Barra de dominadas (catálogo: "Barra dominadas")
- **Familia:** Elevación piernas · **alternativa actual:** Reverse Crunch
- **Alternativas por id:** `abi_03` Reverse Crunch (sin equipo, exige menos estabilidad) · `abi_04` Tijeras (frontal o cruzada) (sin equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → palanca → tempo · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** mcgill2015 (directa), escamilla2006b (variante), juan2024 (variante), openstax_11_4 (anatomia), openstax_11_6 (anatomia)
- **Observaciones:** Cerca de 3000 N de compresión lumbar medida con piernas estiradas: no tiene ninguna marca de espalda.

#### `abi_03` · Reverse Crunch

- **En pantalla:** Abdominales · Recto abdominal inf. · secundario "Core"
- **Principales:** Recto abdominal
- **Secundarios:** Oblicuos, Psoas ilíaco (flexores de cadera)
- **Estabilizadores:** Transverso del abdomen
- **Patrón anatómico:** Core flexión (flexión tronco, flexión cadera) · **patrón del motor:** `core_flexion`
- **Tipo:** Fuerza · monoarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / baja / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Crunch · **alternativa actual:** Elevación de piernas colgado
- **Alternativas por id:** `abs_03` Crunch (mismo equipo, misma estabilidad) · `abi_02` Elevación de piernas colgado (otro equipo, exige más estabilidad) · `abi_04` Tijeras (frontal o cruzada) (mismo equipo, exige más estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → palanca · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** escamilla2006b (variante), ace_reverse (directa), openstax_11_4 (anatomia)
- **Observaciones:** El estudio leído es de la versión inclinada a 30°.

#### `abi_04` · Tijeras (frontal o cruzada)

- **En pantalla:** Abdominales · Recto abdominal inf. · secundario "Flexores"
- **Principales:** Psoas ilíaco (flexores de cadera), Recto abdominal
- **Secundarios:** Cuádriceps, Oblicuos
- **Estabilizadores:** Aductores, Transverso del abdomen
- **Patrón anatómico:** Core flexión (flexión cadera, antiextensión tronco, abducción cadera, aducción cadera) · **patrón del motor:** `core_flexion`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Alternado · tendido supino
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Elevación piernas · **alternativa actual:** Scissors lento
- **Alternativas por id:** `abi_03` Reverse Crunch (mismo equipo, exige menos estabilidad) · `abi_02` Elevación de piernas colgado (otro equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → palanca → tempo · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** juan2024 (variante), kim2016 (variante), openstax_11_4 (anatomia), openstax_11_6 (anatomia)
- **Nombre anterior:** Scissors Abs
- **Ejecución variable:** tijera frontal o tijera cruzada
- **Observaciones:** El abdomen sobre todo sostiene la pelvis mientras la cadera se mueve. La apertura y el cierre (aductores) son solo de la versión cruzada. Siempre boca arriba: lo que varía es el recorrido.

#### `obl_01` · Giros rusos

- **En pantalla:** Abdominales · Oblicuos · secundario "Recto abdominal"
- **Principales:** Oblicuos
- **Secundarios:** Recto abdominal, Psoas ilíaco (flexores de cadera)
- **Estabilizadores:** Erectores espinales, Transverso del abdomen
- **Patrón anatómico:** Core rotación (rotación tronco) · **patrón del motor:** `core_rotacion`
- **Tipo:** Fuerza · multiarticular · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa baja · demanda lumbar sostenida media · estabilización del tronco alta
- **Lado y apoyo:** Alternado · sentado sin apoyo
- **Equipo:** Sin equipo **o** Mancuernas **o** Disco **o** Kettlebell (catálogo: "Sin equipamiento/Pesa")
- **Familia:** Rotación tronco · **alternativa actual:** Giros sin peso
- **Alternativas por id:** `abs_04` Bicycle Crunch (mismo equipo, exige menos estabilidad) · `abs_05` One arm toe touch (mismo equipo, exige menos estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → palanca · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** ace_russian (variante), crommert2021 (variante), openstax_11_4 (anatomia)
- **Observaciones:** No hay un estudio de EMG leído del giro ruso. La demanda lumbar es inferencia.

#### `obl_02` · Rolling Plank

- **En pantalla:** Abdominales · Oblicuos / Core · secundario "Core"
- **Principales:** Oblicuos
- **Secundarios:** Recto abdominal, Cuadrado lumbar
- **Estabilizadores:** Glúteo medio, Serrato anterior, Transverso del abdomen, Deltoides medio
- **Patrón anatómico:** Core estabilización lateral (antiinclinación lateral tronco, antirrotación tronco, antiextensión tronco) · **patrón del motor:** `core_rotacion`
- **Tipo:** Fuerza · estabilización · nivel C · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Alternado · plancha lateral
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Plancha lateral · **alternativa actual:** Plancha lateral estática
- **Alternativas por id:** `obl_03` Plancha lateral (mismo equipo, exige menos estabilidad) · `abs_02` Plancha arriba-abajo (mismo equipo, misma estabilidad) · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna (otro equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → palanca · **carga:** peso corporal
- **Confianza:** medio · **fuentes:** ekstrom2007 (variante), escamilla2016 (variante), moreno2024 (variante), openstax_11_4 (anatomia)
- **Observaciones:** De plancha frontal a lateral, hacia los dos lados: es estabilización, no rotación activa. Suma antiextensión en el tramo de frente. No se leyó un estudio de esta versión.

#### `obl_03` · Plancha lateral

- **En pantalla:** Abdominales · Oblicuos · secundario "Core"
- **Principales:** Oblicuos, Cuadrado lumbar
- **Secundarios:** Glúteo medio
- **Estabilizadores:** Erectores espinales, Transverso del abdomen, Serrato anterior, Deltoides medio, Recto abdominal
- **Patrón anatómico:** Core estabilización lateral (antiinclinación lateral tronco) · **patrón del motor:** `core_rotacion`
- **Tipo:** Fuerza · estabilización · nivel C · se mide en segundos
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (con evidencia):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Unilateral · plancha lateral
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Plancha lateral · **alternativa actual:** Plancha lateral rodilla
- **Alternativas por id:** `obl_02` Rolling Plank (mismo equipo, exige más estabilidad) · `cor_06` Paseo de maleta (otro equipo, exige más estabilidad) · `cor_02` Press Pallof (otro equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → palanca → inestabilidad · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** ekstrom2007 (directa), lee2021 (directa), calatayud2017 (directa), escamilla2016 (directa), openstax_11_4 (anatomia)
- **Observaciones:** Se hace por lado y el catálogo la marca bilateral. El patrón actual es "rotación" y es estabilización lateral. El cuadrado lumbar es inferencia anatómica.

### Core & Estabilidad

#### `obl_04` · Dead Bug

- **En pantalla:** Core & Estabilidad · Core profundo · secundario "Core"
- **Principales:** Recto abdominal, Transverso del abdomen, Oblicuos
- **Secundarios:** Psoas ilíaco (flexores de cadera)
- **Estabilizadores:** —
- **Patrón anatómico:** Core antiextensión (antiextensión tronco, flexión cadera) · **patrón del motor:** `core_antiextension`
- **Tipo:** Fuerza · estabilización · nivel D · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Alternado · tendido supino
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Estabilidad suelo · **alternativa actual:** Dead Bug simplificado
- **Alternativas por id:** `cor_04` Hollow Body Hold (mismo equipo, misma estabilidad) · `cor_01` La Plancha (mismo equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → palanca · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** jeon2026 (directa), juan2024 (variante), openstax_11_4 (anatomia)

#### `cor_01` · La Plancha

- **En pantalla:** Core & Estabilidad · Core profundo · secundario "Glúteos"
- **Principales:** Recto abdominal, Oblicuos
- **Secundarios:** Transverso del abdomen
- **Estabilizadores:** Serrato anterior, Glúteo mayor, Cuádriceps, Erectores espinales
- **Patrón anatómico:** Core antiextensión (antiextensión tronco) · **patrón del motor:** `core_antiextension`
- **Tipo:** Fuerza · estabilización · nivel D · se mide en segundos
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Bilateral · plancha
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Plancha frontal · **alternativa actual:** Plancha en rodillas
- **Alternativas por id:** `cor_04` Hollow Body Hold (mismo equipo, misma estabilidad) · `abs_02` Plancha arriba-abajo (mismo equipo, exige más estabilidad) · `obl_04` Dead Bug (mismo equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** tiempo → palanca → inestabilidad · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** moreno2024 (directa), ekstrom2007 (directa), calatayud2017 (directa), openstax_11_4 (anatomia)
- **Observaciones:** El glúteo estabiliza; no es un secundario respaldado.

#### `cor_02` · Press Pallof

- **En pantalla:** Core & Estabilidad · Core anti-rotación · secundario "Oblicuos"
- **Principales:** Oblicuos
- **Secundarios:** Transverso del abdomen, Recto abdominal
- **Estabilizadores:** Glúteo mayor, Erectores espinales, Deltoides anterior
- **Patrón anatómico:** Core antirrotación (antirrotación tronco) · **patrón del motor:** `core_rotacion`
- **Tipo:** Fuerza · estabilización · nivel D · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Unilateral · de pie
- **Equipo:** Banda **o** Polea (catálogo: "Banda/Polea")
- **Familia:** Antirrotación · **alternativa actual:** Plancha lateral
- **Alternativas por id:** `obl_03` Plancha lateral (sin equipo, misma estabilidad) · `plancha-arrastre-mancuerna` Plancha con Arrastre de Mancuerna (otro equipo, exige más estabilidad) · `obl_02` Rolling Plank (sin equipo, exige más estabilidad)
- **Región:** core · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → carga → tempo · **carga:** banda
- **Confianza:** medio · **fuentes:** juanrecio2025 (directa), nsca_pallof (directa), openstax_11_4 (anatomia)
- **Observaciones:** Se hace por lado. La fuente directa mide control postural, no activación: los músculos son inferencia. Es antirrotación, no rotación.

#### `cor_03` · Bird Dog

- **En pantalla:** Core & Estabilidad · Core profundo · secundario "Lumbar"
- **Principales:** Multífidos, Erectores espinales, Glúteo mayor
- **Secundarios:** Oblicuos, Transverso del abdomen
- **Estabilizadores:** Serrato anterior, Deltoides anterior, Recto abdominal
- **Patrón anatómico:** Core antirrotación (antirrotación tronco, extensión cadera, extensión tronco) · **patrón del motor:** `core_antiextension`
- **Tipo:** Fuerza · estabilización · nivel D · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Alternado · cuadrupedia
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Estabilidad suelo · **alternativa actual:** Bird Dog simplificado
- **Alternativas por id:** ninguna coherente en el catálogo
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → tempo → palanca · **carga:** peso corporal
- **Confianza:** alto · **fuentes:** ekstrom2007 (directa), masaki2015 (directa), jeon2026 (directa), ace_birddog (directa), openstax_11_3 (anatomia)
- **Observaciones:** Trabaja sobre todo extensores y glúteo; "antiextensión" lo describe mal.

#### `cor_04` · Hollow Body Hold

- **En pantalla:** Core & Estabilidad · Core profundo · secundario "Recto abdominal"
- **Principales:** Recto abdominal
- **Secundarios:** Oblicuos, Transverso del abdomen, Psoas ilíaco (flexores de cadera)
- **Estabilizadores:** Cuádriceps
- **Patrón anatómico:** Core antiextensión (antiextensión tronco) · **patrón del motor:** `core_antiextension`
- **Tipo:** Fuerza · estabilización · nivel D · se mide en segundos
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Bilateral · tendido supino
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Estabilidad suelo · **alternativa actual:** La Plancha
- **Alternativas por id:** `obl_04` Dead Bug (mismo equipo, misma estabilidad) · `cor_01` La Plancha (mismo equipo, misma estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** tiempo → palanca · **carga:** peso corporal
- **Confianza:** heuristica · **fuentes:** jeon2026 (variante), juan2024 (variante), openstax_11_4 (anatomia)
- **Observaciones:** No se encontró ningún estudio del hollow hold. Aceptado como heurística: se infiere del dead bug, de la elevación de piernas y de la anatomía.

#### `plancha-arrastre-mancuerna` · Plancha con Arrastre de Mancuerna

- **En pantalla:** Core & Estabilidad · Core profundo · secundario "Oblicuos"
- **Principales:** Oblicuos, Recto abdominal
- **Secundarios:** Transverso del abdomen, Dorsal ancho
- **Estabilizadores:** Serrato anterior, Glúteo mayor, Deltoides anterior, Tríceps, Manguito rotador
- **Patrón anatómico:** Core antirrotación (antirrotación tronco, antiextensión tronco) · **patrón del motor:** `core_rotacion`
- **Tipo:** Fuerza · estabilización · nivel D · se mide en reps
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Alternado · plancha
- **Equipo:** Mancuernas (catálogo: "Mancuerna")
- **Familia:** Plancha dinámica · **alternativa actual:** La Plancha
- **Alternativas por id:** `abs_02` Plancha arriba-abajo (sin equipo, misma estabilidad) · `cor_02` Press Pallof (otro equipo, exige menos estabilidad) · `cor_01` La Plancha (sin equipo, exige menos estabilidad)
- **Región:** core · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → carga → palanca · **carga:** mancuerna
- **Confianza:** medio · **fuentes:** ace_renegade (variante), moreno2024 (variante), openstax_11_4 (anatomia)
- **Observaciones:** Es antirrotación, no rotación. El remo en plancha es parecido, pero no igual.

#### `cor_05` · Paseo del granjero

- **En pantalla:** Core & Estabilidad · Core global · secundario "Agarre / Trapecio"
- **Principales:** Flexores del antebrazo (agarre), Trapecio superior
- **Secundarios:** Oblicuos, Erectores espinales, Multífidos, Recto abdominal
- **Estabilizadores:** Glúteo medio, Cuadrado lumbar, Cuádriceps, Gastrocnemio, Transverso del abdomen
- **Patrón anatómico:** Carga transportada (antiinclinación lateral tronco, antirrotación tronco) · **patrón del motor:** `carga`
- **Tipo:** Fuerza · estabilización · nivel D · se mide en segundos
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** baja / media / alta
- **Columna (con evidencia):** carga externa alta · demanda lumbar sostenida media · estabilización del tronco alta
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Mancuernas **o** Kettlebell (catálogo: "Mancuernas / Kettlebell")
- **Familia:** Carga transportada · **alternativa actual:** La Plancha
- **Alternativas por id:** ninguna coherente en el catálogo
- **Región:** cuerpo completo · **se cuenta por lado:** no
- **Progresión (heurística):** tiempo → carga · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** ellestad2024 (directa), mcgill2009 (directa), mcgill2013 (variante), ace_farmer (directa), openstax_11_4 (anatomia)
- **Observaciones:** Agarre y trapecio como principales son inferencia de la tarea; los estudios miden el tronco.

#### `cor_06` · Paseo de maleta

- **En pantalla:** Core & Estabilidad · Core lateral · secundario "Oblicuos / Cuadrado lumbar"
- **Principales:** Oblicuos, Cuadrado lumbar
- **Secundarios:** Erectores espinales, Multífidos, Flexores del antebrazo (agarre), Trapecio superior
- **Estabilizadores:** Glúteo medio, Recto abdominal, Transverso del abdomen
- **Patrón anatómico:** Carga transportada (antiinclinación lateral tronco) · **patrón del motor:** `carga`
- **Tipo:** Fuerza · estabilización · nivel D · se mide en segundos · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / alta / media
- **Columna (con evidencia):** carga externa alta · demanda lumbar sostenida media · estabilización del tronco alta
- **Lado y apoyo:** Unilateral · de pie
- **Equipo:** Mancuernas **o** Kettlebell (catálogo: "Mancuerna / Kettlebell")
- **Familia:** Carga transportada · **alternativa actual:** Plancha lateral
- **Alternativas por id:** `obl_03` Plancha lateral (sin equipo, exige menos estabilidad) · `cor_02` Press Pallof (otro equipo, exige menos estabilidad)
- **Región:** core · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → carga · **carga:** mancuerna
- **Confianza:** alto · **fuentes:** ellestad2024 (directa), mcgill2009 (directa), mcgill2013 (directa), nsca_carry (directa), ace_suitcase (directa), openstax_11_4 (anatomia)
- **Observaciones:** Cargar una sola mano comprime más la columna que repartir la carga; no tiene ninguna marca de espalda.

### Pliometría

#### `pli_01` · Pogos (saltos de tobillo)

- **En pantalla:** Gemelos · Tobillo / Gemelos · secundario "Tobillo"
- **Principales:** Gastrocnemio, Sóleo
- **Secundarios:** Cuádriceps
- **Estabilizadores:** Tibial anterior, Peroneos
- **Patrón anatómico:** Salto reactivo (flexión plantar) · **patrón del motor:** `salto`
- **Tipo:** Pliometría · multiarticular · nivel B · se mide en segundos · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco baja
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Salto tobillo · **alternativa actual:** Skipping
- **Alternativas por id:** `pli_07` Skipping (mismo equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** tiempo → altura → unilateral · **carga:** sin carga
- **Confianza:** medio · **fuentes:** haug2026 (variante), ebben2008 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Rigidez de tobillo con poco aporte de rodilla: se infiere del salto repetido.

#### `pli_02` · Saltos en sentadilla

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteos"
- **Principales:** Cuádriceps, Glúteo mayor
- **Secundarios:** Gastrocnemio, Sóleo
- **Estabilizadores:** Isquiosurales, Erectores espinales, Tibial anterior
- **Patrón anatómico:** Salto vertical (extensión cadera, extensión rodilla, flexión plantar) · **patrón del motor:** `salto`
- **Tipo:** Pliometría · multiarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Salto bilateral · **alternativa actual:** Saltos al cajón
- **Alternativas por id:** `pli_03` Saltos al cajón (otro equipo, misma estabilidad) · `pli_05` Zancadas con salto (mismo equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → altura · **carga:** sin carga
- **Confianza:** alto · **fuentes:** ebben2008 (directa), mackala2013 (directa), openstax_11_6 (anatomia)
- **Observaciones:** El estudio de EMG usó una carga cercana al 30 % del máximo; el catálogo lo plantea sin peso.

#### `pli_03` · Saltos al cajón

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteos"
- **Principales:** Cuádriceps, Glúteo mayor
- **Secundarios:** Gastrocnemio, Sóleo
- **Estabilizadores:** Isquiosurales, Erectores espinales, Tibial anterior
- **Patrón anatómico:** Salto vertical (extensión cadera, extensión rodilla, flexión plantar) · **patrón del motor:** `salto`
- **Tipo:** Pliometría · multiarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Bilateral · de pie
- **Equipo:** Cajón, step o escalón (catálogo: "Cajón")
- **Familia:** Salto bilateral · **alternativa actual:** Saltos en sentadilla
- **Alternativas por id:** `pli_02` Saltos en sentadilla (sin equipo, misma estabilidad) · `pli_05` Zancadas con salto (sin equipo, exige más estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → altura · **carga:** sin carga
- **Confianza:** medio · **fuentes:** ebben2008 (directa), ace_boxjump (directa), openstax_11_6 (anatomia)

#### `pli_04` · Skater (salto lateral a una pierna)

- **En pantalla:** Glúteos · Glúteo medio · secundario "Abductores"
- **Principales:** Glúteo mayor, Glúteo medio
- **Secundarios:** Cuádriceps, Aductores
- **Estabilizadores:** Gastrocnemio, Isquiosurales, Peroneos, Oblicuos
- **Patrón anatómico:** Salto lateral (abducción cadera, extensión cadera, extensión rodilla) · **patrón del motor:** `salto`
- **Tipo:** Pliometría · multiarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / alta / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Alternado · de pie unilateral
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Salto unilateral · **alternativa actual:** Bounds (zancadas saltadas largas)
- **Alternativas por id:** `pli_06` Bounds (zancadas saltadas largas) (mismo equipo, misma estabilidad) · `pli_05` Zancadas con salto (mismo equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** struminger2013 (variante), distefano2009 (variante), nsca_plio (variante), openstax_11_6 (anatomia)
- **Observaciones:** Se infiere de otros saltos a una pierna; no hay un estudio leído del skater.

#### `pli_05` · Zancadas con salto

- **En pantalla:** Cuádriceps · Cuádriceps · secundario "Glúteos"
- **Principales:** Cuádriceps, Glúteo mayor
- **Secundarios:** Isquiosurales, Gastrocnemio, Sóleo
- **Estabilizadores:** Glúteo medio, Aductores, Erectores espinales
- **Patrón anatómico:** Salto vertical (extensión cadera, extensión rodilla, flexión plantar) · **patrón del motor:** `salto`
- **Tipo:** Pliometría · multiarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / alta / media
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Alternado · de pie unilateral
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Salto unilateral · **alternativa actual:** Saltos en sentadilla
- **Alternativas por id:** `pli_02` Saltos en sentadilla (mismo equipo, exige menos estabilidad) · `pli_03` Saltos al cajón (otro equipo, exige menos estabilidad)
- **Región:** inferior · **se cuenta por lado:** sí
- **Progresión (heurística):** repeticiones → altura · **carga:** sin carga
- **Confianza:** medio · **fuentes:** bezerra2021 (variante), ebben2008 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Se infiere de la estocada y de otros saltos.

#### `pli_06` · Bounds (zancadas saltadas largas)

- **En pantalla:** Glúteos · Glúteo mayor · secundario "Isquios"
- **Principales:** Glúteo mayor, Isquiosurales
- **Secundarios:** Cuádriceps, Gastrocnemio, Sóleo
- **Estabilizadores:** Glúteo medio, Psoas ilíaco (flexores de cadera), Erectores espinales
- **Patrón anatómico:** Salto horizontal (extensión cadera, extensión rodilla, flexión plantar) · **patrón del motor:** `salto`
- **Tipo:** Pliometría · multiarticular · nivel B · se mide en reps · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** alta / alta / alta
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco alta
- **Lado y apoyo:** Alternado · de pie unilateral
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Salto unilateral · **alternativa actual:** Skater (salto lateral a una pierna)
- **Alternativas por id:** `pli_04` Skater (salto lateral a una pierna) (mismo equipo, misma estabilidad) · `pli_05` Zancadas con salto (mismo equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** repeticiones → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** struminger2013 (variante), schache2014 (variante), nsca_plio (directa), openstax_11_6 (anatomia)
- **Observaciones:** Se infiere de la carrera rápida y de saltos a una pierna. El catálogo lo marca bilateral y alterna piernas.

#### `pli_07` · Skipping

- **En pantalla:** Gemelos · Tobillo / Gemelos · secundario "Flexores de cadera"
- **Principales:** Gastrocnemio, Sóleo
- **Secundarios:** Psoas ilíaco (flexores de cadera), Cuádriceps
- **Estabilizadores:** Glúteo medio, Tibial anterior, Glúteo mayor
- **Patrón anatómico:** Salto reactivo (flexión plantar, flexión cadera) · **patrón del motor:** `salto`
- **Tipo:** Pliometría · multiarticular · nivel B · se mide en segundos · corredores
- **Dificultad técnica / estabilidad / exigencia potencial (heurística):** media / media / baja
- **Columna (heurística):** carga externa ninguna · demanda lumbar sostenida baja · estabilización del tronco media
- **Lado y apoyo:** Alternado · de pie unilateral
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Salto tobillo · **alternativa actual:** Pogos (saltos de tobillo)
- **Alternativas por id:** `pli_01` Pogos (saltos de tobillo) (mismo equipo, misma estabilidad)
- **Región:** inferior · **se cuenta por lado:** no
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** schache2014 (variante), haug2026 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Sin un estudio leído del skipping; se infiere de la carrera y de los saltos repetidos.

### Movilidad

#### `mov_01` · 90/90 de cadera (por lado)

- **En pantalla:** Movilidad · Cadera
- **Estira o moviliza:** Rotadores externos de cadera, Glúteo mayor (Cadera)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Movilidad cadera · **alternativa actual:** Paloma (por lado)
- **Alternativas por id:** `mov_06` Paloma (por lado) (mismo equipo)
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** heuristica · **fuentes:** itsuda2024 (variante), cotteret2025 (variante), openstax_11_6 (anatomia)
- **Observaciones:** No se encontró un estudio de la posición 90/90. Aceptado como heurística: se infiere del estiramiento de rotadores y glúteos.

#### `mov_02` · Estiramiento de flexor de cadera en rodilla (por lado)

- **En pantalla:** Movilidad · Flexores de cadera
- **Estira o moviliza:** Psoas ilíaco (flexores de cadera), Cuádriceps (Cadera)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Movilidad cadera · **alternativa actual:** Estiramiento de cuádriceps de pie (por lado)
- **Alternativas por id:** `mov_08` Estiramiento de cuádriceps de pie (por lado) (mismo equipo)
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** alto · **fuentes:** gonzalez2024 (directa), konrad2021 (variante), ace_biblioteca (directa), openstax_11_6 (anatomia)
- **Observaciones:** La retroversión de la pelvis mejora el estímulo sobre los flexores.

#### `mov_03` · Movilidad de tobillo en pared (por lado)

- **En pantalla:** Movilidad · Tobillo
- **Estira o moviliza:** Sóleo, Gastrocnemio (Tobillo)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Pared (catálogo: "Sin equipamiento")
- **Familia:** Movilidad tobillo · **alternativa actual:** Estiramiento de gemelo y sóleo en pared (por lado)
- **Alternativas por id:** `mov_09` Estiramiento de gemelo y sóleo en pared (por lado) (mismo equipo)
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** yacks2025 (variante), radford2006 (variante), openstax_11_6 (anatomia)
- **Observaciones:** Usa la pared y el catálogo dice "Sin equipamiento".

#### `mov_04` · Rotación torácica en cuadrupedia (por lado)

- **En pantalla:** Movilidad · Columna torácica
- **Estira o moviliza:** Oblicuos, Erectores espinales (Columna torácica)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Movilidad columna torácica · **alternativa actual:** Gato-vaca
- **Alternativas por id:** `mov_05` Gato-vaca (mismo equipo)
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** alto · **fuentes:** murofushi2024 (directa), openstax_11_3 (anatomia)
- **Observaciones:** La fuente mide rango de movimiento, no qué músculo se estira.

#### `mov_05` · Gato-vaca

- **En pantalla:** Movilidad · Columna
- **Estira o moviliza:** Erectores espinales, Recto abdominal (Columna)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Movilidad columna · **alternativa actual:** Rotación torácica en cuadrupedia (por lado)
- **Alternativas por id:** `mov_04` Rotación torácica en cuadrupedia (por lado) (mismo equipo)
- **Región:** movilidad · **se cuenta por lado:** no
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** dewan2023 (directa), ace_biblioteca (directa), openstax_11_3 (anatomia)
- **Observaciones:** Activación muscular baja: es movilidad, no trabajo de core.

#### `mov_06` · Paloma (por lado)

- **En pantalla:** Movilidad · Cadera
- **Estira o moviliza:** Rotadores externos de cadera, Glúteo mayor (Cadera)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Movilidad cadera · **alternativa actual:** 90/90 de cadera (por lado)
- **Alternativas por id:** `mov_01` 90/90 de cadera (por lado) (mismo equipo)
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** itsuda2024 (variante), ace_pigeon (directa), openstax_11_6 (anatomia)
- **Observaciones:** La fuente del piriforme midió posiciones pasivas, no la postura de yoga.

#### `mov_07` · Estiramiento de isquios (por lado)

- **En pantalla:** Movilidad · Isquios
- **Estira o moviliza:** Isquiosurales (Cadera)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Movilidad cadera · **alternativa actual:** Paloma (por lado)
- **Alternativas por id:** ninguna coherente en el catálogo
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** alto · **fuentes:** satkun2020 (directa), ingram2025 (variante), openstax_11_6 (anatomia)

#### `mov_08` · Estiramiento de cuádriceps de pie (por lado)

- **En pantalla:** Movilidad · Cuádriceps
- **Estira o moviliza:** Cuádriceps (Cadera, Rodilla)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Movilidad cadera · **alternativa actual:** Estiramiento de flexor de cadera en rodilla (por lado)
- **Alternativas por id:** `mov_02` Estiramiento de flexor de cadera en rodilla (por lado) (mismo equipo)
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** ingram2025 (variante), openstax_11_6 (anatomia)
- **Observaciones:** No se leyó un estudio de esta posición; la acción es clara por anatomía.

#### `mov_09` · Estiramiento de gemelo y sóleo en pared (por lado)

- **En pantalla:** Movilidad · Gemelos / Sóleo
- **Estira o moviliza:** Gastrocnemio, Sóleo (Tobillo)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Pared (catálogo: "Sin equipamiento")
- **Familia:** Movilidad tobillo · **alternativa actual:** Movilidad de tobillo en pared (por lado)
- **Alternativas por id:** `mov_03` Movilidad de tobillo en pared (por lado) (mismo equipo)
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** alto · **fuentes:** radford2006 (directa), medeiros2018 (directa), openstax_11_6 (anatomia)
- **Observaciones:** Rodilla estirada orienta al gastrocnemio y flexionada al sóleo. Usa la pared.

#### `mov_10` · Apertura de pecho en pared (por lado)

- **En pantalla:** Movilidad · Pecho / Hombro
- **Estira o moviliza:** Pectoral mayor, Deltoides anterior (Hombro)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Pared (catálogo: "Sin equipamiento")
- **Familia:** Movilidad hombro · **alternativa actual:** Estiramiento de hombro cruzado (por lado)
- **Alternativas por id:** ninguna coherente en el catálogo
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** umehara2021 (variante), openstax_11_5 (anatomia)
- **Observaciones:** La región del pectoral que se estira depende de la altura del brazo. Usa la pared.

#### `mov_11` · Estiramiento de hombro cruzado (por lado)

- **En pantalla:** Movilidad · Hombro posterior
- **Estira o moviliza:** Deltoides posterior, Manguito rotador (Hombro)
- **Músculos principales, secundarios y estabilizadores:** no corresponde; no cuenta como estímulo de fuerza
- **Patrón anatómico:** Movilidad · **patrón del motor:** `movilidad`
- **Tipo:** Movilidad · nivel C · se mide en segundos
- **Equipo:** Sin equipo (catálogo: "Sin equipamiento")
- **Familia:** Movilidad hombro · **alternativa actual:** Apertura de pecho en pared (por lado)
- **Alternativas por id:** ninguna coherente en el catálogo
- **Región:** movilidad · **se cuenta por lado:** sí
- **Progresión (heurística):** tiempo → rango · **carga:** sin carga
- **Confianza:** medio · **fuentes:** yagi2025 (directa), openstax_11_5 (anatomia)
- **Observaciones:** La fuente mide la cápsula posterior, no el músculo.
