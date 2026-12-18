// Tarjeta "Hoy" del Inicio. El estado sale de estadoHoy() (utils/weekPlan/inicioPlan.js); onIr({ path, state }) navega.
import { textoSubirHoy } from '../../utils/listosParaSubir'

// La versión corta se elige en el registro (interruptor "Versión corta"); "Mi semana" se ve en el Plan semanal.
const tarjeta = 'mx-4 rounded-2xl border border-app-purple/25 px-3.5 py-3 min-w-0'
const fondo = { backgroundColor: '#1a1625' }
const btn = 'px-4 py-2 rounded-xl bg-app-purple text-white text-sm font-semibold active:opacity-70 transition-opacity shrink-0'
const btn2 = 'flex-1 min-w-0 py-2 rounded-xl border border-app-purple/40 text-app-purple-light text-sm font-medium active:opacity-70 transition-opacity'

function Etiqueta({ children = 'Hoy' }) {
  return <p className="text-[10px] font-semibold uppercase tracking-widest text-app-muted mb-1">{children}</p>
}

function Gimnasio({ e, onIr, boton = 'Empezar', titulo = null }) {
  return (
    <>
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex-1 min-w-0">
          <p className="text-app-text text-sm font-semibold break-words">
            {titulo ?? <>{e.nombre}{e.ejercicios ? <span className="text-app-muted font-normal"> · {e.ejercicios} ejercicios</span> : null}</>}
          </p>
          {e.adaptacion && <p className="text-app-muted text-xs">{e.adaptacion}</p>}
          {e.caminata && <p className="text-app-muted text-xs mt-0.5">+ Caminata al final</p>}
          {e.subirPeso > 0 && <p className="text-app-green-light text-xs mt-0.5">{textoSubirHoy(e.subirPeso)}</p>}
        </div>
        <button type="button" onClick={() => onIr(e.empezar)} className={btn}>{boton}</button>
      </div>
    </>
  )
}

export default function HoyCard({ estado: e, onIr }) {
  if (!e) return null

  if (e.estado === 'sin_plan') {
    return (
      <div className={tarjeta} style={fondo}>
        <Etiqueta>Iniciar plan</Etiqueta>
        <div className="flex items-center gap-3 min-w-0">
          <p className="flex-1 min-w-0 text-app-text text-sm">Contanos tu objetivo y armamos tu semana</p>
          <button type="button" onClick={() => onIr({ path: '/plan/cuestionario', state: { from: '/' } })} className={btn}>Empezar</button>
        </div>
      </div>
    )
  }

  let cuerpo
  switch (e.estado) {
    case 'descanso_sugerido':
      cuerpo = <p className="text-app-text text-sm">Descanso sugerido para recuperarte. No cuenta como sesión pendiente.</p>
      break
    case 'no_disponible':
      cuerpo = <p className="text-app-text text-sm">{e.mensaje}</p>
      break
    case 'armando':
      cuerpo = <p className="text-app-muted text-sm">Armando tu semana…</p>
      break
    case 'gimnasio':
      cuerpo = e.armando
        ? <p className="text-app-muted text-sm">Gimnasio · armando tu rutina…</p>
        : <Gimnasio e={e} onIr={onIr} />
      break
    case 'running':
    case 'clase':
      cuerpo = (
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex-1 min-w-0">
            <p className="text-app-text text-sm font-semibold break-words">{e.titulo}</p>
            {e.meta && <p className="text-app-muted text-xs mt-0.5">{e.meta}</p>}
          </div>
          <button type="button" onClick={() => onIr(e.registrar)} className={btn}>Registrar</button>
        </div>
      )
      break
    case 'extra':
      cuerpo = (
        <>
          <p className="text-app-text text-sm font-semibold">Día extra (opcional)</p>
          <div className="flex gap-2 mt-2">
            {e.gimnasioCorto && <button type="button" onClick={() => onIr(e.gimnasioCorto)} className={btn2}>Gimnasio corto</button>}
            <button type="button" onClick={() => onIr(e.runningSuave)} className={btn2}>Running suave</button>
          </div>
        </>
      )
      break
    case 'listo':
      cuerpo = (
        <>
          <p className="text-app-green-light text-sm font-semibold">¡Listo por hoy! ✓</p>
          {e.proxima && <p className="text-app-muted text-xs mt-0.5 break-words">Próxima: {e.proxima.diaNombre} · {e.proxima.texto}</p>}
        </>
      )
      break
    case 'pendiente':
      cuerpo = (
        <>
          <p className="text-app-muted text-xs mb-1.5">{e.hoy === 'extra' ? 'Hoy es tu día extra (opcional)' : 'Hoy es tu día de descanso'}</p>
          <Gimnasio e={e} onIr={onIr} boton="Hacerla hoy" titulo={<>Te quedó pendiente <span className="text-app-purple-light">{e.nombre}</span> del {e.diaNombre.toLowerCase()}</>} />
        </>
      )
      break
    default:
      cuerpo = <p className="text-app-text text-sm font-semibold">Hoy descansás</p>
  }

  return (
    <div className={tarjeta} style={fondo}>
      <Etiqueta />
      {cuerpo}
    </div>
  )
}
