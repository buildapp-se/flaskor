import { S } from '../strings.ts'
import { Confirm } from './Confirm.tsx'

/** Ett påbörjat formulär från före en omladdning eller ett sidbyte: fortsätt där man var, eller släng det i två tryck. */
export function DraftOffer({ text, onResume, onDiscard }: { text: string; onResume: () => void; onDiscard: () => void }) {
  return (
    <div className="fl-draft" role="status">
      <span className="fl-draft__text">{text}</span>
      <button type="button" className="fl-btn fl-btn--secondary" onClick={onResume}>
        {S.draft.resume}
      </button>
      <Confirm label={S.draft.discard} onConfirm={onDiscard} />
    </div>
  )
}
