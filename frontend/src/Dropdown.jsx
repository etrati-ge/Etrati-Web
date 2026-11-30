import { useEffect, useRef } from 'react'
import { Chevron } from './icons.jsx'

// A filter menu: closes on an outside click or Escape, and Escape hands focus back to its button.
export default function Dropdown({ label, ariaLabel, isSet, open, onOpenChange, wide = false, className = '', children }) {
  const root = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e) => {
      if (!root.current.contains(e.target)) onOpenChange(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onOpenChange(false)
        trigger.current.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onOpenChange])

  return (
    <div className={`dropdown ${className}`} ref={root}>
      <button ref={trigger} type="button" className={`dropdown-trigger${isSet ? ' is-set' : ''}`}
        aria-label={ariaLabel} aria-expanded={open} onClick={() => onOpenChange(!open)}>
        {typeof label === 'string' ? <span>{label}</span> : label}
        <Chevron />
      </button>
      {open && <div className={`dropdown-menu${wide ? ' is-wide' : ''}`}>{children}</div>}
    </div>
  )
}

export function Option({ label, count, selected, disabled, onPick }) {
  return (
    <button type="button" className="option" aria-pressed={selected} disabled={disabled} onClick={onPick}>
      <span>{label}</span>
      {count !== undefined && <span className="option-count">{count}</span>}
    </button>
  )
}
