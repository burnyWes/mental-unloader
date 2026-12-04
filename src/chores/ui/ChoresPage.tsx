import type { ReactNode } from 'react'
import { PlusIcon } from '../../shared/ui/PlusIcon'
import { useFocusAfterRemoval } from '../../shared/ui/useFocusAfterRemoval'
import { useFocusOnArrival } from '../../shared/ui/useFocusOnArrival'
import { useHeadingFocus } from '../../shared/ui/useHeadingFocus'
import {
  CHORES_AREA_NAME,
  CREATE_CHORE_LABEL,
  noChoresText,
} from '../domain/announcements'
import type { Chore, ChoreId } from '../domain/chore'
import type { Person } from '../domain/rotation'
import { ChoreButton } from './ChoreButton'
import { awaitedChore, type ChoresPageFocus } from './choresAreaPage'
import { PersonFilterButtons } from './PersonFilterButtons'

type ChoresPageProps = {
  navigation: ReactNode
  person: Person
  counts: Record<Person, number>
  chores: readonly Chore[]
  focus: ChoresPageFocus
  onChoosePerson: (person: Person) => void
  onCreateChore: () => void
  onOpenChore: (chore: Chore) => void
}

export function ChoresPage({
  navigation,
  person,
  counts,
  chores,
  focus,
  onChoosePerson,
  onCreateChore,
  onOpenChore,
}: ChoresPageProps) {
  const heading = useHeadingFocus()
  const { keepRow } = useFocusAfterRemoval(
    chores.map((chore) => chore.id),
    heading,
    focus.kind === 'followingChore' ? focus.removedAt : null,
  )
  const { keepArrival } = useFocusOnArrival<ChoreId>(
    awaitedChore(focus),
    heading,
  )

  function keepChoreButton(id: ChoreId) {
    const keepForRemoval = keepRow(id)
    const keepForArrival = keepArrival(id)
    return (button: HTMLButtonElement | null) => {
      keepForRemoval(button)
      keepForArrival(button)
    }
  }

  return (
    <>
      {navigation}
      <main className="page pageBelowNavigation">
        <div className="pageHeader">
          <h1 ref={heading} tabIndex={-1}>
            {CHORES_AREA_NAME}
          </h1>
          <button
            type="button"
            className="headerButton"
            aria-label={CREATE_CHORE_LABEL}
            onClick={onCreateChore}
          >
            <PlusIcon />
          </button>
        </div>
        <PersonFilterButtons
          chosen={person}
          counts={counts}
          onChoose={onChoosePerson}
        />
        <div className="filteredItems">
          {chores.length === 0 ? (
            <p>{noChoresText(person)}</p>
          ) : (
            <ul className="folderList">
              {chores.map((chore) => (
                <li key={chore.id}>
                  <ChoreButton
                    chore={chore}
                    onOpen={onOpenChore}
                    ref={keepChoreButton(chore.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  )
}
