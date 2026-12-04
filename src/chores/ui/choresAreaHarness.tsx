import { render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { SoundEffects } from '../../shared/sound/soundEffects'
import { Announcer } from '../../shared/ui/Announcer'
import { PageSlideProvider } from '../../shared/ui/PageSlideProvider'
import { useAnnouncer } from '../../shared/ui/useAnnouncer'
import { useToday } from '../../shared/ui/useToday'
import type { ChorePersonChoiceClient } from '../api/chorePersonChoiceClient'
import {
  createInMemoryChoreClient,
  type InMemoryChoreClient,
} from '../api/inMemoryChoreClient'
import {
  createInMemoryChorePersonChoiceClient,
  type StoringChorePersonChoiceClient,
} from '../api/inMemoryChorePersonChoiceClient'
import type { Chore, ChoreSet } from '../domain/chore'
import type { Person } from '../domain/rotation'
import { ChoresArea } from './ChoresArea'
import { useChores } from './useChores'

export const WEDNESDAY_OF_THE_REFERENCE_WEEK = new Date(2026, 11, 2, 9, 0)

export function storedChore(
  id: string,
  name: string,
  set: ChoreSet,
  description = '',
): Chore {
  return { id, name, description, set, createdAt: 1 }
}

type HarnessProps = {
  client: InMemoryChoreClient
  personChoiceClient: ChorePersonChoiceClient
  now: () => Date
  soundEffects?: SoundEffects
}

function ChoresAreaHarness({
  client,
  personChoiceClient,
  now,
  soundEffects,
}: HarnessProps) {
  const [choreClient] = useState(() => client)
  const chores = useChores(choreClient)
  const today = useToday(now)
  const { spokenText, announce } = useAnnouncer()

  const area = (
    <ChoresArea
      chores={chores}
      personChoiceClient={personChoiceClient}
      navigation={
        <nav aria-label="Bereiche">
          <button type="button">Alltag</button>
        </nav>
      }
      announce={announce}
      today={today}
      now={now}
    />
  )

  return (
    <>
      {soundEffects === undefined ? (
        area
      ) : (
        <PageSlideProvider animations sounds soundEffects={soundEffects}>
          {area}
        </PageSlideProvider>
      )}
      <Announcer text={spokenText} />
    </>
  )
}

export type ChoresAreaSetup = {
  chores?: readonly Chore[]
  person?: Person
  now?: () => Date
  soundEffects?: SoundEffects
}

export function renderChoresArea({
  chores = [],
  person = 'benny',
  now = () => WEDNESDAY_OF_THE_REFERENCE_WEEK,
  soundEffects,
}: ChoresAreaSetup = {}): {
  client: InMemoryChoreClient
  personChoiceClient: StoringChorePersonChoiceClient
  container: HTMLElement
} {
  const client = createInMemoryChoreClient(chores)
  const personChoiceClient = createInMemoryChorePersonChoiceClient(person)
  const rendered = render(
    <ChoresAreaHarness
      client={client}
      personChoiceClient={personChoiceClient}
      now={now}
      soundEffects={soundEffects}
    />,
  )
  return { client, personChoiceClient, container: rendered.container }
}

export function heading(name: string) {
  return screen.getByRole('heading', { level: 1, name })
}

export function button(name: string | RegExp) {
  return screen.getByRole('button', { name })
}

export function personFilter(name: string) {
  return screen.getByRole('button', { name: new RegExp(`^${name} \\(`) })
}

export function choreNames(): readonly string[] {
  return screen.queryAllByRole('listitem').map((item) => item.textContent ?? '')
}

export function announced() {
  return screen.getByRole('status')
}
