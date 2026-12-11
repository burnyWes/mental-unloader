import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  createInMemorySoundEffects,
  type RecordingSoundEffects,
} from '../../shared/sound/inMemorySoundEffects'
import { Announcer } from '../../shared/ui/Announcer'
import { PageSlideProvider } from '../../shared/ui/PageSlideProvider'
import { useAnnouncer } from '../../shared/ui/useAnnouncer'
import { accessibilityViolations } from '../../testSupport/accessibility'
import {
  installFakeViewTransitions,
  type FakeViewTransitions,
} from '../../testSupport/fakeViewTransitions'
import {
  createInMemoryOrganizerClient,
  type InMemoryOrganizerClient,
} from '../api/inMemoryOrganizerClient'
import {
  createInMemoryTaskOrderClient,
  type StoringTaskOrderClient,
} from '../api/inMemoryTaskOrderClient'
import {
  calendarDayOf,
  type CalendarDay,
} from '../../shared/domain/calendarDay'
import type { Folder } from '../domain/folder'
import type { List } from '../domain/list'
import { urgentTasksOf } from '../domain/organizer'
import type { Due, Task, UrgencyLead } from '../domain/task'
import type { CustomTaskOrder } from '../domain/taskOrder'
import {
  announced,
  button,
  heading,
  TENTH_OF_OCTOBER_MORNING,
} from './foldersAreaHarness'
import { UrgentArea } from './UrgentArea'
import { useOrganizer } from './useOrganizer'

const familie: Folder = { id: 'stored-1', name: 'Familie' }
const auto: Folder = { id: 'stored-2', name: 'Auto' }

const haushalt: List = {
  id: 'stored-list-1',
  name: 'Haushalt',
  folderId: familie.id,
}
const wartung: List = {
  id: 'stored-list-2',
  name: 'Wartung',
  folderId: auto.id,
}

function deadlineOn(deadline: CalendarDay): Due {
  return { kind: 'deadline', deadline, urgentFrom: 'oneWeek', repetition: null }
}

function task(
  id: string,
  name: string,
  list: List,
  due: Due,
  createdAt: number,
): Task {
  return {
    id,
    listId: list.id,
    name,
    description: '',
    due,
    createdAt,
    completions: [],
  }
}

const muell = task(
  'stored-task-1',
  'Müll rausbringen',
  haushalt,
  { kind: 'urgent', since: '2026-10-01' },
  1,
)
const keller = task(
  'stored-task-2',
  'Keller aufräumen',
  haushalt,
  { kind: 'someday' },
  2,
)
const reifen = task(
  'stored-task-3',
  'Reifen wechseln',
  wartung,
  deadlineOn('2026-10-08'),
  3,
)
const oelwechsel = task(
  'stored-task-4',
  'Ölwechsel',
  wartung,
  deadlineOn('2026-10-15'),
  4,
)
const zahnriemen = task(
  'stored-task-5',
  'Zahnriemen',
  wartung,
  deadlineOn('2026-10-20'),
  5,
)

const TENTH_OF_OCTOBER = calendarDayOf(TENTH_OF_OCTOBER_MORNING)

const ALL_TASKS = [zahnriemen, oelwechsel, keller, reifen, muell]

const MUELL_ROW = 'Müll rausbringen, dringend, Familie, Haushalt'
const REIFEN_ROW = 'Reifen wechseln, überfällig seit 8. Oktober, Auto, Wartung'
const OELWECHSEL_ROW =
  'Ölwechsel, Stichtag 15. Oktober, dringend, Auto, Wartung'

type UrgentAreaHarnessProps = {
  client: InMemoryOrganizerClient
  taskOrderClient: StoringTaskOrderClient
  soundEffects?: RecordingSoundEffects
}

function withSounds(
  soundEffects: RecordingSoundEffects | undefined,
  area: ReactNode,
) {
  if (soundEffects === undefined) return area
  return (
    <PageSlideProvider animations={false} sounds soundEffects={soundEffects}>
      {area}
    </PageSlideProvider>
  )
}

function UrgentAreaHarness({
  client,
  taskOrderClient,
  soundEffects,
}: UrgentAreaHarnessProps) {
  const [organizerClient] = useState(() => client)
  const organizer = useOrganizer(organizerClient)
  const { spokenText, announce } = useAnnouncer()

  return withSounds(
    soundEffects,
    <>
      <UrgentArea
        organizer={organizer}
        urgentTasks={urgentTasksOf(organizer, TENTH_OF_OCTOBER)}
        navigation={
          <nav aria-label="Bereiche">
            <button type="button">Dringend</button>
          </nav>
        }
        announce={announce}
        today={TENTH_OF_OCTOBER}
        now={() => TENTH_OF_OCTOBER_MORNING}
        taskOrderClient={taskOrderClient}
      />
      <Announcer text={spokenText} />
    </>,
  )
}

function renderUrgentArea(
  tasks: readonly Task[] = ALL_TASKS,
  urgentOrder: CustomTaskOrder | null = null,
  soundEffects?: RecordingSoundEffects,
) {
  const client = createInMemoryOrganizerClient({
    folders: [familie, auto],
    lists: [haushalt, wartung],
    tasks,
  })
  const taskOrderClient = createInMemoryTaskOrderClient({}, urgentOrder)
  const rendered = render(
    <UrgentAreaHarness
      client={client}
      taskOrderClient={taskOrderClient}
      soundEffects={soundEffects}
    />,
  )
  return { client, taskOrderClient, container: rendered.container }
}

function rowNames() {
  return screen
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.taskRowName'))
    .map((name) => name?.textContent?.replace(/\s+/g, ' ').trim())
}

function storedTask(client: InMemoryOrganizerClient, id: string) {
  return client.storedTasks().find((each) => each.id === id)
}

async function pressDayDown(times: number) {
  screen.getByRole('spinbutton', { name: 'Tag' }).focus()
  for (let pressed = 0; pressed < times; pressed += 1)
    await userEvent.keyboard('{ArrowDown}')
}

describe('UrgentArea urgent page', () => {
  it('tells that nothing is urgent with the heading focused', () => {
    renderUrgentArea([keller, zahnriemen])

    expect(heading('Dringend')).toHaveFocus()
    expect(screen.getByText('Nichts Dringendes.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Filter' })).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Liste bearbeiten' }),
    ).toBeNull()
    expect(screen.queryByRole('button', { name: 'Aufgabe anlegen' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Zurück/ })).toBeNull()
  })

  it('gathers the urgent tasks of all lists in order, named with their origin', () => {
    renderUrgentArea()

    expect(rowNames().map((name) => name?.replace(/,.*/, ''))).toEqual([
      'Müll rausbringen',
      'Reifen wechseln',
      'Ölwechsel',
    ])
    for (const name of [MUELL_ROW, REIFEN_ROW, OELWECHSEL_ROW])
      expect(button(name)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Keller/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Zahnriemen/ })).toBeNull()
  })

  it('marks an urgent task with a description by an icon behind its name', () => {
    renderUrgentArea([{ ...muell, description: 'Gelbe Tonne auch.' }])

    const row = button(
      'Müll rausbringen, mit Beschreibung, dringend, Familie, Haushalt',
    )
    expect(row.querySelectorAll('.taskRowTitle svg')).toHaveLength(1)
  })

  it('shows the origin as a third line with the arrow hidden from assistive technology', () => {
    renderUrgentArea()

    const origin = button(MUELL_ROW).querySelector('.taskRowOrigin')
    expect(origin?.textContent).toBe('Familie ›, Haushalt')
    expect(screen.getAllByText('›')[0]).toHaveAttribute('aria-hidden', 'true')
  })

  it('opens the overview and returns to the name of the task', async () => {
    renderUrgentArea()

    await userEvent.click(button(MUELL_ROW))
    expect(heading('Müll rausbringen')).toHaveFocus()

    await userEvent.click(button('Zurück'))
    expect(heading('Dringend')).toBeInTheDocument()
    expect(button(MUELL_ROW)).toHaveFocus()
  })

  it('announces the list too when its last open task is completed', async () => {
    renderUrgentArea([muell, reifen])

    await userEvent.click(button('Müll rausbringen erledigen'))
    await userEvent.click(button('Erledigen'))

    expect(announced()).toHaveTextContent(
      'Müll rausbringen erledigt. Liste Haushalt erledigt.',
    )
  })

  it('completes a task, focuses the following row and announces it', async () => {
    const { client } = renderUrgentArea()

    await userEvent.click(button('Müll rausbringen erledigen'))
    await userEvent.click(button('Erledigen'))

    expect(storedTask(client, muell.id)?.completions).toEqual([
      TENTH_OF_OCTOBER_MORNING.getTime(),
    ])
    expect(announced()).toHaveTextContent('Müll rausbringen erledigt.')
    expect(button(REIFEN_ROW)).toHaveFocus()
    expect(screen.queryByRole('button', { name: MUELL_ROW })).toBeNull()
  })

  function weeklyFromThe12th(name: string, urgentFrom: UrgencyLead): Task {
    return task(
      `stored-${name}`,
      name,
      haushalt,
      {
        kind: 'deadline',
        deadline: '2026-10-12',
        urgentFrom,
        repetition: { rhythm: 'weekly', anchorDay: 12 },
      },
      6,
    )
  }

  it('lets a recurring task leave once its next lead lies ahead', async () => {
    const biotonne = weeklyFromThe12th('Biotonne', 'oneWeek')
    const { client } = renderUrgentArea([...ALL_TASKS, biotonne])

    await userEvent.click(button('Biotonne erledigen'))
    expect(
      screen.getByText('Der nächste Stichtag ist der 19. Oktober.'),
    ).toBeInTheDocument()
    await userEvent.click(button('Erledigen'))

    expect(storedTask(client, biotonne.id)?.due).toMatchObject({
      deadline: '2026-10-19',
    })
    expect(button(OELWECHSEL_ROW)).toHaveFocus()
    expect(screen.queryByRole('button', { name: /^Biotonne,/ })).toBeNull()
    expect(announced()).toHaveTextContent(
      'Biotonne erledigt, nächster Stichtag 19. Oktober.',
    )
  })

  it('keeps a recurring task that stays urgent and focuses the row at its place', async () => {
    const pflanzen = weeklyFromThe12th('Pflanzen gießen', 'oneMonth')
    renderUrgentArea([...ALL_TASKS, pflanzen])

    await userEvent.click(button('Pflanzen gießen erledigen'))
    await userEvent.click(button('Erledigen'))

    expect(button(OELWECHSEL_ROW)).toHaveFocus()
    expect(
      button(
        'Pflanzen gießen, Stichtag 19. Oktober, wöchentlich, dringend, Familie, Haushalt',
      ),
    ).toBeInTheDocument()
    expect(rowNames().map((name) => name?.replace(/,.*/, ''))).toEqual([
      'Müll rausbringen',
      'Reifen wechseln',
      'Ölwechsel',
      'Pflanzen gießen',
    ])
  })

  it('returns to the check box when the completion is cancelled', async () => {
    renderUrgentArea()

    await userEvent.click(button('Müll rausbringen erledigen'))
    await userEvent.click(button('Abbrechen'))

    expect(button('Müll rausbringen erledigen')).toHaveFocus()
  })

  it('focuses the new last row after completing the last one', async () => {
    renderUrgentArea()

    await userEvent.click(button('Ölwechsel erledigen'))
    await userEvent.click(button('Erledigen'))

    expect(button(REIFEN_ROW)).toHaveFocus()
  })

  it('focuses the heading after completing the only urgent task', async () => {
    renderUrgentArea([muell, keller])

    await userEvent.click(button('Müll rausbringen erledigen'))
    await userEvent.click(button('Erledigen'))

    expect(heading('Dringend')).toHaveFocus()
    expect(screen.getByText('Nichts Dringendes.')).toBeInTheDocument()
  })

  it('announces a task no longer urgent and focuses the row at its place', async () => {
    renderUrgentArea()
    await userEvent.click(button(MUELL_ROW))
    await userEvent.click(button('Bearbeiten'))

    await userEvent.click(screen.getByRole('radio', { name: 'Irgendwann' }))
    await userEvent.click(button('Speichern'))
    await userEvent.click(button('Zurück'))

    expect(announced()).toHaveTextContent(
      'Müll rausbringen ist nicht mehr dringend.',
    )
    expect(button(REIFEN_ROW)).toHaveFocus()
  })

  it('follows a task still urgent to its new place', async () => {
    renderUrgentArea()
    await userEvent.click(button(OELWECHSEL_ROW))
    await userEvent.click(button('Bearbeiten'))

    await pressDayDown(8)
    await userEvent.click(button('Speichern'))
    await userEvent.click(button('Zurück'))

    const movedRow = 'Ölwechsel, überfällig seit 7. Oktober, Auto, Wartung'
    expect(button(movedRow)).toHaveFocus()
    expect(rowNames()[1]).toMatch(/^Ölwechsel/)
    expect(announced()).not.toHaveTextContent('nicht mehr dringend')
  })

  it('deletes a task and announces it', async () => {
    const { client } = renderUrgentArea()
    await userEvent.click(button(MUELL_ROW))

    await userEvent.click(button('Löschen'))
    await userEvent.click(button('Löschen'))

    expect(storedTask(client, muell.id)).toBeUndefined()
    expect(announced()).toHaveTextContent('Aufgabe Müll rausbringen gelöscht.')
    expect(button(REIFEN_ROW)).toHaveFocus()
  })

  it('stays on the overview of a task moved to another list', async () => {
    renderUrgentArea()
    await userEvent.click(button(MUELL_ROW))
    await userEvent.click(button('Bearbeiten'))

    await userEvent.selectOptions(screen.getByLabelText('Liste'), 'Wartung')
    await userEvent.click(button('Speichern'))

    expect(heading('Müll rausbringen')).toHaveFocus()
    await userEvent.click(button('Zurück'))
    expect(button('Müll rausbringen, dringend, Auto, Wartung')).toHaveFocus()
  })

  it.each([
    ['the task', { tasks: [reifen, oelwechsel] }],
    ['its list', { lists: [wartung] }],
  ])(
    'returns to the urgent page when %s is deleted elsewhere',
    async (_deleted, arriving) => {
      const { client } = renderUrgentArea()
      await userEvent.click(button(MUELL_ROW))

      act(() => client.arrivesFromElsewhere(arriving))

      expect(heading('Dringend')).toHaveFocus()
      expect(announced()).toHaveTextContent(
        'Aufgabe Müll rausbringen wurde gelöscht.',
      )
    },
  )

  it('shows an empty urgent page without accessibility violations', async () => {
    const { container } = renderUrgentArea([keller])

    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('shows urgent, deadline and overdue rows without accessibility violations', async () => {
    const { container } = renderUrgentArea()

    expect(await accessibilityViolations(container)).toEqual([])
  })
})

describe('UrgentArea sorting the urgent tasks', () => {
  const MUELL_SPIN = 'Müll rausbringen, Familie, Haushalt'
  const REIFEN_SPIN = 'Reifen wechseln, Auto, Wartung'
  const OELWECHSEL_SPIN = 'Ölwechsel, Auto, Wartung'
  const OELWECHSEL_FIRST = [oelwechsel.id, muell.id, reifen.id]

  let soundEffects: RecordingSoundEffects

  beforeEach(() => {
    soundEffects = createInMemorySoundEffects()
  })

  function renderSorting(
    tasks: readonly Task[] = ALL_TASKS,
    urgentOrder: CustomTaskOrder | null = null,
  ) {
    return renderUrgentArea(tasks, urgentOrder, soundEffects)
  }

  async function openSorting() {
    await userEvent.click(button('Aufgaben sortieren'))
  }

  function spinButton(name: string) {
    return screen.getByRole('spinbutton', { name })
  }

  function spinButtonNames() {
    return screen
      .getAllByRole('spinbutton')
      .map((each) => each.getAttribute('aria-label'))
  }

  function shownTaskNames() {
    return rowNames().map((name) => name?.replace(/,.*/, ''))
  }

  async function pressOn(element: HTMLElement, key: string) {
    element.focus()
    await userEvent.keyboard(`{${key}}`)
  }

  it('offers no sorting for a single urgent task', () => {
    renderSorting([muell, keller])

    expect(
      screen.queryByRole('button', { name: 'Aufgaben sortieren' }),
    ).toBeNull()
  })

  it('offers sorting from two urgent tasks on', () => {
    renderSorting([muell, reifen])

    expect(button('Aufgaben sortieren')).toBeInTheDocument()
  })

  it('shows each urgent task as a spin button named with its origin', async () => {
    const { container } = renderSorting()

    await openSorting()

    expect(heading('Dringend sortieren')).toHaveFocus()
    expect(spinButtonNames()).toEqual([
      MUELL_SPIN,
      REIFEN_SPIN,
      OELWECHSEL_SPIN,
    ])
    expect(spinButton(REIFEN_SPIN)).toHaveAttribute(
      'aria-valuetext',
      'Position 2 von 3',
    )
    const origin = spinButton(REIFEN_SPIN).querySelector('.taskRowOrigin')
    expect(origin).toHaveTextContent('Auto › Wartung')
    expect(origin).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(button('Zurück')).toBeInTheDocument()
    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('moves a task up, keeps it focused and stores the order on this device only', async () => {
    const { taskOrderClient } = renderSorting()
    await openSorting()

    await pressOn(spinButton(REIFEN_SPIN), 'ArrowUp')

    expect(spinButtonNames()).toEqual([
      REIFEN_SPIN,
      MUELL_SPIN,
      OELWECHSEL_SPIN,
    ])
    expect(spinButton(REIFEN_SPIN)).toHaveFocus()
    expect(spinButton(REIFEN_SPIN)).toHaveAttribute(
      'aria-valuetext',
      'Position 1 von 3',
    )
    expect(soundEffects.played().at(-1)).toBe('arrow')
    expect(taskOrderClient.storedUrgentOrder()).toEqual([
      reifen.id,
      muell.id,
      oelwechsel.id,
    ])
    expect(taskOrderClient.storedOrders()).toEqual({})
  })

  it('refuses to move the first task further up', async () => {
    const { taskOrderClient } = renderSorting()
    await openSorting()

    await pressOn(spinButton(MUELL_SPIN), 'ArrowUp')

    expect(soundEffects.played().at(-1)).toBe('refuse')
    expect(spinButtonNames()[0]).toBe(MUELL_SPIN)
    expect(taskOrderClient.storedUrgentOrder()).toBeNull()
  })

  it('shows the custom order after done, with the heading focused', async () => {
    renderSorting()
    await openSorting()
    await pressOn(spinButton(OELWECHSEL_SPIN), 'ArrowUp')

    await userEvent.click(button('Fertig'))

    expect(soundEffects.played().at(-1)).toBe('confirm')
    expect(heading('Dringend')).toHaveFocus()
    expect(shownTaskNames()).toEqual([
      'Müll rausbringen',
      'Ölwechsel',
      'Reifen wechseln',
    ])
  })

  it('goes back to the urgent page with the heading focused', async () => {
    renderSorting()
    await openSorting()

    await userEvent.click(button('Zurück'))

    expect(heading('Dringend')).toHaveFocus()
  })

  it('shows a custom order stored on this device right away', () => {
    renderSorting(ALL_TASKS, OELWECHSEL_FIRST)

    expect(shownTaskNames()).toEqual([
      'Ölwechsel',
      'Müll rausbringen',
      'Reifen wechseln',
    ])
  })

  it('places a newly urgent task behind its automatic predecessor', () => {
    const { client } = renderSorting(ALL_TASKS, OELWECHSEL_FIRST)
    const urgentKeller: Task = {
      ...keller,
      due: { kind: 'urgent', since: '2026-10-05' },
    }

    act(() =>
      client.arrivesFromElsewhere({
        tasks: [zahnriemen, oelwechsel, urgentKeller, reifen, muell],
      }),
    )

    expect(shownTaskNames()).toEqual([
      'Ölwechsel',
      'Müll rausbringen',
      'Keller aufräumen',
      'Reifen wechseln',
    ])
  })

  it('focuses the row following in the custom order after completing one', async () => {
    renderSorting(ALL_TASKS, OELWECHSEL_FIRST)

    await userEvent.click(button('Müll rausbringen erledigen'))
    await userEvent.click(button('Erledigen'))

    expect(button(REIFEN_ROW)).toHaveFocus()
  })

  it('returns to the check box in the custom order when the completion is cancelled', async () => {
    renderSorting(ALL_TASKS, OELWECHSEL_FIRST)

    await userEvent.click(button('Ölwechsel erledigen'))
    await userEvent.click(button('Abbrechen'))

    expect(button('Ölwechsel erledigen')).toHaveFocus()
  })

  it('resets the order at once and stays sorting', async () => {
    const { taskOrderClient } = renderSorting(ALL_TASKS, OELWECHSEL_FIRST)
    await openSorting()

    await userEvent.click(button('Zurücksetzen'))

    expect(announced()).toHaveTextContent('Reihenfolge zurückgesetzt.')
    expect(soundEffects.played().at(-1)).toBe('confirm')
    expect(spinButtonNames()).toEqual([
      MUELL_SPIN,
      REIFEN_SPIN,
      OELWECHSEL_SPIN,
    ])
    expect(taskOrderClient.storedUrgentOrder()).toBeNull()
    expect(heading('Dringend sortieren')).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Zurücksetzen' })).toBeNull()
  })

  it('offers no reset without a custom order', async () => {
    renderSorting()

    await openSorting()

    expect(screen.queryByRole('button', { name: 'Zurücksetzen' })).toBeNull()
  })

  it('drops the row of a task completed elsewhere and stays sorting', async () => {
    const { client } = renderSorting()
    await openSorting()

    act(() =>
      client.arrivesFromElsewhere({
        tasks: [
          zahnriemen,
          oelwechsel,
          keller,
          { ...reifen, completions: [1] },
          muell,
        ],
      }),
    )

    expect(heading('Dringend sortieren')).toBeInTheDocument()
    expect(spinButtonNames()).toEqual([MUELL_SPIN, OELWECHSEL_SPIN])
  })
})

describe('UrgentArea sliding', () => {
  let viewTransitions: FakeViewTransitions

  beforeEach(() => {
    viewTransitions = installFakeViewTransitions()
  })

  afterEach(() => {
    viewTransitions.uninstall()
  })

  async function slideBy(element: HTMLElement) {
    await userEvent.click(element)
    viewTransitions.finishPendingUpdates()
  }

  it('slides forward into an urgent task and back', async () => {
    renderUrgentArea()

    await slideBy(button(MUELL_ROW))
    await slideBy(button('Zurück'))
    await slideBy(button('Müll rausbringen erledigen'))
    await slideBy(button('Erledigen'))

    expect(heading('Dringend')).toBeInTheDocument()
    expect(viewTransitions.directions()).toEqual([
      'forward',
      'back',
      'forward',
      'back',
    ])
  })
})
