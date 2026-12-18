# Referencias de la biblioteca de ejercicios

> Archivo generado con `node scripts/generar-biblioteca.mjs`. Inventario: [INVENTARIO.md](INVENTARIO.md).

## Cómo leerlas

- **150 fuentes**, consultadas el 18/12/2026: 123 estudios o revisiones de PubMed, 5 secciones de OpenStax y 22 materiales de ACE y NSCA.
- **Qué se leyó:** `texto` (6) es la página; `resumen` (123) es el resumen de PubMed, no el artículo completo; `extracto` (21) es lo que mostró un buscador, sin abrir el documento.
- **Límites de acceso:** NSCA rechazó la lectura automática y ACE puso un control contra bots después de las primeras páginas. No se esquivó ninguno de los dos.
- **Relación con el ejercicio:** `directa`, `variante` (un ejercicio cercano: el resultado no se traslada en magnitud) o `anatomia` (la acción del músculo).
- **Confianza `heuristica`:** no se encontró una fuente directa y la clasificación se aceptó como inferencia.
- **Sin fuente propia:** la región sale de los músculos principales; las vías de progresión y las alternativas son criterio del motor (heurística).
- **Electromiografía:** compara actividad eléctrica. No dice cuánto se fatiga, cuánta fuerza hace ni cuánto crece un músculo (vigotsky2017). Por eso no hay porcentajes de participación.
- **Tres tipos de afirmación:** la acción de un músculo es un hecho anatómico; asignarlo a un ejercicio sin medición es una inferencia biomecánica; técnica, estabilidad, exigencia y niveles de columna sin evidencia son decisiones del motor.
- **Muestras:** muchas son chicas, de gente joven y entrenada, y a menudo solo de hombres.

## Por ejercicio

| ID | Ejercicio | Confianza | Fuentes | Variantes y limitaciones |
|---|---|---|---|---|
| `glut_01` | Hip Thrust | alto | [neto2020](#neto2020) (directa), [mccurdy2021](#mccurdy2021) (directa), [delgado2019](#delgado2019) (directa), [nsca_gluteos](#nsca_gluteos) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | El equipo del catálogo no nombra el banco donde se apoya la espalda. |
| `glut_02` | Hip Thrust a una pierna | medio | [neto2020](#neto2020) (variante), [lehecka2017](#lehecka2017) (variante), [mccurdy2021](#mccurdy2021) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | La evidencia leída es de hip thrust bilateral y de puente a una pierna en el piso, no de esta variante exacta. Falta el banco en el equipo. |
| `glut_03` | Kettlebell swing | alto | [mcgill2012](#mcgill2012) (directa), [zebis2013](#zebis2013) (directa), [delmonte2020](#delmonte2020) (directa), [ace_hamstrings](#ace_hamstrings) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Es balístico: su exigencia no se compara serie a serie con un ejercicio lento. El catálogo lo muestra en Glúteos con grupo "Isquios"; la evidencia respalda a los dos. Compresión lumbar medida alta, sin cargaLumbar. |
| `glut_04` | Sentadillas búlgaras | alto | [mccurdy2021](#mccurdy2021) (directa), [aygun2025](#aygun2025) (directa), [neto2020](#neto2020) (variante), [nsca_gluteos](#nsca_gluteos) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Inclinar el tronco orienta más a glúteo; vertical, más a cuádriceps. El equipo no nombra el banco del pie de atrás. |
| `glut_05` | Step-ups al cajón alto | alto | [neto2020](#neto2020) (directa), [simenz2012](#simenz2012) (directa), [ekstrom2007](#ekstrom2007) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | La altura del cajón cambia el reparto entre glúteo y cuádriceps. |
| `glut_06` | Zancadas atrás | medio | [bezerra2021](#bezerra2021) (variante), [muyor2020](#muyor2020) (variante), [neto2020](#neto2020) (variante), [nsca_gluteos](#nsca_gluteos) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Los estudios leídos son de estocada estática, adelante o caminando; no hay uno de la zancada atrás. |
| `glut_07` | Puente de Glúteo | alto | [colonna2025](#colonna2025) (directa), [ho2020](#ho2020) (directa), [selkowitz2013](#selkowitz2013) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Con la rodilla más flexionada baja el trabajo de isquiosurales. |
| `glut_10` | Patada de glúteo | medio | [selkowitz2013](#selkowitz2013) (variante), [kwon2013](#kwon2013) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Se hace por lado, pero el catálogo la marca bilateral. Demanda lumbar: la de la versión de pie en polea, que sostiene el tronco inclinado; en cuadrupedia es menor. Ejecución variable: cuadrupedia con tobilleras o de pie en polea. |
| `glut_reverse_frog` | Reverse frog en banco | medio | [shin2025](#shin2025) (variante), [kwon2013](#kwon2013) (variante), [nsca_gluteos](#nsca_gluteos) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Boca abajo sobre un banco, rodillas flexionadas y abiertas, se elevan los muslos. Con la rodilla flexionada los isquiosurales participan poco: pasan a estabilizadores, aunque el catálogo los muestra como secundario. El catálogo dice "Sin equipamiento" y necesita un banco. |
| `isq_03` | Sentadilla con puntas sobre disco | medio | [clark2012](#clark2012) (variante), [paoli2009](#paoli2009) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Puntas de los pies sobre un disco. La evidencia no respalda al glúteo por encima del cuádriceps: el catálogo la muestra en Glúteos. El catálogo dice "Sin equipamiento" y necesita un disco. |
| `isq_01` | Peso muerto convencional | alto | [martin2020pm](#martin2020pm) (directa), [cholewicki1991](#cholewicki1991) (directa), [openstax_11_6](#openstax_11_6) (anatomia), [openstax_11_3](#openstax_11_3) (anatomia) | Convencional, desde el piso. La revisión encuentra más activación de erectores y cuádriceps que de glúteo e isquiosurales: el cuádriceps falta en el secundario del catálogo. |
| `isq_02` | Peso muerto B-stance | medio | [mo2023](#mo2023) (variante), [zebis2013](#zebis2013) (variante), [andersen2021](#andersen2021) (variante), [ace_rdl](#ace_rdl) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Apoyo asimétrico: no es una pierna pura. La evidencia es del RDL a dos y a una pierna; no hay estudio del B-stance. |
| `isq_04` | Curl femoral fitball | alto | [monajati2017](#monajati2017) (directa), [hirose2018](#hirose2018) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | La cadera se sostiene extendida: es curl y puente a la vez. |
| `isq_05` | Puente pies elevados | medio | [colonna2025](#colonna2025) (directa), [ho2020](#ho2020) (variante), [hirose2018](#hirose2018) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | El reparto entre isquiosurales y glúteo depende de la flexión de rodilla. |
| `isq_06` | Curl femoral acostado | alto | [cadeo2023](#cadeo2023) (directa), [marchetti2021](#marchetti2021) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | El gastrocnemio también cruza la rodilla: el secundario actual está respaldado. |
| `isq_08` | Nordic Curl | alto | [bourne2017](#bourne2017) (directa), [monajati2017](#monajati2017) (directa), [llurda2021](#llurda2021) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Necesita fijar los tobillos (compañero, anclaje o máquina): "Sin equipamiento" es incompleto. |
| `hiperextensiones` | Hiperextensiones | alto | [andersen2021](#andersen2021) (directa), [dasilva2009](#dasilva2009) (directa), [steele2015](#steele2015) (variante), [openstax_11_3](#openstax_11_3) (anatomia), [openstax_11_6](#openstax_11_6) (anatomia) | Si se flexiona la columna, los erectores pasan a ser motores; con columna neutra, sostienen. |
| `landmine-rdl` | Landmine RDL | medio | [andersen2021](#andersen2021) (variante), [coratella2022](#coratella2022) (variante), [ace_rdl](#ace_rdl) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | No hay un estudio del RDL con landmine; se extrapola la bisagra, no la magnitud. |
| `cua_01` | Sentadilla Libre | alto | [clark2012](#clark2012) (directa), [delgado2019](#delgado2019) (directa), [coratella2021](#coratella2021) (directa), [ace_backsquat](#ace_backsquat) (directa), [collings2026](#collings2026) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Tiene cargaLumbar pero no cargaEspaldaBaja: los dos campos miden cosas distintas. |
| `cua_02` | Prensa | alto | [martin2020lp](#martin2020lp) (directa), [escamilla2001](#escamilla2001) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | La posición de los pies y la inclinación de la máquina cambian el reparto. |
| `cua_03` | Sentadilla goblet | alto | [collins2021](#collins2021) (directa), [clark2012](#clark2012) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | La carga adelante exige sostener el tronco y los brazos. |
| `cua_04` | Estocada en el lugar | alto | [stastny2015](#stastny2015) (directa), [bezerra2021](#bezerra2021) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | La versión estática activa menos el glúteo mayor que la caminada. |
| `cua_05` | Estocadas caminando | alto | [stastny2015](#stastny2015) (directa), [bezerra2021](#bezerra2021) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | El glúteo mayor está bien respaldado como principal junto con el cuádriceps. |
| `cua_06` | Sentadilla con talones sobre disco | medio | [cai2026](#cai2026) (variante), [clark2012](#clark2012) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | El disco va bajo los talones: es la cuña, no la carga. La fuente más cercana midió sentadillas con carga en hombres con poca movilidad de tobillo. El secundario "Core" es un estabilizador; falta el glúteo. |
| `cua_07` | Sentadilla isométrica | medio | [escamilla2001](#escamilla2001) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | No se encontró un estudio de EMG de la sentadilla contra la pared; es inferencia anatómica. Nada respalda "Abductores" como secundario. |
| `cua_08` | Extensión Cuádriceps | alto | [larsen2025](#larsen2025) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Sin secundarios relevantes: el "—" es correcto. |
| `cua_09` | Hack Squat | medio | [clark2019](#clark2019) (variante), [coratella2021](#coratella2021) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | El estudio leído midió solo el tronco, y el resumen no aclara si era hack con barra o en máquina. |
| `abd_01` | Caminata lateral con banda | alto | [berry2015](#berry2015) (directa), [selkowitz2013](#selkowitz2013) (directa), [distefano2009](#distefano2009) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Semiflexionado trabaja más el glúteo y menos el tensor. |
| `abd_02` | Apertura y cierre de piernas con tobilleras | medio | [brandt2013](#brandt2013) (variante), [serner2014](#serner2014) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Boca arriba con las piernas elevadas: los aductores controlan la apertura y cierran. Las fuentes son de aducción con banda y en máquina. Por esta ejecución no es un ejercicio de abductores: desde la Fase 3 el catálogo lo muestra en Aductores. |
| `abd_03` | Abducción en cuadrupedia | medio | [ebert2017](#ebert2017) (variante), [macadam2015](#macadam2015) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Se hace por lado. En la revisión leída, los ejercicios en cuadrupedia suelen cargar poco o moderado el glúteo medio. |
| `abd_04` | Hip Abduction de pie con banda | alto | [sinsurin2015](#sinsurin2015) (directa), [brandt2013](#brandt2013) (directa), [moore2020](#moore2020) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Se hace por lado; también trabaja el glúteo medio de la pierna de apoyo. |
| `glut_08` | Abducción con banda | medio | [macadam2015](#macadam2015) (variante), [almeida2022](#almeida2022) (variante), [sinsurin2015](#sinsurin2015) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Sin posición fija. Sentada o acostada trabajan las dos piernas a la vez; de pie, una. Estabilidad y columna: las de la versión de pie, la más exigente. Ejecución variable: sentada o acostada o de pie. |
| `glut_09` | Clamshell | alto | [selkowitz2013](#selkowitz2013) (directa), [mcbeth2012](#mcbeth2012) (directa), [distefano2009](#distefano2009) (directa), [almeida2022](#almeida2022) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Fuentes en desacuerdo: unas destacan su relación glúteo-tensor; otra encuentra más trabajo de los flexores de cadera que del glúteo medio. |
| `glut_patada_lateral` | Patada lateral con tobillera (de pie o de costado) | alto | [mcbeth2012](#mcbeth2012) (directa), [distefano2009](#distefano2009) (directa), [sinsurin2015](#sinsurin2015) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Se hace por lado y el catálogo la marca bilateral. Estabilidad y tronco: los de la versión de pie, la más exigente. "Glúteo menor" como grupo no tiene respaldo por encima del glúteo medio. Ejecución variable: de pie o acostada de costado. |
| `glut_abd_pausa` | Plancha lateral en banco con abducción | medio | [macadam2015](#macadam2015) (variante), [ekstrom2007](#ekstrom2007) (variante), [escamilla2016](#escamilla2016) (variante), [distefano2009](#distefano2009) (variante), [openstax_11_6](#openstax_11_6) (anatomia), [openstax_11_4](#openstax_11_4) (anatomia) | Antebrazo en el banco y cadera en el aire; se eleva la pierna de arriba con pausa. Trabaja el glúteo medio de las dos piernas: la de arriba se mueve y la de abajo sostiene. La revisión leída ubica el puente lateral con abducción entre los de mayor actividad del glúteo medio, pero en el piso. Se hace por lado y el catálogo la marca bilateral y sin banco. |
| `adu_01` | Plancha Copenhague | alto | [serner2014](#serner2014) (directa), [collings2026](#collings2026) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Necesita un banco o un compañero que sostenga la pierna. El glúteo medio y el cuadrado lumbar son inferencia. |
| `adu_02` | Aducción en máquina | alto | [brandt2013](#brandt2013) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Grácil y pectíneo son aductores: el secundario actual repite al principal. |
| `adu_03` | Aducción de pie con banda o polea | alto | [serner2014](#serner2014) (directa), [brandt2013](#brandt2013) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | La versión en polea se infiere de la de banda. |
| `adu_04` | Sentadilla sumo con mancuerna | medio | [coratella2021](#coratella2021) (variante), [paoli2009](#paoli2009) (variante), [delmore2014](#delmore2014) (variante), [collings2026](#collings2026) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | La postura sumo suma trabajo de aductores, pero quedó última para el aductor largo entre seis ejercicios. Los principales son cuádriceps y glúteo. |
| `gem_01` | Salto a la soga | medio | [kaewja2025](#kaewja2025) (directa), [haug2026](#haug2026) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Es un ejercicio reactivo, pero el catálogo lo cuenta como fuerza y en reps. "Cardio" no es un músculo. |
| `gem_02` | Elevación de talones de pie | alto | [kinoshita2023](#kinoshita2023) (directa), [hebert2012](#hebert2012) (directa), [ace_calf](#ace_calf) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | — |
| `gem_03` | Elevación de talones sentada | alto | [kinoshita2023](#kinoshita2023) (directa), [hebert2012](#hebert2012) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Con la rodilla flexionada el gastrocnemio aporta menos. Falta el asiento en el equipo. |
| `gem_04` | Prensa en punta de pies | medio | [kinoshita2023](#kinoshita2023) (variante), [hebert2012](#hebert2012) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Rodilla extendida, como de pie; no hay estudio leído en prensa. |
| `gem_05` | Elevación de talones a una pierna | alto | [hebert2012](#hebert2012) (directa), [kinoshita2023](#kinoshita2023) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | "Tobillo" es una articulación, no un músculo secundario. |
| `gem_06` | Elevación de tibial anterior | medio | [ace_calf](#ace_calf) (variante), [baldim2024](#baldim2024) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | El tibial anterior es antagonista de los gemelos. Se muestra en Gemelos porque la app no tiene un grupo para él, pero con pattern dorsiflexion no cuenta como gemelos ni se elige para cubrirlos. |
| `esp_01` | Dominadas | alto | [youdas2010](#youdas2010) (directa), [rabello2024](#rabello2024) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | El agarre supino suma bíceps y pectoral; el prono, trapecio inferior. |
| `esp_02` | Remo con barra | alto | [fenwick2009](#fenwick2009) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | El tronco inclinado sin apoyo es lo que agrega la demanda lumbar. |
| `esp_03` | Jalón al pecho | alto | [andersen2014](#andersen2014) (directa), [lusk2010](#lusk2010) (directa), [difonza2026](#difonza2026) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | — |
| `esp_04` | Remo polea baja | alto | [padovan2025](#padovan2025) (directa), [difonza2026](#difonza2026) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | Con agarre angosto y codo bajo se orienta más al dorsal. |
| `esp_05` | Remo con Mancuerna | medio | [fenwick2009](#fenwick2009) (variante), [zhu2025](#zhu2025) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | El apoyo de la mano es una condición de la ejecución; sin apoyo habría que tratarlo como remo inclinado. |
| `esp_06` | Remo en prono | medio | [ekstrom2003](#ekstrom2003) (variante), [fenwick2009](#fenwick2009) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | Con el pecho apoyado baja mucho la exigencia de sostener el tronco. |
| `esp_07` | Face Pull | medio | [zhu2025](#zhu2025) (directa), [fukunaga2022](#fukunaga2022) (variante), [rabello2024](#rabello2024) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | La fuente directa es un modelo muscular con 10 hombres, no EMG. El deltoides posterior es co-principal; hoy figura como secundario. |
| `pec_01` | Press de Banca | alto | [stastny2017](#stastny2017) (directa), [ridao2020](#ridao2020) (directa), [solstad2020](#solstad2020) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | — |
| `cruces-polea` | Cruces en Polea | medio | [schutz2022](#schutz2022) (directa), [welsch2005](#welsch2005) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | La fuente directa mide movimiento y carga articular, no activación. |
| `pec_02` | Press inclinado mancuernas | medio | [ridao2020](#ridao2020) (variante), [welsch2005](#welsch2005) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | El efecto de la inclinación está respaldado con barra; pasados los 45° predomina el deltoides anterior. |
| `pec_03` | Flexiones de brazos | alto | [gottschall2018](#gottschall2018) (directa), [kowalski2022](#kowalski2022) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | — |
| `pec_04` | Aperturas mancuernas | alto | [solstad2020](#solstad2020) (directa), [welsch2005](#welsch2005) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | — |
| `hom_01` | Press hombros | alto | [saeter2013](#saeter2013) (directa), [saeter2012](#saeter2012) (directa), [rabello2024](#rabello2024) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | Estabilidad y columna: las de la versión de pie, la más exigente. Sentada baja la exigencia de tronco. Ejecución variable: de pie o sentada. |
| `hom_02` | Elevaciones laterales | alto | [coratella2020](#coratella2020) (directa), [rabello2024](#rabello2024) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | — |
| `hom_03` | Vuelo posterior | alto | [zhu2025](#zhu2025) (directa), [schoenfeld2013](#schoenfeld2013) (variante), [franke2015](#franke2015) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | Estabilidad y columna: las de la versión de pie inclinada, que sostiene la zona lumbar; no tiene cargaEspaldaBaja. La fuente directa es un modelo muscular, no EMG. Ejecución variable: de pie inclinada o sentada. |
| `hom_05` | Arnold Press | medio | [saeter2013](#saeter2013) (variante), [rabello2024](#rabello2024) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | Estabilidad y columna: las de la versión de pie, la más exigente. "Deltoides completo" no está respaldado: en los empujes el posterior participa poco. No se leyó un estudio del Arnold. Ejecución variable: de pie o sentada. |
| `hom_06` | Press de hombros unilateral | alto | [saeter2012](#saeter2012) (directa), [saeter2013](#saeter2013) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | El secundario "Core" es estabilizador; el tríceps falta. Nivel C, aunque es compuesto. |
| `tri_01` | Fondos de banco | alto | [mckenzie2022](#mckenzie2022) (directa), [ace_triceps](#ace_triceps) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | Pide mucha extensión de hombro; las dos fuentes lo señalan. |
| `tri_02` | Copa tríceps | alto | [maeo2023](#maeo2023) (variante), [alves2018](#alves2018) (directa), [ace_triceps](#ace_triceps) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | Brazo por encima de la cabeza: cabeza larga estirada. Estabilidad y columna: las de la versión de pie. El secundario "Tríceps" repite al principal. Ejecución variable: de pie o sentada. |
| `tri_03` | Kick-back tríceps | medio | [ace_triceps](#ace_triceps) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | El secundario es una porción del mismo músculo. La única fuente directa es un extracto de ACE. |
| `tri_04` | Extensión de tríceps con banda hacia abajo | medio | [hussain2020](#hussain2020) (variante), [ace_triceps](#ace_triceps) (variante), [maeo2023](#maeo2023) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | Codo hacia abajo con el brazo al costado, como en polea (tri_06). Las fuentes son de la versión en polea. La banda se fija arriba. |
| `tri_05` | Press Francés | alto | [alves2018](#alves2018) (directa), [ace_triceps](#ace_triceps) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | Falta el banco en el equipo. |
| `tri_06` | Extensión en Polea | alto | [hussain2020](#hussain2020) (directa), [ace_triceps](#ace_triceps) (directa), [maeo2023](#maeo2023) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | — |
| `bic_01` | Curl en barra Z | alto | [marcolin2018](#marcolin2018) (directa), [ace_biceps](#ace_biceps) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | — |
| `bic_02` | Curl mancuernas | alto | [marcolin2018](#marcolin2018) (directa), [croskery2026](#croskery2026) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | — |
| `bic_03` | Curl martillo | medio | [croskery2026](#croskery2026) (directa), [coratella2023](#coratella2023) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | El bíceps mostró la menor amplitud entre cuatro curls. Las fuentes no coinciden sobre el braquiorradial, y ninguna midió el braquial. |
| `bic_04` | Curl concentrado | alto | [ace_biceps](#ace_biceps) (directa), [croskery2026](#croskery2026) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | El secundario "Bíceps" repite al principal. Falta el asiento. |
| `abs_01` | Rueda abdominal | alto | [escamilla2006a](#escamilla2006a) (variante), [escamilla2006b](#escamilla2006b) (directa), [cugliari2017](#cugliari2017) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | El dorsal está mejor respaldado como secundario que el serrato. |
| `abs_02` | Plancha arriba-abajo | medio | [moreno2024](#moreno2024) (variante), [calatayud2017](#calatayud2017) (variante), [gottschall2018](#gottschall2018) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | De plancha en antebrazos a plancha en manos y vuelta, alternando el brazo que empieza. Suma antirrotación en cada cambio de apoyo. No se leyó un estudio de esta versión. |
| `abs_03` | Crunch | alto | [robinson2005](#robinson2005) (directa), [escamilla2006a](#escamilla2006a) (directa), [ace_zonas_abs](#ace_zonas_abs) (directa), [openstax_11_4](#openstax_11_4) (anatomia) | "Core" es una categoría, no un músculo. |
| `abs_04` | Bicycle Crunch | medio | [ace_abs2001](#ace_abs2001) (directa), [crommert2021](#crommert2021) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | Combina flexión y rotación: el patrón actual solo refleja la flexión. La única fuente directa es un extracto de ACE. |
| `abs_05` | One arm toe touch | medio | [crommert2021](#crommert2021) (variante), [robinson2005](#robinson2005) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | Acostada boca arriba, una mano al pie contrario: flexión con rotación. Se infiere del curl-up con giro. |
| `abi_01` | Mountain Climber | medio | [ace_mountain](#ace_mountain) (directa), [moreno2024](#moreno2024) (variante), [openstax_11_4](#openstax_11_4) (anatomia), [openstax_11_6](#openstax_11_6) (anatomia) | Sin un estudio de EMG leído de este ejercicio. "Cardio" no es un músculo. |
| `abi_02` | Elevación de piernas colgado | alto | [mcgill2015](#mcgill2015) (directa), [escamilla2006b](#escamilla2006b) (variante), [juan2024](#juan2024) (variante), [openstax_11_4](#openstax_11_4) (anatomia), [openstax_11_6](#openstax_11_6) (anatomia) | Cerca de 3000 N de compresión lumbar medida con piernas estiradas: no tiene ninguna marca de espalda. |
| `abi_03` | Reverse Crunch | medio | [escamilla2006b](#escamilla2006b) (variante), [ace_reverse](#ace_reverse) (directa), [openstax_11_4](#openstax_11_4) (anatomia) | El estudio leído es de la versión inclinada a 30°. |
| `abi_04` | Tijeras (frontal o cruzada) | medio | [juan2024](#juan2024) (variante), [kim2016](#kim2016) (variante), [openstax_11_4](#openstax_11_4) (anatomia), [openstax_11_6](#openstax_11_6) (anatomia) | El abdomen sobre todo sostiene la pelvis mientras la cadera se mueve. La apertura y el cierre (aductores) son solo de la versión cruzada. Siempre boca arriba: lo que varía es el recorrido. Ejecución variable: tijera frontal o tijera cruzada. |
| `obl_01` | Giros rusos | medio | [ace_russian](#ace_russian) (variante), [crommert2021](#crommert2021) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | No hay un estudio de EMG leído del giro ruso. La demanda lumbar es inferencia. |
| `obl_02` | Rolling Plank | medio | [ekstrom2007](#ekstrom2007) (variante), [escamilla2016](#escamilla2016) (variante), [moreno2024](#moreno2024) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | De plancha frontal a lateral, hacia los dos lados: es estabilización, no rotación activa. Suma antiextensión en el tramo de frente. No se leyó un estudio de esta versión. |
| `obl_03` | Plancha lateral | alto | [ekstrom2007](#ekstrom2007) (directa), [lee2021](#lee2021) (directa), [calatayud2017](#calatayud2017) (directa), [escamilla2016](#escamilla2016) (directa), [openstax_11_4](#openstax_11_4) (anatomia) | Se hace por lado y el catálogo la marca bilateral. El patrón actual es "rotación" y es estabilización lateral. El cuadrado lumbar es inferencia anatómica. |
| `obl_04` | Dead Bug | alto | [jeon2026](#jeon2026) (directa), [juan2024](#juan2024) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | — |
| `cor_01` | La Plancha | alto | [moreno2024](#moreno2024) (directa), [ekstrom2007](#ekstrom2007) (directa), [calatayud2017](#calatayud2017) (directa), [openstax_11_4](#openstax_11_4) (anatomia) | El glúteo estabiliza; no es un secundario respaldado. |
| `cor_02` | Press Pallof | medio | [juanrecio2025](#juanrecio2025) (directa), [nsca_pallof](#nsca_pallof) (directa), [openstax_11_4](#openstax_11_4) (anatomia) | Se hace por lado. La fuente directa mide control postural, no activación: los músculos son inferencia. Es antirrotación, no rotación. |
| `cor_03` | Bird Dog | alto | [ekstrom2007](#ekstrom2007) (directa), [masaki2015](#masaki2015) (directa), [jeon2026](#jeon2026) (directa), [ace_birddog](#ace_birddog) (directa), [openstax_11_3](#openstax_11_3) (anatomia) | Trabaja sobre todo extensores y glúteo; "antiextensión" lo describe mal. |
| `cor_04` | Hollow Body Hold | heuristica | [jeon2026](#jeon2026) (variante), [juan2024](#juan2024) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | No se encontró ningún estudio del hollow hold. Aceptado como heurística: se infiere del dead bug, de la elevación de piernas y de la anatomía. |
| `plancha-arrastre-mancuerna` | Plancha con Arrastre de Mancuerna | medio | [ace_renegade](#ace_renegade) (variante), [moreno2024](#moreno2024) (variante), [openstax_11_4](#openstax_11_4) (anatomia) | Es antirrotación, no rotación. El remo en plancha es parecido, pero no igual. |
| `cor_05` | Paseo del granjero | alto | [ellestad2024](#ellestad2024) (directa), [mcgill2009](#mcgill2009) (directa), [mcgill2013](#mcgill2013) (variante), [ace_farmer](#ace_farmer) (directa), [openstax_11_4](#openstax_11_4) (anatomia) | Agarre y trapecio como principales son inferencia de la tarea; los estudios miden el tronco. |
| `cor_06` | Paseo de maleta | alto | [ellestad2024](#ellestad2024) (directa), [mcgill2009](#mcgill2009) (directa), [mcgill2013](#mcgill2013) (directa), [nsca_carry](#nsca_carry) (directa), [ace_suitcase](#ace_suitcase) (directa), [openstax_11_4](#openstax_11_4) (anatomia) | Cargar una sola mano comprime más la columna que repartir la carga; no tiene ninguna marca de espalda. |
| `pli_01` | Pogos (saltos de tobillo) | medio | [haug2026](#haug2026) (variante), [ebben2008](#ebben2008) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Rigidez de tobillo con poco aporte de rodilla: se infiere del salto repetido. |
| `pli_02` | Saltos en sentadilla | alto | [ebben2008](#ebben2008) (directa), [mackala2013](#mackala2013) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | El estudio de EMG usó una carga cercana al 30 % del máximo; el catálogo lo plantea sin peso. |
| `pli_03` | Saltos al cajón | medio | [ebben2008](#ebben2008) (directa), [ace_boxjump](#ace_boxjump) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | — |
| `pli_04` | Skater (salto lateral a una pierna) | medio | [struminger2013](#struminger2013) (variante), [distefano2009](#distefano2009) (variante), [nsca_plio](#nsca_plio) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Se infiere de otros saltos a una pierna; no hay un estudio leído del skater. |
| `pli_05` | Zancadas con salto | medio | [bezerra2021](#bezerra2021) (variante), [ebben2008](#ebben2008) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Se infiere de la estocada y de otros saltos. |
| `pli_06` | Bounds (zancadas saltadas largas) | medio | [struminger2013](#struminger2013) (variante), [schache2014](#schache2014) (variante), [nsca_plio](#nsca_plio) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Se infiere de la carrera rápida y de saltos a una pierna. El catálogo lo marca bilateral y alterna piernas. |
| `pli_07` | Skipping | medio | [schache2014](#schache2014) (variante), [haug2026](#haug2026) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Sin un estudio leído del skipping; se infiere de la carrera y de los saltos repetidos. |
| `mov_01` | 90/90 de cadera (por lado) | heuristica | [itsuda2024](#itsuda2024) (variante), [cotteret2025](#cotteret2025) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | No se encontró un estudio de la posición 90/90. Aceptado como heurística: se infiere del estiramiento de rotadores y glúteos. |
| `mov_02` | Estiramiento de flexor de cadera en rodilla (por lado) | alto | [gonzalez2024](#gonzalez2024) (directa), [konrad2021](#konrad2021) (variante), [ace_biblioteca](#ace_biblioteca) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | La retroversión de la pelvis mejora el estímulo sobre los flexores. |
| `mov_03` | Movilidad de tobillo en pared (por lado) | medio | [yacks2025](#yacks2025) (variante), [radford2006](#radford2006) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | Usa la pared y el catálogo dice "Sin equipamiento". |
| `mov_04` | Rotación torácica en cuadrupedia (por lado) | alto | [murofushi2024](#murofushi2024) (directa), [openstax_11_3](#openstax_11_3) (anatomia) | La fuente mide rango de movimiento, no qué músculo se estira. |
| `mov_05` | Gato-vaca | medio | [dewan2023](#dewan2023) (directa), [ace_biblioteca](#ace_biblioteca) (directa), [openstax_11_3](#openstax_11_3) (anatomia) | Activación muscular baja: es movilidad, no trabajo de core. |
| `mov_06` | Paloma (por lado) | medio | [itsuda2024](#itsuda2024) (variante), [ace_pigeon](#ace_pigeon) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | La fuente del piriforme midió posiciones pasivas, no la postura de yoga. |
| `mov_07` | Estiramiento de isquios (por lado) | alto | [satkun2020](#satkun2020) (directa), [ingram2025](#ingram2025) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | — |
| `mov_08` | Estiramiento de cuádriceps de pie (por lado) | medio | [ingram2025](#ingram2025) (variante), [openstax_11_6](#openstax_11_6) (anatomia) | No se leyó un estudio de esta posición; la acción es clara por anatomía. |
| `mov_09` | Estiramiento de gemelo y sóleo en pared (por lado) | alto | [radford2006](#radford2006) (directa), [medeiros2018](#medeiros2018) (directa), [openstax_11_6](#openstax_11_6) (anatomia) | Rodilla estirada orienta al gastrocnemio y flexionada al sóleo. Usa la pared. |
| `mov_10` | Apertura de pecho en pared (por lado) | medio | [umehara2021](#umehara2021) (variante), [openstax_11_5](#openstax_11_5) (anatomia) | La región del pectoral que se estira depende de la altura del brazo. Usa la pared. |
| `mov_11` | Estiramiento de hombro cruzado (por lado) | medio | [yagi2025](#yagi2025) (directa), [openstax_11_5](#openstax_11_5) (anatomia) | La fuente mide la cápsula posterior, no el músculo. |

## Alias

El historial con un id viejo usa la clasificación del actual: `glut_11` → `glut_02`, `glut_12` → `glut_05`, `hom_07` → `hom_03`, `bic_05` → `bic_02`, `isq_07` → `isq_06`, `hom_04` → `esp_07`.

## Estudios y revisiones

#### vigotsky2017

Vigotsky AD et al. (2017). Interpreting Signal Amplitudes in Surface Electromyography Studies in Sport and Rehabilitation Sciences. Front Physiol. PMID 29354060. DOI [10.3389/fphys.2017.00985](https://doi.org/10.3389/fphys.2017.00985). [Enlace](https://pubmed.ncbi.nlm.nih.gov/29354060/)

- **Se leyó:** resumen
- **Respalda:** Revisión metodológica: comparar amplitudes de EMG entre ejercicios no alcanza para concluir fuerza, fatiga o hipertrofia.
- **Ejercicios:** ninguno en particular; criterio general

#### neto2020

Neto WK et al. (2020). Gluteus Maximus Activation during Common Strength and Hypertrophy Exercises: A Systematic Review. J Sports Sci Med. PMID 32132843. [Enlace](https://pubmed.ncbi.nlm.nih.gov/32132843/)

- **Se leyó:** resumen
- **Respalda:** Revisión sistemática: activación alta del glúteo mayor en step-up, peso muerto, hip thrust, estocadas y sentadillas.
- **Ejercicios:** `glut_01`, `glut_02` (variante), `glut_04` (variante), `glut_05`, `glut_06` (variante)

#### colonna2025

Colonna S et al. (2025). Supine Bridge Exercise: A Narrative Review of the Literature (Part I). Cureus. PMID 40206899. DOI [10.7759/cureus.80349](https://doi.org/10.7759/cureus.80349). [Enlace](https://pubmed.ncbi.nlm.nih.gov/40206899/)

- **Se leyó:** resumen
- **Respalda:** Revisión narrativa del puente supino (también con pies elevados): participan glúteo mayor y medio, isquiosurales, erectores, multífidos, transverso y oblicuo externo.
- **Ejercicios:** `glut_07`, `isq_05`

#### mccurdy2021

McCurdy K et al. (2021). Hip and Knee Extensor Activation During the Hip Thrust and Rear-Foot-Elevated Split Squat in Trained Females. J Strength Cond Res. PMID 33900255. DOI [10.1519/JSC.0000000000004035](https://doi.org/10.1519/JSC.0000000000004035). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33900255/)

- **Se leyó:** resumen
- **Respalda:** Hip thrust y búlgara en mujeres entrenadas: los dos activan glúteo mayor e isquiosurales; el vasto lateral trabaja más en la búlgara.
- **Ejercicios:** `glut_01`, `glut_02` (variante), `glut_04`

#### lehecka2017

Lehecka BJ et al. (2017). BUILDING A BETTER GLUTEAL BRIDGE: ELECTROMYOGRAPHIC ANALYSIS OF HIP MUSCLE ACTIVITY DURING MODIFIED SINGLE-LEG BRIDGES. Int J Sports Phys Ther. PMID 28900560. [Enlace](https://pubmed.ncbi.nlm.nih.gov/28900560/)

- **Se leyó:** resumen
- **Respalda:** Puente a una pierna: actividad alta de glúteo mayor y medio; flexionar más la rodilla baja la de los isquiosurales.
- **Ejercicios:** `glut_02` (variante)

#### ho2020

Ho IMK et al. (2020). Effects of knee flexion angles in supine bridge exercise on trunk and pelvic muscle activity. Res Sports Med. PMID 32567954. DOI [10.1080/15438627.2020.1777552](https://doi.org/10.1080/15438627.2020.1777552). [Enlace](https://pubmed.ncbi.nlm.nih.gov/32567954/)

- **Se leyó:** resumen
- **Respalda:** Puente supino: con la rodilla más extendida sube el bíceps femoral y los erectores; con más flexión se favorece el glúteo mayor.
- **Ejercicios:** `glut_07`, `isq_05` (variante)

#### selkowitz2013

Selkowitz DM et al. (2013). Which exercises target the gluteal muscles while minimizing activation of the tensor fascia lata? Electromyographic assessment using fine-wire electrodes. J Orthop Sports Phys Ther. PMID 23160432. DOI [10.2519/jospt.2013.4116](https://doi.org/10.2519/jospt.2013.4116). [Enlace](https://pubmed.ncbi.nlm.nih.gov/23160432/)

- **Se leyó:** resumen
- **Respalda:** EMG de aguja fina: clamshell, paso lateral, puente a una pierna y extensión de cadera en cuadrupedia activan los glúteos más que el tensor de la fascia lata.
- **Ejercicios:** `glut_07`, `glut_10` (variante), `abd_01`, `glut_09`

#### andersen2021

Andersen V et al. (2021). Comparison of Muscle Activity in Three Single-Joint, Hip Extension Exercises in Resistance-Trained Women. J Sports Sci Med. PMID 33948095. DOI [10.52082/jssm.2021.181](https://doi.org/10.52082/jssm.2021.181). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33948095/)

- **Se leyó:** resumen
- **Respalda:** RDL, silla romana a 45° y máquina de extensión: los erectores trabajan parecido en los tres; la silla romana activa más el bíceps femoral.
- **Ejercicios:** `isq_02` (variante), `hiperextensiones`, `landmine-rdl` (variante)

#### hirose2018

Hirose N et al. (2018). Differences in the Electromyographic Activity of the Hamstring, Gluteus Maximus, and Erector Spinae Muscles in a Variety of Kinetic Changes. J Strength Cond Res. PMID 30102684. DOI [10.1519/JSC.0000000000002747](https://doi.org/10.1519/JSC.0000000000002747). [Enlace](https://pubmed.ncbi.nlm.nih.gov/30102684/)

- **Se leyó:** resumen
- **Respalda:** Puentes y curl femoral: el reparto entre isquiosurales cambia con el ángulo de rodilla y la carga.
- **Ejercicios:** `isq_04` (variante), `isq_05` (variante)

#### simenz2012

Simenz CJ et al. (2012). Electromyographical analysis of lower extremity muscle activation during variations of the loaded step-up exercise. J Strength Cond Res. PMID 22237139. DOI [10.1519/JSC.0b013e3182472fad](https://doi.org/10.1519/JSC.0b013e3182472fad). [Enlace](https://pubmed.ncbi.nlm.nih.gov/22237139/)

- **Se leyó:** resumen
- **Respalda:** Variantes de step-up con carga: el step-up clásico activó más glúteo mayor, bíceps femoral y semitendinoso; también glúteo medio.
- **Ejercicios:** `glut_05`

#### muyor2020

Muyor JM et al. (2020). Electromyographic activity in the gluteus medius, gluteus maximus, biceps femoris, vastus lateralis, vastus medialis and rectus femoris during the Monopodal Squat, Forward Lunge and Lateral Step-Up exercises. PLoS One. PMID 32236133. DOI [10.1371/journal.pone.0230841](https://doi.org/10.1371/journal.pone.0230841). [Enlace](https://pubmed.ncbi.nlm.nih.gov/32236133/)

- **Se leyó:** resumen
- **Respalda:** Sentadilla a una pierna, estocada adelante y step-up lateral: vastos primero; después glúteo medio y glúteo mayor.
- **Ejercicios:** `glut_06` (variante)

#### mcgill2012

McGill SM et al. (2012). Kettlebell swing, snatch, and bottoms-up carry: back and hip muscle activation, motion, and low back loads. J Strength Cond Res. PMID 21997449. DOI [10.1519/JSC.0b013e31823a4063](https://doi.org/10.1519/JSC.0b013e31823a4063). [Enlace](https://pubmed.ncbi.nlm.nih.gov/21997449/)

- **Se leyó:** resumen
- **Respalda:** Kettlebell swing: glúteos muy activos, unos 3200 N de compresión lumbar con 16 kg y cizalla posterior L4-L5 particular.
- **Ejercicios:** `glut_03`

#### zebis2013

Zebis MK et al. (2013). Kettlebell swing targets semitendinosus and supine leg curl targets biceps femoris: an EMG study with rehabilitation implications. Br J Sports Med. PMID 22736206. DOI [10.1136/bjsports-2011-090281](https://doi.org/10.1136/bjsports-2011-090281). [Enlace](https://pubmed.ncbi.nlm.nih.gov/22736206/)

- **Se leyó:** resumen
- **Respalda:** Swing y RDL: actividad alta de isquiosurales con predominio del semitendinoso; curl supino y extensión de cadera, del bíceps femoral.
- **Ejercicios:** `glut_03`, `isq_02` (variante)

#### delmonte2020

Del Monte MJ et al. (2020). Hamstring Myoelectrical Activity During Three Different Kettlebell Swing Exercises. J Strength Cond Res. PMID 28930870. DOI [10.1519/JSC.0000000000002254](https://doi.org/10.1519/JSC.0000000000002254). [Enlace](https://pubmed.ncbi.nlm.nih.gov/28930870/)

- **Se leyó:** resumen
- **Respalda:** Swing: el estilo con bisagra de cadera es el que más activa los isquiosurales.
- **Ejercicios:** `glut_03`

#### stastny2015

Stastny P et al. (2015). Does the Dumbbell-Carrying Position Change the Muscle Activity in Split Squats and Walking Lunges? J Strength Cond Res. PMID 25968228. DOI [10.1519/JSC.0000000000000976](https://doi.org/10.1519/JSC.0000000000000976). [Enlace](https://pubmed.ncbi.nlm.nih.gov/25968228/)

- **Se leyó:** resumen
- **Respalda:** Split squat y estocada caminando con mancuernas: activan glúteo medio y vastos; la posición de la carga cambia el glúteo medio.
- **Ejercicios:** `cua_04`, `cua_05`

#### bezerra2021

Bezerra ES et al. (2021). Influence of Trunk Position during Three Lunge Exercises on Muscular Activation in Trained Women. Int J Exerc Sci. PMID 34055138. DOI [10.70252/IGJM9937](https://doi.org/10.70252/IGJM9937). [Enlace](https://pubmed.ncbi.nlm.nih.gov/34055138/)

- **Se leyó:** resumen
- **Respalda:** Estocada estática, adelante y caminando: las dinámicas activan más el glúteo mayor que la estática; inclinar el tronco sube los erectores lumbares.
- **Ejercicios:** `glut_06` (variante), `cua_04`, `cua_05`, `pli_05` (variante)

#### aygun2025

Aygun-Polat E et al. (2025). Targeted muscle activation in Bulgarian split squat variations: effects of trunk position and suspension-based execution. BMC Sports Sci Med Rehabil. PMID 40867012. DOI [10.1186/s13102-025-01306-z](https://doi.org/10.1186/s13102-025-01306-z). [Enlace](https://pubmed.ncbi.nlm.nih.gov/40867012/)

- **Se leyó:** resumen
- **Respalda:** Búlgara: inclinar el tronco aumenta glúteo mayor, bíceps femoral y recto femoral; la versión en suspensión, los erectores.
- **Ejercicios:** `glut_04`

#### martin2020pm

Martín-Fuentes I et al. (2020). Electromyographic activity in deadlift exercise and its variants. A systematic review. PLoS One. PMID 32107499. DOI [10.1371/journal.pone.0229507](https://doi.org/10.1371/journal.pone.0229507). [Enlace](https://pubmed.ncbi.nlm.nih.gov/32107499/)

- **Se leyó:** resumen
- **Respalda:** Revisión sistemática del peso muerto y variantes: erectores y cuádriceps se activan más que glúteo mayor y bíceps femoral en el convencional.
- **Ejercicios:** `isq_01`

#### coratella2022

Coratella G et al. (2022). An Electromyographic Analysis of Romanian, Step-Romanian, and Stiff-Leg Deadlift: Implication for Resistance Training. Int J Environ Res Public Health. PMID 35162922. DOI [10.3390/ijerph19031903](https://doi.org/10.3390/ijerph19031903). [Enlace](https://pubmed.ncbi.nlm.nih.gov/35162922/)

- **Se leyó:** resumen
- **Respalda:** RDL, RDL en step y piernas rígidas: excitación de la cadena posterior (isquiosurales, glúteo mayor, longísimo).
- **Ejercicios:** `landmine-rdl` (variante)

#### llurda2021

Llurda-Almuzara L et al. (2021). Biceps Femoris Activation during Hamstring Strength Exercises: A Systematic Review. Int J Environ Res Public Health. PMID 34444481. DOI [10.3390/ijerph18168733](https://doi.org/10.3390/ijerph18168733). [Enlace](https://pubmed.ncbi.nlm.nih.gov/34444481/)

- **Se leyó:** resumen
- **Respalda:** Revisión sistemática del bíceps femoral: el nórdico está entre los ejercicios con mayor activación.
- **Ejercicios:** `isq_08`

#### delgado2019

Delgado J et al. (2019). Comparison Between Back Squat, Romanian Deadlift, and Barbell Hip Thrust for Leg and Hip Muscle Activities During Hip Extension. J Strength Cond Res. PMID 31356511. DOI [10.1519/JSC.0000000000003290](https://doi.org/10.1519/JSC.0000000000003290). [Enlace](https://pubmed.ncbi.nlm.nih.gov/31356511/)

- **Se leyó:** resumen
- **Respalda:** Sentadilla, RDL e hip thrust: RDL e hip thrust aíslan extensores de cadera; la sentadilla activa a la vez cadera y rodilla.
- **Ejercicios:** `glut_01`, `cua_01`

#### mo2023

Mo RCY et al. (2023). Effects of loading positions on the activation of trunk and hip muscles during flywheel and dumbbell single-leg Romanian deadlift exercises. Front Physiol. PMID 38093908. DOI [10.3389/fphys.2023.1264604](https://doi.org/10.3389/fphys.2023.1264604). [Enlace](https://pubmed.ncbi.nlm.nih.gov/38093908/)

- **Se leyó:** resumen
- **Respalda:** RDL a una pierna con mancuerna: glúteo mayor y bíceps femoral muy activos; la carga contralateral suma estabilizadores de cadera y tronco.
- **Ejercicios:** `isq_02` (variante)

#### monajati2017

Monajati A et al. (2017). Analysis of the Hamstring Muscle Activation During two Injury Prevention Exercises. J Hum Kinet. PMID 29339983. DOI [10.1515/hukin-2017-0105](https://doi.org/10.1515/hukin-2017-0105). [Enlace](https://pubmed.ncbi.nlm.nih.gov/29339983/)

- **Se leyó:** resumen
- **Respalda:** Nórdico contra curl con pelota: los dos activan isquiosurales; el nórdico, más.
- **Ejercicios:** `isq_04`, `isq_08`

#### cadeo2023

Cadeo GM et al. (2023). Myoelectric activity and improvements in strength and hypertrophy are unaffected by the ankle position during prone leg curl exercise - a within person randomized trial. Eur J Sport Sci. PMID 37194431. DOI [10.1080/17461391.2023.2214794](https://doi.org/10.1080/17461391.2023.2214794). [Enlace](https://pubmed.ncbi.nlm.nih.gov/37194431/)

- **Se leyó:** resumen
- **Respalda:** Curl femoral acostado: la posición del tobillo no cambia la EMG ni la hipertrofia de los isquiosurales.
- **Ejercicios:** `isq_06`

#### marchetti2021

Marchetti PH et al. (2021). Different Knee and Ankle Positions Affect Force and Muscle Activation During Prone Leg Curl in Trained Subjects. J Strength Cond Res. PMID 31469769. DOI [10.1519/JSC.0000000000003333](https://doi.org/10.1519/JSC.0000000000003333). [Enlace](https://pubmed.ncbi.nlm.nih.gov/31469769/)

- **Se leyó:** resumen
- **Respalda:** Curl femoral acostado: el gastrocnemio participa y su actividad cambia con la posición de rodilla y tobillo.
- **Ejercicios:** `isq_06`

#### bourne2017

Bourne MN et al. (2017). Impact of exercise selection on hamstring muscle activation. Br J Sports Med. PMID 27467123. DOI [10.1136/bjsports-2015-095739](https://doi.org/10.1136/bjsports-2015-095739). [Enlace](https://pubmed.ncbi.nlm.nih.gov/27467123/)

- **Se leyó:** resumen
- **Respalda:** Extensión de cadera activa los isquiosurales largos; el nórdico recluta sobre todo el semitendinoso.
- **Ejercicios:** `isq_08`

#### dasilva2009

da Silva RA et al. (2009). Effect of pelvic stabilization and hip position on trunk extensor activity during back extension exercises on a Roman chair. J Rehabil Med. PMID 19229445. DOI [10.2340/16501977-0305](https://doi.org/10.2340/16501977-0305). [Enlace](https://pubmed.ncbi.nlm.nih.gov/19229445/)

- **Se leyó:** resumen
- **Respalda:** Silla romana: activa erectores, glúteos y bíceps femoral; con la cadera a 40° de flexión baja el bíceps femoral.
- **Ejercicios:** `hiperextensiones`

#### steele2015

Steele J et al. (2015). A review of the specificity of exercises designed for conditioning the lumbar extensors. Br J Sports Med. PMID 24092889. DOI [10.1136/bjsports-2013-092197](https://doi.org/10.1136/bjsports-2013-092197). [Enlace](https://pubmed.ncbi.nlm.nih.gov/24092889/)

- **Se leyó:** resumen
- **Respalda:** Revisión: los ejercicios de extensión de tronco activan los extensores lumbares junto con los de cadera.
- **Ejercicios:** `hiperextensiones` (variante)

#### coratella2021

Coratella G et al. (2021). The Activation of Gluteal, Thigh, and Lower Back Muscles in Different Squat Variations Performed by Competitive Bodybuilders: Implications for Resistance Training. Int J Environ Res Public Health. PMID 33477561. DOI [10.3390/ijerph18020772](https://doi.org/10.3390/ijerph18020772). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33477561/)

- **Se leyó:** resumen
- **Respalda:** Variantes de sentadilla: la postura sumo con carga activa más vasto lateral y aductor largo; el longísimo no cambia.
- **Ejercicios:** `cua_01`, `cua_09` (variante), `adu_04` (variante)

#### clark2012

Clark DR et al. (2012). Muscle activation in the loaded free barbell squat: a brief review. J Strength Cond Res. PMID 22373894. DOI [10.1519/JSC.0b013e31822d533d](https://doi.org/10.1519/JSC.0b013e31822d533d). [Enlace](https://pubmed.ncbi.nlm.nih.gov/22373894/)

- **Se leyó:** resumen
- **Respalda:** Revisión de la sentadilla con barra: los motores principales aumentan con la carga externa.
- **Ejercicios:** `isq_03` (variante), `cua_01`, `cua_03` (variante), `cua_06` (variante)

#### paoli2009

Paoli A et al. (2009). The effect of stance width on the electromyographical activity of eight superficial thigh muscles during back squat with different bar loads. J Strength Cond Res. PMID 19130646. DOI [10.1519/jsc.0b013e3181876811](https://doi.org/10.1519/jsc.0b013e3181876811). [Enlace](https://pubmed.ncbi.nlm.nih.gov/19130646/)

- **Se leyó:** resumen
- **Respalda:** Ancho de postura en sentadilla: solo el glúteo mayor cambió de forma significativa (más con postura ancha); el aductor mayor, no.
- **Ejercicios:** `isq_03` (variante), `adu_04` (variante)

#### collins2021

Collins KS et al. (2021). Differences in Muscle Activity and Kinetics Between the Goblet Squat and Landmine Squat in Men and Women. J Strength Cond Res. PMID 34341315. DOI [10.1519/JSC.0000000000004094](https://doi.org/10.1519/JSC.0000000000004094). [Enlace](https://pubmed.ncbi.nlm.nih.gov/34341315/)

- **Se leyó:** resumen
- **Respalda:** Sentadilla goblet contra landmine: la goblet orienta más el trabajo al cuádriceps.
- **Ejercicios:** `cua_03`

#### cai2026

Cai J et al. (2026). Dose-Dependent Effects of Heel Elevation on Kinetic Chain Reconstruction and Lumbar Stress During Loaded Squatting in Men With Restricted Ankle Dorsiflexion. J Strength Cond Res. PMID 42551866. DOI [10.1519/JSC.0000000000005639](https://doi.org/10.1519/JSC.0000000000005639). [Enlace](https://pubmed.ncbi.nlm.nih.gov/42551866/)

- **Se leyó:** resumen
- **Respalda:** Sentadilla con talones elevados (hombres con poca dorsiflexión): más demanda de extensores de rodilla y tronco más vertical.
- **Ejercicios:** `cua_06` (variante)

#### escamilla2001

Escamilla RF et al. (2001). Effects of technique variations on knee biomechanics during the squat and leg press. Med Sci Sports Exerc. PMID 11528346. DOI [10.1097/00005768-200109000-00020](https://doi.org/10.1097/00005768-200109000-00020). [Enlace](https://pubmed.ncbi.nlm.nih.gov/11528346/)

- **Se leyó:** resumen
- **Respalda:** Sentadilla contra prensa: la sentadilla mostró mayor actividad muscular y fuerzas en la rodilla.
- **Ejercicios:** `cua_02`, `cua_07` (variante)

#### martin2020lp

Martín-Fuentes I et al. (2020). Muscle Activation and Kinematic Analysis during the Inclined Leg Press Exercise in Young Females. Int J Environ Res Public Health. PMID 33238589. DOI [10.3390/ijerph17228698](https://doi.org/10.3390/ijerph17228698). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33238589/)

- **Se leyó:** resumen
- **Respalda:** Prensa inclinada en mujeres: vasto medial, recto femoral y vasto lateral predominan; el glúteo medio, menos.
- **Ejercicios:** `cua_02`

#### larsen2025

Larsen S et al. (2025). The effects of hip flexion angle on quadriceps femoris muscle hypertrophy in the leg extension exercise. J Sports Sci. PMID 39699974. DOI [10.1080/02640414.2024.2444713](https://doi.org/10.1080/02640414.2024.2444713). [Enlace](https://pubmed.ncbi.nlm.nih.gov/39699974/)

- **Se leyó:** resumen
- **Respalda:** Extensión de cuádriceps: produce hipertrofia de vasto lateral y recto femoral; con menos flexión de cadera crece más el recto femoral.
- **Ejercicios:** `cua_08`

#### clark2019

Clark DR et al. (2019). Trunk Muscle Activation in the Back and Hack Squat at the Same Relative Loads. J Strength Cond Res. PMID 28704312. DOI [10.1519/JSC.0000000000002144](https://doi.org/10.1519/JSC.0000000000002144). [Enlace](https://pubmed.ncbi.nlm.nih.gov/28704312/)

- **Se leyó:** resumen
- **Respalda:** Hack squat contra sentadilla con barra: menos activación del tronco en el hack squat. El resumen no aclara si el hack es el de máquina.
- **Ejercicios:** `cua_09` (variante)

#### almeida2022

de Almeida Paz I et al. (2022). Hip abduction machine is better than free weights to target the gluteus medius while minimizing tensor fascia latae activation. J Bodyw Mov Ther. PMID 35500965. DOI [10.1016/j.jbmt.2022.01.001](https://doi.org/10.1016/j.jbmt.2022.01.001). [Enlace](https://pubmed.ncbi.nlm.nih.gov/35500965/)

- **Se leyó:** resumen
- **Respalda:** Abducción en máquina, clamshell y acostada de lado: glúteo medio mayor que tensor de la fascia lata en las tres.
- **Ejercicios:** `glut_08` (variante), `glut_09`

#### mcbeth2012

McBeth JM et al. (2012). Hip muscle activity during 3 side-lying hip-strengthening exercises in distance runners. J Athl Train. PMID 22488226. DOI [10.4085/1062-6050-47.1.15](https://doi.org/10.4085/1062-6050-47.1.15). [Enlace](https://pubmed.ncbi.nlm.nih.gov/22488226/)

- **Se leyó:** resumen
- **Respalda:** Acostada de lado, con un peso en el tobillo (5 % del peso corporal): la abducción es la que más activa el glúteo medio; en el clamshell predominaron los flexores anteriores de cadera.
- **Ejercicios:** `glut_09`, `glut_patada_lateral`

#### sinsurin2015

Sinsurin K et al. (2015). Gluteus Medius Muscle Activities during Standing Hip Abduction Exercises in the Transverse Plane at Different Angles. J Med Assoc Thai. PMID 26387410. [Enlace](https://pubmed.ncbi.nlm.nih.gov/26387410/)

- **Se leyó:** resumen
- **Respalda:** Abducción de cadera de pie: trabajan el glúteo medio de la pierna que se mueve y el de la de apoyo.
- **Ejercicios:** `abd_04`, `glut_08` (variante), `glut_patada_lateral`

#### berry2015

Berry JW et al. (2015). Resisted Side Stepping: The Effect of Posture on Hip Abductor Muscle Activation. J Orthop Sports Phys Ther. PMID 26161629. DOI [10.2519/jospt.2015.5888](https://doi.org/10.2519/jospt.2015.5888). [Enlace](https://pubmed.ncbi.nlm.nih.gov/26161629/)

- **Se leyó:** resumen
- **Respalda:** Paso lateral con banda: en posición semiflexionada sube la actividad glútea y baja el tensor; la pierna de apoyo trabaja más.
- **Ejercicios:** `abd_01`

#### moore2020

Moore D et al. (2020). A SYSTEMATIC REVIEW AND META-ANALYSIS OF COMMON THERAPEUTIC EXERCISES THAT GENERATE HIGHEST MUSCLE ACTIVITY IN THE GLUTEUS MEDIUS AND GLUTEUS MINIMUS SEGMENTS. Int J Sports Phys Ther. PMID 33344003. DOI [10.26603/ijspt20200856](https://doi.org/10.26603/ijspt20200856). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33344003/)

- **Se leyó:** resumen
- **Respalda:** Revisión con metaanálisis: ejercicios que más activan los segmentos de glúteo medio y glúteo menor.
- **Ejercicios:** `abd_04` (variante)

#### ebert2017

Ebert JR et al. (2017). A Systematic Review of Rehabilitation Exercises to Progressively Load the Gluteus Medius. J Sport Rehabil. PMID 27632888. DOI [10.1123/jsr.2016-0088](https://doi.org/10.1123/jsr.2016-0088). [Enlace](https://pubmed.ncbi.nlm.nih.gov/27632888/)

- **Se leyó:** resumen
- **Respalda:** Revisión sistemática: carga del glúteo medio en abducciones, apoyos unilaterales y ejercicios funcionales.
- **Ejercicios:** `abd_03` (variante)

#### macadam2015

Macadam P et al. (2015). AN EXAMINATION OF THE GLUTEAL MUSCLE ACTIVITY ASSOCIATED WITH DYNAMIC HIP ABDUCTION AND HIP EXTERNAL ROTATION EXERCISE: A SYSTEMATIC REVIEW. Int J Sports Phys Ther. PMID 26491608. [Enlace](https://pubmed.ncbi.nlm.nih.gov/26491608/)

- **Se leyó:** resumen
- **Respalda:** Revisión sistemática de abducción y rotación externa de cadera: la mayor actividad del glúteo medio aparece en el puente lateral con abducción y en la abducción de pie con resistencia; incluye posición sentada.
- **Ejercicios:** `abd_03` (variante), `glut_08` (variante), `glut_abd_pausa` (variante)

#### distefano2009

Distefano LJ et al. (2009). Gluteal muscle activation during common therapeutic exercises. J Orthop Sports Phys Ther. PMID 19574661. DOI [10.2519/jospt.2009.2796](https://doi.org/10.2519/jospt.2009.2796). [Enlace](https://pubmed.ncbi.nlm.nih.gov/19574661/)

- **Se leyó:** resumen
- **Respalda:** Abducción acostada de lado: la que más activa el glúteo medio; la sentadilla y el peso muerto a una pierna, el glúteo mayor.
- **Ejercicios:** `abd_01`, `glut_09`, `glut_patada_lateral`, `glut_abd_pausa` (variante), `pli_04` (variante)

#### brandt2013

Brandt M et al. (2013). Perceived loading and muscle activity during hip strengthening exercises: comparison of elastic resistance and machine exercises. Int J Sports Phys Ther. PMID 24377067. [Enlace](https://pubmed.ncbi.nlm.nih.gov/24377067/)

- **Se leyó:** resumen
- **Respalda:** Abducción y aducción con banda y en máquina: las dos sirven; la aducción activa los aductores de forma parecida.
- **Ejercicios:** `abd_02` (variante), `abd_04`, `adu_02`, `adu_03`

#### serner2014

Serner A et al. (2014). EMG evaluation of hip adduction exercises for soccer players: implications for exercise selection in prevention and treatment of groin injuries. Br J Sports Med. PMID 23511698. DOI [10.1136/bjsports-2012-091746](https://doi.org/10.1136/bjsports-2012-091746). [Enlace](https://pubmed.ncbi.nlm.nih.gov/23511698/)

- **Se leyó:** resumen
- **Respalda:** Aducción de Copenhague y aducción con banda: actividad alta del aductor largo; glúteos y abdomen, baja a moderada.
- **Ejercicios:** `abd_02` (variante), `adu_01`, `adu_03`

#### collings2026

Collings TJ et al. (2026). Hip Adductor Muscle Forces during Strength Training and Rehabilitation Exercises. Med Sci Sports Exerc. PMID 41931009. DOI [10.1249/MSS.0000000000004002](https://doi.org/10.1249/MSS.0000000000004002). [Enlace](https://pubmed.ncbi.nlm.nih.gov/41931009/)

- **Se leyó:** resumen
- **Respalda:** Modelado de fuerzas: Copenhague es el de mayor fuerza en la mayoría de los aductores; la sentadilla también carga los aductores.
- **Ejercicios:** `cua_01` (variante), `adu_01`, `adu_04` (variante)

#### delmore2014

Delmore RJ et al. (2014). Adductor longus activation during common hip exercises. J Sport Rehabil. PMID 23945760. DOI [10.1123/jsr.2012-0046](https://doi.org/10.1123/jsr.2012-0046). [Enlace](https://pubmed.ncbi.nlm.nih.gov/23945760/)

- **Se leyó:** resumen
- **Respalda:** Aductor largo en seis ejercicios: la sentadilla sumo quedó última.
- **Ejercicios:** `adu_04` (variante)

#### kinoshita2023

Kinoshita M et al. (2023). Triceps surae muscle hypertrophy is greater after standing versus seated calf-raise training. Front Physiol. PMID 38156065. DOI [10.3389/fphys.2023.1272106](https://doi.org/10.3389/fphys.2023.1272106). [Enlace](https://pubmed.ncbi.nlm.nih.gov/38156065/)

- **Se leyó:** resumen
- **Respalda:** Elevación de talones de pie contra sentada: de pie crece mucho más el gastrocnemio; el sóleo crece parecido en las dos.
- **Ejercicios:** `gem_02`, `gem_03`, `gem_04` (variante), `gem_05` (variante)

#### hebert2012

Hébert-Losier K et al. (2012). Influence of knee flexion angle and age on triceps surae muscle activity during heel raises. J Strength Cond Res. PMID 22190157. DOI [10.1519/JSC.0b013e31824435cf](https://doi.org/10.1519/JSC.0b013e31824435cf). [Enlace](https://pubmed.ncbi.nlm.nih.gov/22190157/)

- **Se leyó:** resumen
- **Respalda:** Elevación de talones: con la rodilla flexionada el sóleo sube y el gastrocnemio baja, en magnitudes chicas (4-5 %).
- **Ejercicios:** `gem_02`, `gem_03`, `gem_04` (variante), `gem_05`

#### kaewja2025

Kaewjaratwilai T et al. (2025). Are There Sex Differences in Lower-Limb Biomechanics and Muscle Activation During Rope Jumping in Muay Thai Athletes? Sports (Basel). PMID 41295793. DOI [10.3390/sports13110410](https://doi.org/10.3390/sports13110410). [Enlace](https://pubmed.ncbi.nlm.nih.gov/41295793/)

- **Se leyó:** resumen
- **Respalda:** Salto a la soga: se midió coactivación de vasto lateral, bíceps femoral, tibial anterior y gastrocnemio medial.
- **Ejercicios:** `gem_01`

#### youdas2010

Youdas JW et al. (2010). Surface electromyographic activation patterns and elbow joint motion during a pull-up, chin-up, or perfect-pullup™ rotational exercise. J Strength Cond Res. PMID 21068680. DOI [10.1519/JSC.0b013e3181f1598c](https://doi.org/10.1519/JSC.0b013e3181f1598c). [Enlace](https://pubmed.ncbi.nlm.nih.gov/21068680/)

- **Se leyó:** resumen
- **Respalda:** Dominadas: participan trapecio inferior, pectoral mayor, bíceps y dorsal ancho, en secuencia.
- **Ejercicios:** `esp_01`

#### andersen2014

Andersen V et al. (2014). Effects of grip width on muscle strength and activation in the lat pull-down. J Strength Cond Res. PMID 24662157. DOI [10.1097/JSC.0000000000000232](https://doi.org/10.1097/JSC.0000000000000232). [Enlace](https://pubmed.ncbi.nlm.nih.gov/24662157/)

- **Se leyó:** resumen
- **Respalda:** Jalón al pecho: dorsal, infraespinoso y bíceps; el ancho de agarre cambia poco.
- **Ejercicios:** `esp_03`

#### lusk2010

Lusk SJ et al. (2010). Grip width and forearm orientation effects on muscle activity during the lat pull-down. J Strength Cond Res. PMID 20543740. DOI [10.1519/JSC.0b013e3181ddb0ab](https://doi.org/10.1519/JSC.0b013e3181ddb0ab). [Enlace](https://pubmed.ncbi.nlm.nih.gov/20543740/)

- **Se leyó:** resumen
- **Respalda:** Jalón al pecho: con agarre prono trabaja más el dorsal que con supino; trapecio medio y bíceps no cambian.
- **Ejercicios:** `esp_03`

#### difonza2026

Di Fonza D et al. (2026). Electromyographic Analysis of Latissimus Dorsi Activation During Common Resistance Training Exercises: A Narrative Review. J Funct Morphol Kinesiol. PMID 42647355. DOI [10.3390/jfmk11030315](https://doi.org/10.3390/jfmk11030315). [Enlace](https://pubmed.ncbi.nlm.nih.gov/42647355/)

- **Se leyó:** resumen
- **Respalda:** Revisión del dorsal ancho: jalón anterior y remo sentado con agarre angosto y codo bajo se asocian a mayor amplitud.
- **Ejercicios:** `esp_03`, `esp_04`

#### fenwick2009

Fenwick CM et al. (2009). Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness. J Strength Cond Res. PMID 19620925. DOI [10.1519/JSC.0b013e3181b07334](https://doi.org/10.1519/JSC.0b013e3181b07334). [Enlace](https://pubmed.ncbi.nlm.nih.gov/19620925/)

- **Se leyó:** resumen
- **Respalda:** Remo inclinado con barra: activación alta de toda la espalda y mayor carga lumbar que el remo invertido; el remo a un brazo exige control de torsión.
- **Ejercicios:** `esp_02`, `esp_05` (variante), `esp_06` (variante)

#### padovan2025

Padovan R et al. (2025). High-Density Surface Electromyography Excitation of Prime Movers Across Scapular Positions in the Seated Row. J Funct Morphol Kinesiol. PMID 41562724. DOI [10.3390/jfmk11010006](https://doi.org/10.3390/jfmk11010006). [Enlace](https://pubmed.ncbi.nlm.nih.gov/41562724/)

- **Se leyó:** resumen
- **Respalda:** Remo sentado: excitación de los motores principales de la espalda; la posición escapular cambia el reparto.
- **Ejercicios:** `esp_04`

#### ekstrom2003

Ekstrom RA et al. (2003). Surface electromyographic analysis of exercises for the trapezius and serratus anterior muscles. J Orthop Sports Phys Ther. PMID 12774999. DOI [10.2519/jospt.2003.33.5.247](https://doi.org/10.2519/jospt.2003.33.5.247). [Enlace](https://pubmed.ncbi.nlm.nih.gov/12774999/)

- **Se leyó:** resumen
- **Respalda:** Ejercicios en prono: identifican los que más activan las porciones del trapecio.
- **Ejercicios:** `esp_06` (variante)

#### zhu2025

Zhu Q et al. (2025). Biomechanical evaluation of posterior deltoid exercises and kinematic trajectory modeling. Acta Bioeng Biomech. PMID 41964926. DOI [10.37190/abb/217836](https://doi.org/10.37190/abb/217836). [Enlace](https://pubmed.ncbi.nlm.nih.gov/41964926/)

- **Se leyó:** resumen
- **Respalda:** Modelado muscular (10 hombres): face pull de pie y vuelo inclinado con mancuernas generan una fuerza parecida del deltoides posterior, mayor que el remo.
- **Ejercicios:** `esp_05` (variante), `esp_07`, `hom_03`

#### rabello2024

Rabello R et al. (2024). Activation of the three deltoid muscle portions during common strengthening exercises: A systematic review. J Bodyw Mov Ther. PMID 39593452. DOI [10.1016/j.jbmt.2022.12.002](https://doi.org/10.1016/j.jbmt.2022.12.002). [Enlace](https://pubmed.ncbi.nlm.nih.gov/39593452/)

- **Se leyó:** resumen
- **Respalda:** Revisión sistemática del deltoides: abducciones para la porción media; las aperturas inclinadas activan la anterior; las tracciones, la posterior.
- **Ejercicios:** `esp_01`, `esp_07` (variante), `hom_01` (variante), `hom_02`, `hom_05` (variante)

#### schoenfeld2013

Schoenfeld B et al. (2013). Effect of hand position on EMG activity of the posterior shoulder musculature during a horizontal abduction exercise. J Strength Cond Res. PMID 23302754. DOI [10.1519/JSC.0b013e318281e1e9](https://doi.org/10.1519/JSC.0b013e318281e1e9). [Enlace](https://pubmed.ncbi.nlm.nih.gov/23302754/)

- **Se leyó:** resumen
- **Respalda:** Vuelo posterior en máquina: deltoides posterior e infraespinoso, más con agarre neutro.
- **Ejercicios:** `hom_03` (variante)

#### fukunaga2022

Fukunaga T et al. (2022). Band Pull-Apart Exercise: Effects of Movement Direction and Hand Position on Shoulder Muscle Activity. Int J Sports Phys Ther. PMID 35391860. DOI [10.26603/001c.33026](https://doi.org/10.26603/001c.33026). [Enlace](https://pubmed.ncbi.nlm.nih.gov/35391860/)

- **Se leyó:** resumen
- **Respalda:** Separación de banda: deltoides posterior, infraespinoso y trapecio, según la dirección.
- **Ejercicios:** `esp_07` (variante)

#### stastny2017

Stastny P et al. (2017). A systematic review of surface electromyography analyses of the bench press movement task. PLoS One. PMID 28170449. DOI [10.1371/journal.pone.0171632](https://doi.org/10.1371/journal.pone.0171632). [Enlace](https://pubmed.ncbi.nlm.nih.gov/28170449/)

- **Se leyó:** resumen
- **Respalda:** Revisión sistemática del press de banca: pectoral mayor y tríceps predominan sobre el deltoides anterior.
- **Ejercicios:** `pec_01`

#### ridao2020

Rodríguez-Ridao D et al. (2020). Effect of Five Bench Inclinations on the Electromyographic Activity of the Pectoralis Major, Anterior Deltoid, and Triceps Brachii during the Bench Press Exercise. Int J Environ Res Public Health. PMID 33049982. DOI [10.3390/ijerph17197339](https://doi.org/10.3390/ijerph17197339). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33049982/)

- **Se leyó:** resumen
- **Respalda:** Press en cinco inclinaciones: a 30° trabaja más el pectoral superior; pasados los 45°, el deltoides anterior.
- **Ejercicios:** `pec_01`, `pec_02` (variante)

#### solstad2020

Solstad TE et al. (2020). A Comparison of Muscle Activation between Barbell Bench Press and Dumbbell Flyes in Resistance-Trained Males. J Sports Sci Med. PMID 33239937. [Enlace](https://pubmed.ncbi.nlm.nih.gov/33239937/)

- **Se leyó:** resumen
- **Respalda:** Press de banca contra aperturas: en las aperturas baja el tríceps y sube el bíceps como antagonista.
- **Ejercicios:** `pec_01`, `pec_04`

#### welsch2005

Welsch EA et al. (2005). Electromyographic activity of the pectoralis major and anterior deltoid muscles during three upper-body lifts. J Strength Cond Res. PMID 15903389. DOI [10.1519/14513.1](https://doi.org/10.1519/14513.1). [Enlace](https://pubmed.ncbi.nlm.nih.gov/15903389/)

- **Se leyó:** resumen
- **Respalda:** Press y aperturas con mancuernas: pectoral mayor y deltoides anterior con activación similar y menor tiempo en las aperturas.
- **Ejercicios:** `cruces-polea` (variante), `pec_02` (variante), `pec_04`

#### schutz2022

Schütz P et al. (2022). Chest Exercises: Movement and Loading of Shoulder, Elbow and Wrist Joints. Sports (Basel). PMID 35202059. DOI [10.3390/sports10020019](https://doi.org/10.3390/sports10020019). [Enlace](https://pubmed.ncbi.nlm.nih.gov/35202059/)

- **Se leyó:** resumen
- **Respalda:** Cruce de poleas: patrón de carga articular distinto al press; pide buena estabilización.
- **Ejercicios:** `cruces-polea`

#### gottschall2018

Gottschall JS et al. (2018). Muscle Activity Patterns do not Differ Between Push-Up and Bench Press Exercises. J Appl Biomech. PMID 29809073. DOI [10.1123/jab.2017-0063](https://doi.org/10.1123/jab.2017-0063). [Enlace](https://pubmed.ncbi.nlm.nih.gov/29809073/)

- **Se leyó:** resumen
- **Respalda:** Flexiones y press de banca: patrones musculares parecidos, salvo el core; de rodillas se mantiene el reparto.
- **Ejercicios:** `pec_03`, `abs_02` (variante)

#### kowalski2022

Kowalski KL et al. (2022). Shoulder electromyography activity during push-up variations: a scoping review. Shoulder Elbow. PMID 35599715. DOI [10.1177/17585732211019373](https://doi.org/10.1177/17585732211019373). [Enlace](https://pubmed.ncbi.nlm.nih.gov/35599715/)

- **Se leyó:** resumen
- **Respalda:** Revisión de flexiones: tríceps y pectoral mayor con la mayor amplitud; el serrato sube en la flexión plus.
- **Ejercicios:** `pec_03`

#### saeter2013

Saeterbakken AH et al. (2013). Effects of body position and loading modality on muscle activity and strength in shoulder presses. J Strength Cond Res. PMID 23096062. DOI [10.1519/JSC.0b013e318276b873](https://doi.org/10.1519/JSC.0b013e318276b873). [Enlace](https://pubmed.ncbi.nlm.nih.gov/23096062/)

- **Se leyó:** resumen
- **Respalda:** Press de hombros sentado o de pie, barra o mancuernas: de pie con mancuernas, mayor actividad del deltoides; el tríceps trabaja más con barra.
- **Ejercicios:** `hom_01`, `hom_05` (variante), `hom_06` (variante)

#### saeter2012

Saeterbakken AH et al. (2012). Muscle activity of the core during bilateral, unilateral, seated and standing resistance exercise. Eur J Appl Physiol. PMID 21877146. DOI [10.1007/s00421-011-2141-7](https://doi.org/10.1007/s00421-011-2141-7). [Enlace](https://pubmed.ncbi.nlm.nih.gov/21877146/)

- **Se leyó:** resumen
- **Respalda:** Press de hombros: de pie y unilateral exige más los músculos superficiales del core que sentado y bilateral.
- **Ejercicios:** `hom_01`, `hom_06`

#### coratella2020

Coratella G et al. (2020). An Electromyographic Analysis of Lateral Raise Variations and Frontal Raise in Competitive Bodybuilders. Int J Environ Res Public Health. PMID 32824894. DOI [10.3390/ijerph17176015](https://doi.org/10.3390/ijerph17176015). [Enlace](https://pubmed.ncbi.nlm.nih.gov/32824894/)

- **Se leyó:** resumen
- **Respalda:** Elevaciones laterales: deltoides medio y anterior; con rotación interna suben el trapecio superior y el deltoides posterior.
- **Ejercicios:** `hom_02`

#### franke2015

Franke Rde A et al. (2015). Analysis of anterior, middle and posterior deltoid activation during single and multijoint exercises. J Sports Med Phys Fitness. PMID 24947920. [Enlace](https://pubmed.ncbi.nlm.nih.gov/24947920/)

- **Se leyó:** resumen
- **Respalda:** Peck deck invertido: activa más el deltoides posterior que el remo sentado y el jalón.
- **Ejercicios:** `hom_03` (variante)

#### mckenzie2022

McKenzie A et al. (2022). Bench, Bar, and Ring Dips: Do Kinematics and Muscle Activity Differ? Int J Environ Res Public Health. PMID 36293792. DOI [10.3390/ijerph192013211](https://doi.org/10.3390/ijerph192013211). [Enlace](https://pubmed.ncbi.nlm.nih.gov/36293792/)

- **Se leyó:** resumen
- **Respalda:** Fondos de banco: predomina el tríceps; piden más extensión de hombro que los de barra.
- **Ejercicios:** `tri_01`

#### maeo2023

Maeo S et al. (2023). Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position. Eur J Sport Sci. PMID 35819335. DOI [10.1080/17461391.2022.2100279](https://doi.org/10.1080/17461391.2022.2100279). [Enlace](https://pubmed.ncbi.nlm.nih.gov/35819335/)

- **Se leyó:** resumen
- **Respalda:** Extensión de codo por encima de la cabeza contra brazo abajo, en polea: el tríceps crece más por encima de la cabeza, sobre todo la cabeza larga.
- **Ejercicios:** `tri_02` (variante), `tri_04` (variante), `tri_06` (variante)

#### alves2018

Alves D et al. (2018). Effect of shoulder position on triceps brachii heads activity in dumbbell elbow extension exercises. J Sports Med Phys Fitness. PMID 28677940. DOI [10.23736/S0022-4707.17.06849-9](https://doi.org/10.23736/S0022-4707.17.06849-9). [Enlace](https://pubmed.ncbi.nlm.nih.gov/28677940/)

- **Se leyó:** resumen
- **Respalda:** Extensión de codo con mancuerna por encima de la cabeza y acostada: patrones de activación similares de las cabezas larga y lateral.
- **Ejercicios:** `tri_02`, `tri_05`

#### hussain2020

Hussain J et al. (2020). Muscle Fatigue in the Three Heads of Triceps Brachii During Intensity and Speed Variations of Triceps Push-Down Exercise. Front Physiol. PMID 32153422. DOI [10.3389/fphys.2020.00112](https://doi.org/10.3389/fphys.2020.00112). [Enlace](https://pubmed.ncbi.nlm.nih.gov/32153422/)

- **Se leyó:** resumen
- **Respalda:** Extensión de tríceps en polea: trabajan las tres cabezas, aunque no al unísono.
- **Ejercicios:** `tri_04` (variante), `tri_06`

#### marcolin2018

Marcolin G et al. (2018). Differences in electromyographic activity of biceps brachii and brachioradialis while performing three variants of curl. PeerJ. PMID 30013836. DOI [10.7717/peerj.5165](https://doi.org/10.7717/peerj.5165). [Enlace](https://pubmed.ncbi.nlm.nih.gov/30013836/)

- **Se leyó:** resumen
- **Respalda:** Curl con mancuernas, barra recta y barra EZ: bíceps y braquiorradial activos en los tres.
- **Ejercicios:** `bic_01`, `bic_02`

#### coratella2023

Coratella G et al. (2023). Biceps Brachii and Brachioradialis Excitation in Biceps Curl Exercise: Different Handgrips, Different Synergy. Sports (Basel). PMID 36976950. DOI [10.3390/sports11030064](https://doi.org/10.3390/sports11030064). [Enlace](https://pubmed.ncbi.nlm.nih.gov/36976950/)

- **Se leyó:** resumen
- **Respalda:** Curl con distintos agarres: cambia la excitación del bíceps, del braquiorradial y del deltoides anterior.
- **Ejercicios:** `bic_03` (variante)

#### croskery2026

Croskery M et al. (2026). Inter-day ranking of biceps brachii sEMG amplitude during four arm curl exercises. J Electromyogr Kinesiol. PMID 42874306. DOI [10.1016/j.jelekin.2026.103220](https://doi.org/10.1016/j.jelekin.2026.103220). [Enlace](https://pubmed.ncbi.nlm.nih.gov/42874306/)

- **Se leyó:** resumen
- **Respalda:** Cuatro curls: el concentrado tuvo la mayor amplitud del bíceps y el martillo la menor; la fiabilidad individual fue limitada.
- **Ejercicios:** `bic_02`, `bic_03`, `bic_04`

#### escamilla2006a

Escamilla RF et al. (2006). An electromyographic analysis of commercial and common abdominal exercises: implications for rehabilitation and training. J Orthop Sports Phys Ther. PMID 16494072. DOI [10.2519/jospt.2006.36.2.45](https://doi.org/10.2519/jospt.2006.36.2.45). [Enlace](https://pubmed.ncbi.nlm.nih.gov/16494072/)

- **Se leyó:** resumen
- **Respalda:** Dispositivos tipo rueda o deslizador: activan abdomen y dorsal con poca actividad lumbar y de recto femoral.
- **Ejercicios:** `abs_01` (variante), `abs_03`

#### escamilla2006b

Escamilla RF et al. (2006). Electromyographic analysis of traditional and nontraditional abdominal exercises: implications for rehabilitation and training. Phys Ther. PMID 16649890. [Enlace](https://pubmed.ncbi.nlm.nih.gov/16649890/)

- **Se leyó:** resumen
- **Respalda:** Roll-out, elevación de rodillas colgado y crunch invertido inclinado: los más efectivos para el abdomen; varios suben el recto femoral.
- **Ejercicios:** `abs_01`, `abi_02` (variante), `abi_03` (variante)

#### cugliari2017

Cugliari G et al. (2017). Core Muscle Activation in Suspension Training Exercises. J Hum Kinet. PMID 28469744. DOI [10.1515/hukin-2017-0023](https://doi.org/10.1515/hukin-2017-0023). [Enlace](https://pubmed.ncbi.nlm.nih.gov/28469744/)

- **Se leyó:** resumen
- **Respalda:** Roll-out en suspensión: la mayor activación de recto abdominal y oblicuos entre los ejercicios medidos.
- **Ejercicios:** `abs_01` (variante)

#### robinson2005

Robinson M et al. (2005). Electromyographic investigation of abdominal exercises and the effects of fatigue. Ergonomics. PMID 16338726. DOI [10.1080/00140130500101338](https://doi.org/10.1080/00140130500101338). [Enlace](https://pubmed.ncbi.nlm.nih.gov/16338726/)

- **Se leyó:** resumen
- **Respalda:** Crunch y variantes con rodillo: recto abdominal y oblicuo externo, con diferencias chicas entre ellos.
- **Ejercicios:** `abs_03`, `abs_05` (variante)

#### oliva2020

Oliva-Lozano JM et al. (2020). Core Muscle Activity During Physical Fitness Exercises: A Systematic Review. Int J Environ Res Public Health. PMID 32560185. DOI [10.3390/ijerph17124306](https://doi.org/10.3390/ijerph17124306). [Enlace](https://pubmed.ncbi.nlm.nih.gov/32560185/)

- **Se leyó:** resumen
- **Respalda:** Revisión del core: poca evidencia sobre el transverso en ejercicios de gimnasio y métodos inconsistentes.
- **Ejercicios:** ninguno en particular; criterio general

#### mcgill2015

McGill S et al. (2015). Muscle activity and spine load during anterior chain whole body linkage exercises: the body saw, hanging leg raise and walkout from a push-up. J Sports Sci. PMID 25111163. DOI [10.1080/02640414.2014.946437](https://doi.org/10.1080/02640414.2014.946437). [Enlace](https://pubmed.ncbi.nlm.nih.gov/25111163/)

- **Se leyó:** resumen
- **Respalda:** Elevación de piernas estiradas colgado: el mayor desafío abdominal y unos 3000 N de compresión lumbar.
- **Ejercicios:** `abi_02`

#### juan2024

Juan J et al. (2024). Hip Flexor Muscle Activation During Common Rehabilitation and Strength Exercises. J Clin Med. PMID 39518756. DOI [10.3390/jcm13216617](https://doi.org/10.3390/jcm13216617). [Enlace](https://pubmed.ncbi.nlm.nih.gov/39518756/)

- **Se leyó:** resumen
- **Respalda:** Revisión de flexores de cadera: el psoas ilíaco se activa al elevar o bajar la pierna, en especial con más flexión de cadera.
- **Ejercicios:** `abi_02` (variante), `abi_04` (variante), `obl_04` (variante), `cor_04` (variante)

#### kim2016

Kim K et al. (2016). Comparison of muscular activities in the abdomen and lower limbs while performing sit-up and leg-raise. J Phys Ther Sci. PMID 27065536. DOI [10.1589/jpts.28.491](https://doi.org/10.1589/jpts.28.491). [Enlace](https://pubmed.ncbi.nlm.nih.gov/27065536/)

- **Se leyó:** resumen
- **Respalda:** Elevación de piernas acostada: aumenta la activación de los flexores de cadera.
- **Ejercicios:** `abi_04` (variante)

#### crommert2021

Crommert ME et al. (2021). Abdominal Muscle Activation During Common Modifications of the Trunk Curl-up Exercise. J Strength Cond Res. PMID 29319600. DOI [10.1519/JSC.0000000000002439](https://doi.org/10.1519/JSC.0000000000002439). [Enlace](https://pubmed.ncbi.nlm.nih.gov/29319600/)

- **Se leyó:** resumen
- **Respalda:** Curl-up con giro: oblicuos y transverso dependen de la dirección del giro; el recto abdominal no cambia.
- **Ejercicios:** `abs_04` (variante), `abs_05` (variante), `obl_01` (variante)

#### ekstrom2007

Ekstrom RA et al. (2007). Electromyographic analysis of core trunk, hip, and thigh muscles during 9 rehabilitation exercises. J Orthop Sports Phys Ther. PMID 18560185. DOI [10.2519/jospt.2007.2471](https://doi.org/10.2519/jospt.2007.2471). [Enlace](https://pubmed.ncbi.nlm.nih.gov/18560185/)

- **Se leyó:** resumen
- **Respalda:** Plancha lateral: glúteo medio y oblicuo externo; cuadrupedia con brazo y pierna: glúteo mayor; plancha: nivel de resistencia o estabilización.
- **Ejercicios:** `glut_05` (variante), `glut_abd_pausa` (variante), `obl_02` (variante), `obl_03`, `cor_01`, `cor_03`

#### lee2021

Lee KE et al. (2021). Electromyographic Analysis of Hip and Trunk Muscle Activity During Side Bridge Exercises in Subjects With Gluteus Medius Weakness. J Sport Rehabil. PMID 33378740. DOI [10.1123/jsr.2020-0031](https://doi.org/10.1123/jsr.2020-0031). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33378740/)

- **Se leyó:** resumen
- **Respalda:** Plancha lateral: glúteo medio, glúteo mayor y tensor; se describe como poco compresiva para la columna lumbar.
- **Ejercicios:** `obl_03`

#### moreno2024

Moreno-Navarro P et al. (2024). Trunk muscle activation in prone plank exercises with different body tilts. J Back Musculoskelet Rehabil. PMID 38217576. DOI [10.3233/BMR-230209](https://doi.org/10.3233/BMR-230209). [Enlace](https://pubmed.ncbi.nlm.nih.gov/38217576/)

- **Se leyó:** resumen
- **Respalda:** Plancha: recto abdominal y oblicuos; más inclinación, más activación.
- **Ejercicios:** `abs_02` (variante), `abi_01` (variante), `obl_02` (variante), `cor_01`, `plancha-arrastre-mancuerna` (variante)

#### calatayud2017

Calatayud J et al. (2017). Progression of Core Stability Exercises Based on the Extent of Muscle Activity. Am J Phys Med Rehabil. PMID 28157133. DOI [10.1097/PHM.0000000000000713](https://doi.org/10.1097/PHM.0000000000000713). [Enlace](https://pubmed.ncbi.nlm.nih.gov/28157133/)

- **Se leyó:** resumen
- **Respalda:** Planchas: la lateral es la que más activa los erectores lumbares; la frontal suspendida, abdomen y oblicuos.
- **Ejercicios:** `abs_02` (variante), `obl_03`, `cor_01`

#### escamilla2016

Escamilla RF et al. (2016). Muscle Activation Among Supine, Prone, and Side Position Exercises With and Without a Swiss Ball. Sports Health. PMID 27302152. DOI [10.1177/1941738116653931](https://doi.org/10.1177/1941738116653931). [Enlace](https://pubmed.ncbi.nlm.nih.gov/27302152/)

- **Se leyó:** resumen
- **Respalda:** Posiciones prona, supina y lateral: las laterales reclutan mejor oblicuos y paraespinales lumbares.
- **Ejercicios:** `glut_abd_pausa` (variante), `obl_02` (variante), `obl_03`

#### juanrecio2025

Juan-Recio C et al. (2025). Effect of Body Position and Support Surface on the Postural Control Challenge During the Pallof Press Exercise: A Smartphone Accelerometer-Based Study. Medicina (Kaunas). PMID 40005429. DOI [10.3390/medicina61020312](https://doi.org/10.3390/medicina61020312). [Enlace](https://pubmed.ncbi.nlm.nih.gov/40005429/)

- **Se leyó:** resumen
- **Respalda:** Press Pallof: de pie desafía más el control postural que de rodillas. No mide activación muscular.
- **Ejercicios:** `cor_02`

#### masaki2015

Masaki M et al. (2015). Electromyographic analysis of training to selectively strengthen the lumbar multifidus muscle: effects of different lifting directions and weight loading of the extremities during quadruped upper and lower extremity lifts. J Manipulative Physiol Ther. PMID 25487298. DOI [10.1016/j.jmpt.2014.07.008](https://doi.org/10.1016/j.jmpt.2014.07.008). [Enlace](https://pubmed.ncbi.nlm.nih.gov/25487298/)

- **Se leyó:** resumen
- **Respalda:** Cuadrupedia con brazo y pierna elevados: multífido y erectores lumbares.
- **Ejercicios:** `cor_03`

#### jeon2026

Jeon H et al. (2026). Task-specific abdominal muscle recruitment and relative activation onset during core stabilization exercises in adults with and without chronic low back pain. J Back Musculoskelet Rehabil. PMID 42960974. DOI [10.1177/10538127261502121](https://doi.org/10.1177/10538127261502121). [Enlace](https://pubmed.ncbi.nlm.nih.gov/42960974/)

- **Se leyó:** resumen
- **Respalda:** Dead bug: más recto abdominal y transverso/oblicuo interno que las otras tareas; en bird dog predominan transverso/oblicuo interno sobre el recto.
- **Ejercicios:** `obl_04`, `cor_03`, `cor_04` (variante)

#### mcgill2013

McGill SM et al. (2013). Low back loads while walking and carrying: comparing the load carried in one hand or in both hands. Ergonomics. PMID 23384188. DOI [10.1080/00140139.2012.752528](https://doi.org/10.1080/00140139.2012.752528). [Enlace](https://pubmed.ncbi.nlm.nih.gov/23384188/)

- **Se leyó:** resumen
- **Respalda:** Caminar con carga: en una sola mano comprime más la columna lumbar que repartida en las dos.
- **Ejercicios:** `cor_05` (variante), `cor_06`

#### mcgill2009

McGill SM et al. (2009). Comparison of different strongman events: trunk muscle activation and lumbar spine motion, load, and stiffness. J Strength Cond Res. PMID 19528856. DOI [10.1519/JSC.0b013e318198f8f7](https://doi.org/10.1519/JSC.0b013e318198f8f7). [Enlace](https://pubmed.ncbi.nlm.nih.gov/19528856/)

- **Se leyó:** resumen
- **Respalda:** Pruebas de fuerza con carga transportada: gran cocontracción del tronco y exigencia de los abductores de cadera.
- **Ejercicios:** `cor_05`, `cor_06`

#### ellestad2024

Ellestad SH et al. (2024). The Quantification of Muscle Activation During the Loaded Carry Movement Pattern. Int J Exerc Sci. PMID 38665162. DOI [10.70252/NWUE9985](https://doi.org/10.70252/NWUE9985). [Enlace](https://pubmed.ncbi.nlm.nih.gov/38665162/)

- **Se leyó:** resumen
- **Respalda:** Paseo del granjero y de maleta: suben longísimo, multífido, recto abdominal y oblicuo externo frente a sostener quieto; el de maleta suma trabajo ipsilateral.
- **Ejercicios:** `cor_05`, `cor_06`

#### cholewicki1991

Cholewicki J et al. (1991). Lumbar spine loads during the lifting of extremely heavy weights. Med Sci Sports Exerc. PMID 1758295. [Enlace](https://pubmed.ncbi.nlm.nih.gov/1758295/)

- **Se leyó:** resumen
- **Respalda:** Peso muerto en competencia: cargas lumbares muy altas (hasta 17 192 N de compresión estimada).
- **Ejercicios:** `isq_01`

#### struminger2013

Struminger AH et al. (2013). Comparison of gluteal and hamstring activation during five commonly used plyometric exercises. Clin Biomech (Bristol). PMID 23849979. DOI [10.1016/j.clinbiomech.2013.06.010](https://doi.org/10.1016/j.clinbiomech.2013.06.010). [Enlace](https://pubmed.ncbi.nlm.nih.gov/23849979/)

- **Se leyó:** resumen
- **Respalda:** Cinco ejercicios pliométricos: los saltos a una pierna en plano sagital activaron más glúteos e isquiosurales.
- **Ejercicios:** `pli_04` (variante), `pli_06` (variante)

#### ebben2008

Ebben WP et al. (2008). Evaluation of plyometric intensity using electromyography. J Strength Cond Res. PMID 18438229. DOI [10.1519/JSC.0b013e31816a834b](https://doi.org/10.1519/JSC.0b013e31816a834b). [Enlace](https://pubmed.ncbi.nlm.nih.gov/18438229/)

- **Se leyó:** resumen
- **Respalda:** Ejercicios pliométricos: cuádriceps y gastrocnemio cambian según el salto; los isquiosurales, no.
- **Ejercicios:** `pli_01` (variante), `pli_02`, `pli_03`, `pli_05` (variante)

#### haug2026

Haug WB et al. (2026). Lower leg EMG and H-reflex activity during double-leg hopping and landing. J Neurophysiol. PMID 42228635. DOI [10.1152/jn.00264.2025](https://doi.org/10.1152/jn.00264.2025). [Enlace](https://pubmed.ncbi.nlm.nih.gov/42228635/)

- **Se leyó:** resumen
- **Respalda:** Saltos repetidos con las dos piernas: el tríceps sural aumenta su actividad con la altura.
- **Ejercicios:** `gem_01` (variante), `pli_01` (variante), `pli_07` (variante)

#### mackala2013

Mackala K et al. (2013). Biomechanical analysis of squat jump and countermovement jump from varying starting positions. J Strength Cond Res. PMID 23552341. DOI [10.1519/JSC.0b013e31828909ec](https://doi.org/10.1519/JSC.0b013e31828909ec). [Enlace](https://pubmed.ncbi.nlm.nih.gov/23552341/)

- **Se leyó:** resumen
- **Respalda:** Salto desde sentadilla y con contramovimiento: perfiles de torque, potencia y EMG del tren inferior.
- **Ejercicios:** `pli_02`

#### schache2014

Schache AG et al. (2014). Lower-limb muscular strategies for increasing running speed. J Orthop Sports Phys Ther. PMID 25103134. DOI [10.2519/jospt.2014.5433](https://doi.org/10.2519/jospt.2014.5433). [Enlace](https://pubmed.ncbi.nlm.nih.gov/25103134/)

- **Se leyó:** resumen
- **Respalda:** Carrera: a más velocidad crece la demanda de psoas ilíaco, glúteo mayor, recto femoral e isquiosurales.
- **Ejercicios:** `pli_06` (variante), `pli_07` (variante)

#### kwon2013

Kwon YJ et al. (2013). How different knee flexion angles influence the hip extensor in the prone position. J Phys Ther Sci. PMID 24259779. DOI [10.1589/jpts.25.1295](https://doi.org/10.1589/jpts.25.1295). [Enlace](https://pubmed.ncbi.nlm.nih.gov/24259779/)

- **Se leyó:** resumen
- **Respalda:** Extensión de cadera en prono: con más de 60° de flexión de rodilla sube el glúteo mayor y bajan los isquiosurales.
- **Ejercicios:** `glut_10` (variante), `glut_reverse_frog` (variante)

#### shin2025

Shin SS et al. (2025). Comparison of gluteus maximus subdivisions, erector spinae, and biceps femoris activities and lumbopelvic motion during various prone hip exercises. J Back Musculoskelet Rehabil. PMID 40152282. DOI [10.1177/10538127251323114](https://doi.org/10.1177/10538127251323114). [Enlace](https://pubmed.ncbi.nlm.nih.gov/40152282/)

- **Se leyó:** resumen
- **Respalda:** Extensión de cadera en prono con rodilla flexionada: con 30° de abducción sube el glúteo mayor; los erectores también participan.
- **Ejercicios:** `glut_reverse_frog` (variante)

#### gonzalez2024

González-de-la-Flor Á et al. (2024). Comparison of two different stretching strategies to improve hip extension mobility in healthy and active adults: a crossover clinical trial. BMC Musculoskelet Disord. PMID 39462416. DOI [10.1186/s12891-024-07988-9](https://doi.org/10.1186/s12891-024-07988-9). [Enlace](https://pubmed.ncbi.nlm.nih.gov/39462416/)

- **Se leyó:** resumen
- **Respalda:** Estiramiento de flexores en media rodilla: la retroversión de la pelvis redujo más la fuerza reactiva de los flexores.
- **Ejercicios:** `mov_02`

#### konrad2021

Konrad A et al. (2021). The Influence of Stretching the Hip Flexor Muscles on Performance Parameters. A Systematic Review with Meta-Analysis. Int J Environ Res Public Health. PMID 33671271. DOI [10.3390/ijerph18041936](https://doi.org/10.3390/ijerph18041936). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33671271/)

- **Se leyó:** resumen
- **Respalda:** Revisión: estirar los flexores de cadera hasta 90 s no afecta el rendimiento de forma clara.
- **Ejercicios:** `mov_02` (variante)

#### itsuda2024

Itsuda H et al. (2024). Effective Stretching Positions of the Piriformis Muscle Evaluated Using Shear Wave Elastography. J Sport Rehabil. PMID 38593993. DOI [10.1123/jsr.2023-0240](https://doi.org/10.1123/jsr.2023-0240). [Enlace](https://pubmed.ncbi.nlm.nih.gov/38593993/)

- **Se leyó:** resumen
- **Respalda:** El piriforme se estira más con cadera muy flexionada, en aducción y rotación externa.
- **Ejercicios:** `mov_01` (variante), `mov_06` (variante)

#### cotteret2025

Cotteret C et al. (2025). The effects of gluteal stretching vs. Lightback® on hip rotation range of motion and posterior chain flexibility in healthy subjects: a cross-over clinical trial. PeerJ. PMID 39926033. DOI [10.7717/peerj.18523](https://doi.org/10.7717/peerj.18523). [Enlace](https://pubmed.ncbi.nlm.nih.gov/39926033/)

- **Se leyó:** resumen
- **Respalda:** Estirar los glúteos mejora el rango pasivo de cadera.
- **Ejercicios:** `mov_01` (variante)

#### radford2006

Radford JA et al. (2006). Does stretching increase ankle dorsiflexion range of motion? A systematic review. Br J Sports Med. PMID 16926259. DOI [10.1136/bjsm.2006.029348](https://doi.org/10.1136/bjsm.2006.029348). [Enlace](https://pubmed.ncbi.nlm.nih.gov/16926259/)

- **Se leyó:** resumen
- **Respalda:** Revisión: estirar la pantorrilla aumenta poco, pero de forma significativa, la dorsiflexión.
- **Ejercicios:** `mov_03` (variante), `mov_09`

#### medeiros2018

Medeiros DM et al. (2018). Chronic effect of different types of stretching on ankle dorsiflexion range of motion: Systematic review and meta-analysis. Foot (Edinb). PMID 29223884. DOI [10.1016/j.foot.2017.09.006](https://doi.org/10.1016/j.foot.2017.09.006). [Enlace](https://pubmed.ncbi.nlm.nih.gov/29223884/)

- **Se leyó:** resumen
- **Respalda:** Metaanálisis: el estiramiento estático sostenido mejora la dorsiflexión de tobillo.
- **Ejercicios:** `mov_09`

#### yacks2025

Yacks CA et al. (2025). Effect duration of a self-applied talocrural joint mobilization on restricted dorsiflexion: a repeated measures design. J Man Manip Ther. PMID 39514236. DOI [10.1080/10669817.2024.2424545](https://doi.org/10.1080/10669817.2024.2424545). [Enlace](https://pubmed.ncbi.nlm.nih.gov/39514236/)

- **Se leyó:** resumen
- **Respalda:** Automovilización de tobillo: aumenta la dorsiflexión en carga durante 20 a 25 minutos.
- **Ejercicios:** `mov_03` (variante)

#### murofushi2024

Murofushi K et al. (2024). Comparative Analysis of Thoracic Rotation Exercises: Range of Motion Improvement in Standing and Quadruped Variants. Acta Med Okayama. PMID 38902213. DOI [10.18926/AMO/67200](https://doi.org/10.18926/AMO/67200). [Enlace](https://pubmed.ncbi.nlm.nih.gov/38902213/)

- **Se leyó:** resumen
- **Respalda:** Rotación torácica en cuadrupedia: mejora el rango torácico en 2 semanas, igual que un ejercicio de pie.
- **Ejercicios:** `mov_04`

#### dewan2023

Dewan M et al. (2023). Electromyographic analysis of trunk and hip muscles during Yoga poses prescribed for treating chronic low back pain. J Bodyw Mov Ther. PMID 37949547. DOI [10.1016/j.jbmt.2023.06.007](https://doi.org/10.1016/j.jbmt.2023.06.007). [Enlace](https://pubmed.ncbi.nlm.nih.gov/37949547/)

- **Se leyó:** resumen
- **Respalda:** Posturas de yoga, entre ellas gato-camello: activación baja de tronco y cadera.
- **Ejercicios:** `mov_05`

#### umehara2021

Umehara J et al. (2021). Regional differential stretching of the pectoralis major muscle: An ultrasound elastography study. J Biomech. PMID 33894472. DOI [10.1016/j.jbiomech.2021.110416](https://doi.org/10.1016/j.jbiomech.2021.110416). [Enlace](https://pubmed.ncbi.nlm.nih.gov/33894472/)

- **Se leyó:** resumen
- **Respalda:** El pectoral mayor se estira en abducción horizontal; la posición efectiva cambia según la región.
- **Ejercicios:** `mov_10` (variante)

#### satkun2020

Satkunskiene D et al. (2020). Immediate effects of neurodynamic nerve gliding versus static stretching on hamstring neuromechanical properties. Eur J Appl Physiol. PMID 32728819. DOI [10.1007/s00421-020-04422-5](https://doi.org/10.1007/s00421-020-04422-5). [Enlace](https://pubmed.ncbi.nlm.nih.gov/32728819/)

- **Se leyó:** resumen
- **Respalda:** Estiramiento estático de isquiosurales: aumenta la elevación de la pierna recta.
- **Ejercicios:** `mov_07`

#### ingram2025

Ingram LA et al. (2025). Optimising the Dose of Static Stretching to Improve Flexibility: A Systematic Review, Meta-analysis and Multivariate Meta-regression. Sports Med. PMID 39614059. DOI [10.1007/s40279-024-02143-9](https://doi.org/10.1007/s40279-024-02143-9). [Enlace](https://pubmed.ncbi.nlm.nih.gov/39614059/)

- **Se leyó:** resumen
- **Respalda:** Metaanálisis: el estiramiento estático mejora la flexibilidad.
- **Ejercicios:** `mov_07` (variante), `mov_08` (variante)

#### yagi2025

Yagi M et al. (2025). Effects of sleeper and cross-body stretching on posterior shoulder capsule stiffness. J Biomech. PMID 40850150. DOI [10.1016/j.jbiomech.2025.112922](https://doi.org/10.1016/j.jbiomech.2025.112922). [Enlace](https://pubmed.ncbi.nlm.nih.gov/40850150/)

- **Se leyó:** resumen
- **Respalda:** Estiramiento cruzado de hombro: baja la rigidez de la cápsula posterior inferior.
- **Ejercicios:** `mov_11`

#### baldim2024

Baldim I et al. (2024). Electromyographic activity of the ankle and foot during functional exercises and traditional exercises. J Bodyw Mov Ther. PMID 39593687. DOI [10.1016/j.jbmt.2024.05.036](https://doi.org/10.1016/j.jbmt.2024.05.036). [Enlace](https://pubmed.ncbi.nlm.nih.gov/39593687/)

- **Se leyó:** resumen
- **Respalda:** Tobillo y pie: los ejercicios funcionales activan más que los tradicionales con banda.
- **Ejercicios:** `gem_06` (variante)

## Manuales

#### openstax_11_1

OpenStax. Anatomy and Physiology 2e, sección 11.1: Interactions of Skeletal Muscles. [Enlace](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-1-interactions-of-skeletal-muscles-their-fascicle-arrangement-and-their-lever-systems)

- **Se leyó:** texto
- **Respalda:** Define motor primario, sinergista, fijador y antagonista: la base de la separación principal, secundario y estabilizador.
- **Ejercicios:** ninguno en particular; criterio general

#### openstax_11_3

OpenStax. Anatomy and Physiology 2e, sección 11.3: Axial Muscles of the Head, Neck, and Back. [Enlace](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-3-axial-muscles-of-the-head-neck-and-back)

- **Se leyó:** texto
- **Respalda:** Los erectores extienden la columna y controlan flexión, inclinación y rotación; el multífido ayuda a extender e inclinar la zona lumbar.
- **Ejercicios:** `isq_01`, `hiperextensiones`, `cor_03`, `mov_04`, `mov_05`

#### openstax_11_4

OpenStax. Anatomy and Physiology 2e, sección 11.4: Axial Muscles of the Abdominal Wall, and Thorax. [Enlace](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-4-axial-muscles-of-the-abdominal-wall-and-thorax)

- **Se leyó:** texto
- **Respalda:** Recto abdominal, oblicuos y transverso: disposición y acciones de flexión y rotación del tronco; el cuadrado lumbar participa en la estabilización.
- **Ejercicios:** `glut_abd_pausa`, `abs_01`, `abs_02`, `abs_03`, `abs_04`, `abs_05`, `abi_01`, `abi_02`, `abi_03`, `abi_04`, `obl_01`, `obl_02`, `obl_03`, `obl_04`, `cor_01`, `cor_02`, `cor_04`, `plancha-arrastre-mancuerna`, `cor_05`, `cor_06`

#### openstax_11_5

OpenStax. Anatomy and Physiology 2e, sección 11.5: Muscles of the Pectoral Girdle and Upper Limbs. [Enlace](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs)

- **Se leyó:** texto
- **Respalda:** Acciones de pectoral mayor, dorsal ancho, deltoides, manguito rotador, romboides, bíceps, braquial, braquiorradial y tríceps.
- **Ejercicios:** `esp_01`, `esp_02`, `esp_03`, `esp_04`, `esp_05`, `esp_06`, `esp_07`, `pec_01`, `cruces-polea`, `pec_02`, `pec_03`, `pec_04`, `hom_01`, `hom_02`, `hom_03`, `hom_05`, `hom_06`, `tri_01`, `tri_02`, `tri_03`, `tri_04`, `tri_05`, `tri_06`, `bic_01`, `bic_02`, `bic_03`, `bic_04`, `mov_10`, `mov_11`

#### openstax_11_6

OpenStax. Anatomy and Physiology 2e, sección 11.6: Appendicular Muscles of the Pelvic Girdle and Lower Limbs. [Enlace](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs)

- **Se leyó:** texto
- **Respalda:** Acciones de glúteos, tensor de la fascia lata, psoas ilíaco, aductores (el mayor también extiende), cuádriceps, isquiosurales, tríceps sural y tibial anterior.
- **Ejercicios:** `glut_01`, `glut_02`, `glut_03`, `glut_04`, `glut_05`, `glut_06`, `glut_07`, `glut_10`, `glut_reverse_frog`, `isq_03`, `isq_01`, `isq_02`, `isq_04`, `isq_05`, `isq_06`, `isq_08`, `hiperextensiones`, `landmine-rdl`, `cua_01`, `cua_02`, `cua_03`, `cua_04`, `cua_05`, `cua_06`, `cua_07`, `cua_08`, `cua_09`, `abd_01`, `abd_02`, `abd_03`, `abd_04`, `glut_08`, `glut_09`, `glut_patada_lateral`, `glut_abd_pausa`, `adu_01`, `adu_02`, `adu_03`, `adu_04`, `gem_01`, `gem_02`, `gem_03`, `gem_04`, `gem_05`, `gem_06`, `abi_01`, `abi_02`, `abi_04`, `pli_01`, `pli_02`, `pli_03`, `pli_04`, `pli_05`, `pli_06`, `pli_07`, `mov_01`, `mov_02`, `mov_03`, `mov_06`, `mov_07`, `mov_08`, `mov_09`

## ACE y NSCA

#### ace_backsquat

American Council on Exercise. Exercise Library: Back Squat. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/11/back-squat/)

- **Se leyó:** texto
- **Respalda:** Zona objetivo: glúteos/cadera y muslos. Equipo: barra. Dificultad: avanzada.
- **Ejercicios:** `cua_01`

#### ace_birddog

American Council on Exercise. Exercise Library: Bird-dog. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/)

- **Se leyó:** extracto
- **Respalda:** Zona objetivo: abdomen, espalda y glúteos/cadera. Sin equipo. Dificultad: intermedia.
- **Ejercicios:** `cor_03`

#### ace_abs2001

American Council on Exercise (2001). Best & Worst Abdominal Exercises, estudio encargado por ACE. [Enlace](https://www.acefitness.org/getfit/studies/BestWorstAbExercises.pdf)

- **Se leyó:** extracto
- **Respalda:** EMG de 13 ejercicios: el bicycle quedó primero para el abdomen y segundo para los oblicuos.
- **Ejercicios:** `abs_04`

#### ace_zonas_abs

American Council on Exercise (2014). Core Training: Can You Train Upper & Lower Abs Separately? [Enlace](https://www.acefitness.org/continuing-education/prosource/august-2014/4934/can-you-train-upper-and-lower-abs-separately/)

- **Se leyó:** extracto
- **Respalda:** Estudio encargado por ACE: ninguno de los ejercicios superó al crunch tradicional en el recto abdominal.
- **Ejercicios:** `abs_03`

#### ace_triceps

American Council on Exercise. Best Triceps Exercises Identified by ACE Study. [Enlace](https://www.acefitness.org/certifiednewsarticle/3008/ace-study-identifies-best-triceps-exercises/)

- **Se leyó:** extracto
- **Respalda:** EMG de ocho ejercicios de tríceps en mujeres: patada, fondos, extensión sobre la cabeza, polea y extensión acostada activan las cabezas larga y lateral. Advierte por la carga del hombro en los fondos de banco.
- **Ejercicios:** `tri_01`, `tri_02`, `tri_03`, `tri_04` (variante), `tri_05`, `tri_06`

#### ace_biceps

American Council on Exercise (2014). ACE Study Reveals Best Biceps Exercises. [Enlace](https://www.acefitness.org/continuing-education/prosource/august-2014/4933/ace-study-reveals-best-biceps-exercises/)

- **Se leyó:** extracto
- **Respalda:** EMG de ocho curls: el concentrado activó más el bíceps; los demás, incluida la barra EZ, también sirven.
- **Ejercicios:** `bic_01`, `bic_04`

#### ace_russian

American Council on Exercise. Exercise Library: Russian Twist. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/65/russian-twist/)

- **Se leyó:** extracto
- **Respalda:** Zona objetivo: abdomen, glúteos/cadera y muslos. El listado lo asocia a la versión con pelota.
- **Ejercicios:** `obl_01` (variante)

#### ace_mountain

American Council on Exercise. Exercise Library: Mountain Climbers. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/258/mountain-climbers/)

- **Se leyó:** extracto
- **Respalda:** Zona objetivo: abdomen o cuerpo completo (varía según el listado), glúteos/cadera y muslos.
- **Ejercicios:** `abi_01`

#### ace_reverse

American Council on Exercise. Exercise Library: Reverse Crunch. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/76/reverse-crunch/)

- **Se leyó:** extracto
- **Respalda:** Zona objetivo: abdomen.
- **Ejercicios:** `abi_03`

#### ace_renegade

American Council on Exercise. Exercise Library: Renegade Row. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/355/renegade-row/)

- **Se leyó:** extracto
- **Respalda:** Remo en plancha con mancuernas: cuerpo completo, dificultad avanzada. No es igual al arrastre de mancuerna.
- **Ejercicios:** `plancha-arrastre-mancuerna` (variante)

#### ace_farmer

American Council on Exercise. Exercise Library: Farmer's Carry. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/359/farmer-s-carry/)

- **Se leyó:** extracto
- **Respalda:** Cuerpo completo, con mancuernas, dificultad intermedia.
- **Ejercicios:** `cor_05`

#### ace_suitcase

American Council on Exercise. Exercise Library: Suitcase Carry. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/389/suitcase-carry/)

- **Se leyó:** extracto
- **Respalda:** Cuerpo completo, con kettlebell; lista abdomen, oblicuos, trapecio, dorsal, romboides y erectores.
- **Ejercicios:** `cor_06`

#### ace_calf

American Council on Exercise. Exercise Library: Legs - Calves and Shins. [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/body-part/legs-calves-and-shins/)

- **Se leyó:** extracto
- **Respalda:** Clasifica por separado la pantorrilla (gastrocnemio, sóleo) y el tibial anterior, que trabaja con dorsiflexión.
- **Ejercicios:** `gem_02`, `gem_06` (variante)

#### ace_biblioteca

American Council on Exercise. Exercise Library (listado general). [Enlace](https://www.acefitness.org/resources/everyone/exercise-library/)

- **Se leyó:** extracto
- **Respalda:** Gato-vaca: espalda y pecho, principiante. Estiramiento de flexores arrodillado: cadera y muslo.
- **Ejercicios:** `mov_02`, `mov_05`

#### ace_hamstrings

American Council on Exercise (2018). What Is the Best Exercise for the Hamstrings? [Enlace](https://www.acefitness.org/continuing-education/certified/february-2018/6896/ace-sponsored-research-what-is-the-best-exercise-for-the-hamstrings/)

- **Se leyó:** extracto
- **Respalda:** Swing y RDL a un brazo y una pierna activan los isquiosurales de forma parecida al curl femoral acostado.
- **Ejercicios:** `glut_03`

#### ace_rdl

American Council on Exercise (2016). ACE Technique Series: Romanian Deadlift. [Enlace](https://www.acefitness.org/continuing-education/prosource/january-2016/5767/ace-technique-series-romanian-deadlift/)

- **Se leyó:** extracto
- **Respalda:** RDL: erectores, glúteos, isquiosurales y aductores; glúteos e isquiosurales hacen la mayor parte de la extensión.
- **Ejercicios:** `isq_02` (variante), `landmine-rdl` (variante)

#### ace_pigeon

American Council on Exercise. Yoga Poses for Athletes: 5 You Should Be Doing. [Enlace](https://www.acefitness.org/resources/pros/expert-articles/6379/5-yoga-poses-every-athlete-should-be-doing/)

- **Se leyó:** extracto
- **Respalda:** Artículos de ACE sobre yoga describen la paloma como estiramiento de rotadores externos de cadera y piriforme.
- **Ejercicios:** `mov_06`

#### ace_boxjump

American Council on Exercise. Explosive Plyometric Workout for Power & Speed. [Enlace](https://www.acefitness.org/resources/pros/expert-articles/5869/explosive-plyometric-workout/)

- **Se leyó:** extracto
- **Respalda:** Artículos de ACE presentan los saltos al cajón y los saltos laterales como pliometría de piernas con progresión de dificultad.
- **Ejercicios:** `pli_03`

#### nsca_gluteos

NSCA. Personal Training Quarterly 10.4: Program Design Considerations for Optimal Strength and Hypertrophy of the Glute Muscles. [Enlace](https://www.nsca.com/contentassets/f921c5b3fe4142db964a943d3554b324/ptq-10.4.4-program-design-considerations-for-optimal-strength-hypertophy-glute-mucsles.pdf)

- **Se leyó:** extracto
- **Respalda:** Agrupa por patrón: empuje/puente (hip thrust, puente, frog pump), sentadilla/estocada (glúteo y cuádriceps) y bisagra (glúteo e isquiosurales).
- **Ejercicios:** `glut_01`, `glut_04` (variante), `glut_06` (variante), `glut_reverse_frog` (variante)

#### nsca_pallof

NSCA. Personal Training Quarterly 4.2: Core Development Through the Use of Sled Training. [Enlace](https://www.nsca.com/contentassets/79bfa916ec694b10a4ae3bcc79f19476/ptq-4.2.9-core-development-through-the-use-of-sled-training.pdf)

- **Se leyó:** extracto
- **Respalda:** Describe el press Pallof como un movimiento de antirrotación del core.
- **Ejercicios:** `cor_02`

#### nsca_carry

NSCA Coach 7.3: Increase Hip and Trunk Stability with Loaded Carries. [Enlace](https://www.nsca.com/education/articles/nsca-coach/increase-hip-and-trunk-stability-with-loaded-carries/)

- **Se leyó:** extracto
- **Respalda:** El paseo de maleta es la versión unilateral del granjero; exige la musculatura lateral del tronco y los abductores de cadera.
- **Ejercicios:** `cor_06`

#### nsca_plio

NSCA. Personal Training Quarterly 7.3: How to Utilize Contrast Training for Strength, Power, and Performance. [Enlace](https://www.nsca.com/contentassets/b45d7cb117f4488388ccf15097c05e3c/ptq-7.3.8-how-to-utilize-contrast-training-for-strength-power-and-performance.pdf)

- **Se leyó:** extracto
- **Respalda:** Ubica saltos laterales y bounds entre los ejercicios de potencia del tren inferior.
- **Ejercicios:** `pli_04` (variante), `pli_06`
