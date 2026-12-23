import { expect, it, vi } from 'vitest'
import { Confirm } from './Confirm.tsx'

let armed = false
vi.mock('react', () => ({ useState: () => [armed, (v: boolean) => (armed = v)] }))

it('tar bort först vid andra trycket, och glömmer frågan när fokus lämnar knappen', () => {
  const onConfirm = vi.fn()
  const button = () => Confirm({ label: 'Släng dem', onConfirm }).props as { onClick(): void; onBlur(): void; children: string }
  button().onClick()
  expect(onConfirm).not.toHaveBeenCalled()
  expect(button().children).toBe('Säkert? Tryck igen')
  button().onBlur()
  button().onClick()
  expect(onConfirm).not.toHaveBeenCalled()
  button().onClick()
  expect(onConfirm).toHaveBeenCalledOnce()
})
