import type { ReactNode } from 'react'
import { BackIcon } from '../../shared/ui/BackIcon'
import { BottomBar } from '../../shared/ui/BottomBar'
import {
  NameAndDescriptionFields,
  useNameAndDescriptionSave,
} from '../../shared/ui/NameAndDescriptionFields'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import { SaveIcon } from '../../shared/ui/SaveIcon'
import type { DueKind } from '../domain/task'
import { CalendarIcon } from './CalendarIcon'
import { CoffeeIcon } from './CoffeeIcon'
import { DeadlineStepper } from './DeadlineStepper'
import { FlameIcon } from './FlameIcon'
import type { TaskDraft } from './foldersAreaPage'
import { RepeatFields } from './RepeatFields'
import { UrgencyLeadSelect } from './UrgencyLeadSelect'

const DUE_CHOICES: readonly {
  kind: DueKind
  label: string
  icon: ReactNode
}[] = [
  { kind: 'urgent', label: 'Dringend', icon: <FlameIcon /> },
  { kind: 'deadline', label: 'Stichtag', icon: <CalendarIcon /> },
  { kind: 'someday', label: 'Irgendwann', icon: <CoffeeIcon /> },
]

type TaskFormPageProps = {
  heading: string
  draft: TaskDraft
  onDraftChange: (draft: TaskDraft) => void
  onSave: () => void
  onBack: () => void
  announce: (text: string) => void
  children?: ReactNode
}

export function TaskFormPage({
  heading,
  draft,
  onDraftChange,
  onSave,
  onBack,
  announce,
  children,
}: TaskFormPageProps) {
  const { playSound } = usePageSlide()
  const form = useNameAndDescriptionSave(onSave, announce)

  function change(changes: Partial<TaskDraft>) {
    onDraftChange({ ...draft, ...changes })
  }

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
        onNameChange={(name) => change({ name })}
        onDescriptionChange={(description) => change({ description })}
      />
      <fieldset className="field dueChoice">
        <legend>Fälligkeit</legend>
        {DUE_CHOICES.map((choice) => (
          <label key={choice.kind}>
            {choice.icon}
            <span className="dueChoiceLabel">{choice.label}</span>
            <input
              type="radio"
              name="due"
              className="checkboxLook"
              value={choice.kind}
              checked={draft.dueKind === choice.kind}
              onChange={() => {
                playSound('activate')
                change({ dueKind: choice.kind })
              }}
            />
          </label>
        ))}
      </fieldset>
      {draft.dueKind === 'deadline' && (
        <>
          <DeadlineStepper
            deadline={draft.deadline}
            onChange={(deadline) => change({ deadline })}
          />
          <UrgencyLeadSelect
            urgentFrom={draft.urgentFrom}
            onChange={(urgentFrom) => change({ urgentFrom })}
          />
          <RepeatFields
            repeats={draft.repeats}
            rhythm={draft.rhythm}
            onRepeatsChange={(repeats) => change({ repeats })}
            onRhythmChange={(rhythm) => change({ rhythm })}
          />
        </>
      )}
      {children}
      <BottomBar>
        <button type="button" onClick={form.save}>
          <SaveIcon />
          Speichern
        </button>
      </BottomBar>
    </main>
  )
}
