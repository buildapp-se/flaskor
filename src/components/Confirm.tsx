import { useState } from 'react'
import { S } from '../strings.ts'

/** En borttagning som inte går att ångra: första trycket frågar, andra gör det. Samma sätt som Ta bort flaskan. */
export function Confirm({ label, onConfirm, className = '' }: { label: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false)
  return (
    <button
      type="button"
      className={`fl-textbtn ${className}`}
      onClick={() => {
        setArmed(!armed)
        if (armed) onConfirm()
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? S.confirm : label}
    </button>
  )
}
