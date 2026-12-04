import { BackIcon } from '../../shared/ui/BackIcon'
import { BottomBar } from '../../shared/ui/BottomBar'
import {
  NameAndDescriptionFields,
  useNameAndDescriptionSave,
} from '../../shared/ui/NameAndDescriptionFields'
import { SaveIcon } from '../../shared/ui/SaveIcon'
import type { ChoreDraft } from './choresAreaPage'

type ChoreFormPageProps = {
  heading: string
  draft: ChoreDraft
  onDraftChange: (draft: ChoreDraft) => void
  onSave: () => void
  onBack: () => void
  announce: (text: string) => void
}

export function ChoreFormPage({
  heading,
  draft,
  onDraftChange,
  onSave,
  onBack,
  announce,
}: ChoreFormPageProps) {
  const form = useNameAndDescriptionSave(onSave, announce)

  return (
    <main className="page">
      <button type="button" className="backButton" onClick={onBack}>
        <BackIcon /> Zurück
      </button>
      <h1>{heading}</h1>
      <NameAndDescriptionFields
        form={form}
        name={draft.name}
        description={draft.description}
        onNameChange={(name) => onDraftChange({ ...draft, name })}
        onDescriptionChange={(description) =>
          onDraftChange({ ...draft, description })
        }
      />
      <BottomBar>
        <button type="button" onClick={form.save}>
          <SaveIcon />
          Speichern
        </button>
      </BottomBar>
    </main>
  )
}
