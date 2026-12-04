import type { CalendarDay } from '../../shared/domain/calendarDay'
import { createDescription } from '../../shared/domain/description'
import { createName } from '../../shared/domain/name'
import { ConfirmationPage } from '../../shared/ui/ConfirmationPage'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import {
  CHORE_DELETION_EXPLANATION,
  choreDeletionHeading,
  EDIT_CHORE_LABEL,
} from '../domain/announcements'
import type { Chore } from '../domain/chore'
import { ChoreFormPage } from './ChoreFormPage'
import { ChorePage } from './ChorePage'
import {
  CHORE_OVERVIEW_STEP,
  type ChoreDraft,
  type ChoreStep,
} from './choresAreaPage'

function draftOf(chore: Chore): ChoreDraft {
  return { name: chore.name, description: chore.description }
}

type ChoreFlowProps = {
  chore: Chore
  step: ChoreStep
  today: CalendarDay
  announce: (text: string) => void
  onStep: (step: ChoreStep) => void
  onBack: () => void
  onMove: (chore: Chore) => void
  onSave: (chore: Chore, name: string, description: string) => void
  onDelete: (chore: Chore) => void
}

export function ChoreFlow({
  chore,
  step,
  today,
  announce,
  onStep,
  onBack,
  onMove,
  onSave,
  onDelete,
}: ChoreFlowProps) {
  const { slideBack, slideForward } = usePageSlide()

  switch (step.kind) {
    case 'overview':
      return (
        <ChorePage
          chore={chore}
          today={today}
          onBack={onBack}
          onMove={() => slideBack(() => onMove(chore), 'confirm')}
          onEdit={() =>
            slideForward(() => onStep({ kind: 'edit', draft: draftOf(chore) }))
          }
          onDelete={() =>
            slideForward(() => onStep({ kind: 'confirmDeletion' }))
          }
        />
      )

    case 'edit':
      return (
        <ChoreFormPage
          heading={EDIT_CHORE_LABEL}
          draft={step.draft}
          onDraftChange={(draft) => onStep({ kind: 'edit', draft })}
          onSave={() => {
            const name = createName(step.draft.name)
            const description = createDescription(step.draft.description)
            slideBack(() => onSave(chore, name, description), 'confirm')
          }}
          onBack={() => slideBack(() => onStep(CHORE_OVERVIEW_STEP))}
          announce={announce}
        />
      )

    case 'confirmDeletion':
      return (
        <ConfirmationPage
          heading={choreDeletionHeading(chore.name)}
          explanation={CHORE_DELETION_EXPLANATION}
          confirmLabel="Löschen"
          onConfirm={() => slideBack(() => onDelete(chore), 'confirm')}
          onCancel={(sound) =>
            slideBack(() => onStep(CHORE_OVERVIEW_STEP), sound)
          }
        />
      )
  }
}
