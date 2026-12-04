import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { CalendarDay } from '../../shared/domain/calendarDay'
import { createDescription } from '../../shared/domain/description'
import { createName } from '../../shared/domain/name'
import { directionBetween } from '../../shared/ui/pageSlide'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import type { ChorePersonChoiceClient } from '../api/chorePersonChoiceClient'
import {
  choreAddedAnnouncement,
  choreDeletedAnnouncement,
  choreDeletedElsewhereAnnouncement,
  choreMovedAnnouncement,
  choreSavedAnnouncement,
  CREATE_CHORE_LABEL,
} from '../domain/announcements'
import { otherSet, type Chore } from '../domain/chore'
import { choreCountsOf, choresOf } from '../domain/chores'
import {
  otherPerson,
  PERSONS,
  personHolding,
  setHeldBy,
  type Person,
} from '../domain/rotation'
import { ChoreFormPage } from './ChoreFormPage'
import { ChoreFlow } from './ChoreFlow'
import {
  CHORE_OVERVIEW_STEP,
  CHORES_HEADING_FOCUS,
  EMPTY_CHORE_DRAFT,
  resolveChoresAreaPage,
  withoutRemovedChore,
  type ChoresAreaPage,
  type ChoresPageFocus,
  type ChoreStep,
} from './choresAreaPage'
import { ChoresPage } from './ChoresPage'
import { useChorePersonChoice } from './useChorePersonChoice'
import type { ChoresState } from './useChores'

type ChoresAreaProps = {
  chores: ChoresState
  personChoiceClient: ChorePersonChoiceClient
  navigation: ReactNode
  announce: (text: string) => void
  today: CalendarDay
  now: () => Date
}

export function ChoresArea({
  chores,
  personChoiceClient,
  navigation,
  announce,
  today,
  now,
}: ChoresAreaProps) {
  const { slideBack, slideForward, slideItems } = usePageSlide()
  const { person, choosePerson } = useChorePersonChoice(personChoiceClient)
  const [page, setPage] = useState<ChoresAreaPage>({
    kind: 'overview',
    focus: CHORES_HEADING_FOCUS,
  })
  const { shown, vanished } = resolveChoresAreaPage(page, chores.chores)
  const shownChore = shown.kind === 'chore' ? shown.chore : null
  const lastKnownChoreName = useRef('')

  useEffect(() => {
    if (shownChore !== null) lastKnownChoreName.current = shownChore.name
  }, [shownChore])

  useEffect(() => {
    if (vanished)
      announce(choreDeletedElsewhereAnnouncement(lastKnownChoreName.current))
  }, [vanished, announce])

  function showOverview(focus: ChoresPageFocus = CHORES_HEADING_FOCUS) {
    setPage({ kind: 'overview', focus })
  }

  function showChore(chore: Chore, step: ChoreStep = CHORE_OVERVIEW_STEP) {
    setPage({ kind: 'chore', id: chore.id, step })
  }

  function switchPerson(chosen: Person) {
    const direction = directionBetween(
      PERSONS.indexOf(person),
      PERSONS.indexOf(chosen),
    )
    const action = () => {
      choosePerson(chosen)
      showOverview()
    }
    if (direction === null) action()
    else slideItems(direction, action)
  }

  function createChore(name: string, description: string) {
    const id = chores.addChore({
      name,
      description,
      set: setHeldBy(person, today),
      createdAt: now().getTime(),
    })
    showOverview({ kind: 'arrivingChore', id })
    announce(choreAddedAnnouncement(name, person))
  }

  function saveChore(chore: Chore, name: string, description: string) {
    chores.changeChore(chore.id, { name, description })
    showChore(chore)
    announce(choreSavedAnnouncement(name))
  }

  function showOverviewWithout(chore: Chore) {
    showOverview({
      kind: 'followingChore',
      removedAt: choresOf(chores.chores, person, today).indexOf(chore),
      removedId: chore.id,
      removedFrom: chore.set,
    })
  }

  function deleteChore(chore: Chore) {
    showOverviewWithout(chore)
    chores.removeChore(chore.id)
    announce(choreDeletedAnnouncement(chore.name))
  }

  function moveChore(chore: Chore) {
    const receiver = otherPerson(personHolding(chore.set, today))
    showOverviewWithout(chore)
    chores.moveChore(chore.id, otherSet(chore.set))
    announce(choreMovedAnnouncement(chore.name, receiver))
  }

  switch (shown.kind) {
    case 'create':
      return (
        <ChoreFormPage
          heading={CREATE_CHORE_LABEL}
          draft={shown.draft}
          onDraftChange={(draft) => setPage({ kind: 'create', draft })}
          onSave={() => {
            const name = createName(shown.draft.name)
            const description = createDescription(shown.draft.description)
            slideBack(() => createChore(name, description), 'confirm')
          }}
          onBack={() => slideBack(() => showOverview())}
          announce={announce}
        />
      )

    case 'chore':
      return (
        <ChoreFlow
          chore={shown.chore}
          step={shown.step}
          today={today}
          announce={announce}
          onStep={(step) => showChore(shown.chore, step)}
          onBack={() =>
            slideBack(() =>
              showOverview({ kind: 'returningChore', id: shown.chore.id }),
            )
          }
          onMove={moveChore}
          onSave={saveChore}
          onDelete={deleteChore}
        />
      )

    case 'overview': {
      const shownChores = withoutRemovedChore(
        choresOf(chores.chores, person, today),
        shown.focus,
      )
      return (
        <ChoresPage
          navigation={navigation}
          person={person}
          counts={{
            ...choreCountsOf(chores.chores, today),
            [person]: shownChores.length,
          }}
          chores={shownChores}
          focus={shown.focus}
          onChoosePerson={switchPerson}
          onCreateChore={() =>
            slideForward(() =>
              setPage({ kind: 'create', draft: EMPTY_CHORE_DRAFT }),
            )
          }
          onOpenChore={(chore) => slideForward(() => showChore(chore))}
        />
      )
    }
  }
}
