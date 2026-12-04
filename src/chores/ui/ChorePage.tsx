import type { CalendarDay } from '../../shared/domain/calendarDay'
import { BackIcon } from '../../shared/ui/BackIcon'
import { BottomBar } from '../../shared/ui/BottomBar'
import { DescriptionIcon } from '../../shared/ui/DescriptionIcon'
import { PencilIcon } from '../../shared/ui/PencilIcon'
import { TrashIcon } from '../../shared/ui/TrashIcon'
import { useHeadingFocus } from '../../shared/ui/useHeadingFocus'
import { moveChoreLabel } from '../domain/announcements'
import { hasDescription, type Chore } from '../domain/chore'
import {
  otherPerson,
  PERSON_NAMES,
  personHolding,
  personHoldingFromNextMonday,
} from '../domain/rotation'
import { SwapIcon } from './SwapIcon'

type ChorePageProps = {
  chore: Chore
  today: CalendarDay
  onBack: () => void
  onMove: () => void
  onEdit: () => void
  onDelete: () => void
}

export function ChorePage({
  chore,
  today,
  onBack,
  onMove,
  onEdit,
  onDelete,
}: ChorePageProps) {
  const heading = useHeadingFocus()
  const holder = personHolding(chore.set, today)

  return (
    <main className="page">
      <button type="button" className="backButton" onClick={onBack}>
        <BackIcon /> Zurück
      </button>
      <h1 ref={heading} tabIndex={-1}>
        {chore.name}
      </h1>
      {hasDescription(chore) && (
        <div className="taskDescription">
          <DescriptionIcon />
          <p>{chore.description}</p>
        </div>
      )}
      <dl className="taskFacts">
        <dt>Diese Woche</dt>
        <dd>{PERSON_NAMES[holder]}</dd>
        <dt>Ab Montag</dt>
        <dd>{PERSON_NAMES[personHoldingFromNextMonday(chore.set, today)]}</dd>
      </dl>
      <BottomBar>
        <button
          type="button"
          aria-label={moveChoreLabel(otherPerson(holder))}
          onClick={onMove}
        >
          <SwapIcon />
        </button>
        <button type="button" aria-label="Bearbeiten" onClick={onEdit}>
          <PencilIcon />
        </button>
        <button type="button" aria-label="Löschen" onClick={onDelete}>
          <TrashIcon />
        </button>
      </BottomBar>
    </main>
  )
}
