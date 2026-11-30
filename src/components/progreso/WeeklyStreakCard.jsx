import FlipCard from '../ui/FlipCard'
import { formatStreakRange, formatWeeks } from '../../utils/streakView'

const PURPLE = '#9B7FD4'
const CARD_BG = '#1a1625'

// Tarjeta "Racha semanal" de Inicio (Progreso muestra la "Racha semanal 3+" dentro del bloque Constancia).
//   Frente: semanas seguidas de la racha en curso (computeStreak) y su relación con el récord.
//   Dorso (al tocarla): las mejores rachas y el total histórico de semanas con 3+ días.
// current / record: computeStreak() · ranking: las 3 primeras de rankStreaks() ·
// total: computeWeeklyStreak3Plus().total.
export default function WeeklyStreakCard({ current, record, ranking, total, height = '108px' }) {
  const face = 'w-full h-full rounded-2xl border border-white/[0.06] flex flex-col'

  const recordLine = current === 0 ? 'Esta semana podés empezar una nueva'
    : current === record ? '¡Es tu récord!'
    : `Récord: ${record}`

  const front = (
    <div className={`${face} py-2 px-2.5 items-center justify-center`} style={{ backgroundColor: CARD_BG }}>
      <span className="text-[9px] text-app-muted leading-none">Racha semanal</span>
      <span className="text-4xl font-bold leading-none flex items-center gap-1.5 mt-2" style={{ color: PURPLE }}>
        <span className="text-3xl">🔥</span>{current}
      </span>
      <p className="text-[10px] text-app-muted text-center mt-1.5 leading-tight [text-wrap:balance]">
        {current === 1 ? 'semana seguida' : 'semanas seguidas'} con 3+ días
      </p>
      <p className="text-[10px] font-medium text-center mt-1.5 leading-tight" style={{ color: PURPLE }}>{recordLine}</p>
    </div>
  )

  const back = (
    <div className={`${face} px-2.5 py-1.5`} style={{ backgroundColor: CARD_BG }}>
      <span className="text-[9px] text-app-muted leading-none">Tus mejores rachas</span>
      {!ranking.length ? (
        <p className="text-[11px] text-app-muted text-center my-auto leading-snug">
          Todavía no tenés rachas. Entrená 3 días en una semana para empezar la primera.
        </p>
      ) : (
        <>
          <ul className="flex-1 flex flex-col justify-center gap-1">
            {ranking.map(r => (
              <li key={r.inicio} className="text-[10px] leading-tight text-app-text">
                <span className="font-bold" style={{ color: PURPLE }}>{formatWeeks(r.semanas)}</span>
                {' · '}<span className="whitespace-nowrap">{formatStreakRange(r.inicio, r.fin)}</span>
                {r.enCurso && (
                  <span className="ml-1 inline-block rounded-full bg-app-purple/25 text-app-purple-light text-[8px] px-1.5 py-px align-middle whitespace-nowrap">
                    en curso
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="text-[9px] text-app-muted leading-tight border-t border-white/10 pt-1">
            {formatWeeks(total)} con 3+ días en total
          </p>
        </>
      )}
    </div>
  )

  return (
    <FlipCard
      height={height}
      flipLabel="Ver tus mejores rachas"
      unflipLabel="Volver a la racha semanal"
      front={front}
      back={back}
    />
  )
}
