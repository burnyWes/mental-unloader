import { useState, type ReactNode } from 'react'
import type { CalendarDay } from '../../shared/domain/calendarDay'
import { createDescription } from '../../shared/domain/description'
import { createName } from '../../shared/domain/name'
import { directionBetween } from '../../shared/ui/pageSlide'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import type { ChorePersonChoiceClient } from '../api/chorePersonChoiceClient'
import {
  choreAddedAnnouncement,
  CREATE_CHORE_LABEL,
} from '../domain/announcements'
import { choreCountsOf, choresOf } from '../domain/chores'
import { PERSONS, setHeldBy, type Person } from '../domain/rotation'
import { ChoreFormPage } from './ChoreFormPage'
import {
  CHORES_HEADING_FOCUS,
  EMPTY_CHORE_DRAFT,
  type ChoresAreaPage,
  type ChoresPageFocus,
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

  function showOverview(focus: ChoresPageFocus = CHORES_HEADING_FOCUS) {
    setPage({ kind: 'overview', focus })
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

  switch (page.kind) {
    case 'create':
      return (
        <ChoreFormPage
          heading={CREATE_CHORE_LABEL}
          draft={page.draft}
          onDraftChange={(draft) => setPage({ kind: 'create', draft })}
          onSave={() => {
            const name = createName(page.draft.name)
            const description = createDescription(page.draft.description)
            slideBack(() => createChore(name, description), 'confirm')
          }}
          onBack={() => slideBack(() => showOverview())}
          announce={announce}
        />
      )

    case 'overview':
      return (
        <ChoresPage
          navigation={navigation}
          person={person}
          counts={choreCountsOf(chores.chores, today)}
          chores={choresOf(chores.chores, person, today)}
          focus={page.focus}
          onChoosePerson={switchPerson}
          onCreateChore={() =>
            slideForward(() =>
              setPage({ kind: 'create', draft: EMPTY_CHORE_DRAFT }),
            )
          }
          onOpenChore={() => {}}
        />
      )
  }
}
