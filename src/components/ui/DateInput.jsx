import { useRef } from 'react'

// Campo de fecha ('YYYY-MM-DD') que se ve igual en iOS que el resto de los campos. Los estilos nativos para
// Safari (appearance none, ancho 100 %, min-width 0, texto centrado) están en index.css → input[type="date"].
//
// - Arranca vacío y muestra `placeholder` (iOS no muestra el placeholder nativo de un date).
// - Si está vacío, al enfocarlo se precarga `openAt` para que el selector abra en una fecha razonable y no en hoy;
//   si la persona lo cierra sin cambiar nada, vuelve a quedar vacío. Esos cambios llegan con { prefill: true }
//   para que quien lo usa no los cuente como "la persona eligió una fecha" (y no muestre errores todavía).
export default function DateInput({ value, onChange, openAt, placeholder = 'Elegí tu fecha', min, max, className = '', style, onKeyDown, ariaLabel }) {
  const prefilled = useRef(false)

  const handleFocus = () => {
    if (!value && openAt) {
      prefilled.current = true
      onChange(openAt, { prefill: true })
    }
  }

  const handleBlur = () => {
    if (prefilled.current) {
      prefilled.current = false
      onChange('', { prefill: true })
    }
  }

  const handleChange = (e) => {
    prefilled.current = false
    onChange(e.target.value, { prefill: false })
  }

  return (
    <div className="relative w-full min-w-0">
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        aria-label={ariaLabel}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChange={handleChange}
        onKeyDown={onKeyDown}
        className={`w-full ${value ? '' : 'text-transparent'} ${className}`}
        style={{ colorScheme: 'dark', ...style }}
      />
      {!value && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-app-muted/60 text-sm">
          {placeholder}
        </span>
      )}
    </div>
  )
}
