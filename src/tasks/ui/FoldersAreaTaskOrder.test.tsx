import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createInMemorySoundEffects,
  type RecordingSoundEffects,
} from '../../shared/sound/inMemorySoundEffects'
import { accessibilityViolations } from '../../testSupport/accessibility'
import {
  createInMemoryTaskOrderClient,
  type StoringTaskOrderClient,
} from '../api/inMemoryTaskOrderClient'
import type { TaskOrders } from '../api/taskOrderClient'
import type { Folder } from '../domain/folder'
import type { List } from '../domain/list'
import type { Task } from '../domain/task'
import {
  announced,
  button,
  buttonNamedFirst,
  filterButtonNamed,
  heading,
  openFolder,
  openList,
  renderFoldersArea,
} from './foldersAreaHarness'

const familie: Folder = { id: 'stored-1', name: 'Familie' }

const haushalt: List = {
  id: 'list-1',
  name: 'Haushalt',
  folderId: familie.id,
}

function task(
  id: string,
  name: string,
  createdAt: number,
  completions: readonly number[] = [],
): Task {
  return {
    id,
    listId: haushalt.id,
    name,
    description: '',
    due: { kind: 'someday' },
    createdAt,
    completions,
  }
}

const muell = task('task-muell', 'Müll rausbringen', 1)
const reifen = task('task-reifen', 'Reifen wechseln', 2)
const keller = task('task-keller', 'Keller aufräumen', 3)
const fenster = task('task-fenster', 'Fenster putzen', 4, [5])

const KELLER_FIRST: TaskOrders = {
  [haushalt.id]: [keller.id, muell.id, reifen.id],
}

let soundEffects: RecordingSoundEffects

beforeEach(() => {
  soundEffects = createInMemorySoundEffects()
})

function renderHousehold(
  tasks: readonly Task[] = [muell, reifen, keller],
  orders: TaskOrders = {},
) {
  const taskOrderClient: StoringTaskOrderClient =
    createInMemoryTaskOrderClient(orders)
  return renderFoldersArea(
    [familie],
    [haushalt],
    tasks,
    { soundEffects, animations: false },
    taskOrderClient,
  )
}

function shownTaskNames(): readonly string[] {
  return screen
    .getAllByRole('listitem')
    .map((item) => within(item).getAllByRole('button')[0].textContent ?? '')
}

function startingWith(...names: string[]) {
  return names.map((name) => expect.stringMatching(new RegExp(`^${name}`)))
}

function spinButton(name: string) {
  return screen.getByRole('spinbutton', { name })
}

function spinButtonNames(): readonly string[] {
  return screen
    .getAllByRole('spinbutton')
    .map((each) => each.getAttribute('aria-label') ?? '')
}

function stepButtonOf(name: string, arrow: '▲' | '▼') {
  const row = spinButton(name).closest('li') as HTMLElement
  return within(row).getByText(arrow)
}

async function openSorting() {
  await openList('Familie', 'Haushalt')
  await userEvent.click(button('Aufgaben sortieren'))
}

async function pressOn(element: HTMLElement, key: string) {
  element.focus()
  await userEvent.keyboard(`{${key}}`)
}

describe('FoldersArea sorting the tasks of a list', () => {
  it('offers no sorting for a single open task', async () => {
    renderHousehold([muell, fenster])

    await openList('Familie', 'Haushalt')

    expect(
      screen.queryByRole('button', { name: 'Aufgaben sortieren' }),
    ).not.toBeInTheDocument()
  })

  it('offers sorting from two open tasks on', async () => {
    renderHousehold([muell, reifen])

    await openList('Familie', 'Haushalt')

    expect(button('Aufgaben sortieren')).toBeInTheDocument()
  })

  it('offers no sorting among the completed tasks', async () => {
    renderHousehold([muell, reifen, fenster])
    await openList('Familie', 'Haushalt')

    await userEvent.click(filterButtonNamed('erledigt'))

    expect(
      screen.queryByRole('button', { name: 'Aufgaben sortieren' }),
    ).not.toBeInTheDocument()
  })

  it('shows each open task as a spin button with its position', async () => {
    const { container } = renderHousehold()

    await openSorting()

    expect(heading('Haushalt sortieren')).toHaveFocus()
    expect(spinButtonNames()).toEqual([
      'Müll rausbringen',
      'Reifen wechseln',
      'Keller aufräumen',
    ])
    expect(spinButton('Reifen wechseln')).toHaveAttribute(
      'aria-valuetext',
      'Position 2 von 3',
    )
    expect(spinButton('Reifen wechseln')).toHaveAttribute('aria-valuenow', '2')
    expect(spinButton('Reifen wechseln')).toHaveAttribute('aria-valuemin', '1')
    expect(spinButton('Reifen wechseln')).toHaveAttribute('aria-valuemax', '3')
    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('moves a task up on arrow up, keeps it focused and remembers the order', async () => {
    const { taskOrderClient } = renderHousehold()
    await openSorting()

    await pressOn(spinButton('Reifen wechseln'), 'ArrowUp')

    expect(spinButtonNames()).toEqual([
      'Reifen wechseln',
      'Müll rausbringen',
      'Keller aufräumen',
    ])
    expect(spinButton('Reifen wechseln')).toHaveFocus()
    expect(spinButton('Reifen wechseln')).toHaveAttribute(
      'aria-valuetext',
      'Position 1 von 3',
    )
    expect(soundEffects.played().at(-1)).toBe('arrow')
    expect(taskOrderClient.storedOrders()).toEqual({
      [haushalt.id]: [reifen.id, muell.id, keller.id],
    })
  })

  it('moves a task down on arrow down', async () => {
    const { taskOrderClient } = renderHousehold()
    await openSorting()

    await pressOn(spinButton('Müll rausbringen'), 'ArrowDown')

    expect(spinButton('Müll rausbringen')).toHaveFocus()
    expect(taskOrderClient.storedOrders()).toEqual({
      [haushalt.id]: [reifen.id, muell.id, keller.id],
    })
  })

  it('refuses to move the first task further up, also when asked twice', async () => {
    const { taskOrderClient } = renderHousehold()
    await openSorting()
    const first = spinButton('Müll rausbringen')

    await pressOn(first, 'ArrowUp')
    await userEvent.keyboard('{ArrowUp}')

    expect(spinButtonNames()).toEqual([
      'Müll rausbringen',
      'Reifen wechseln',
      'Keller aufräumen',
    ])
    expect(soundEffects.played().slice(-2)).toEqual(['refuse', 'refuse'])
    expect(taskOrderClient.storedOrders()).toEqual({})
  })

  it('refuses to move the last task further down', async () => {
    renderHousehold()
    await openSorting()

    await pressOn(spinButton('Keller aufräumen'), 'ArrowDown')

    expect(soundEffects.played().at(-1)).toBe('refuse')
  })

  it('moves tasks with the arrow buttons as well', async () => {
    renderHousehold()
    await openSorting()

    await userEvent.click(stepButtonOf('Keller aufräumen', '▲'))
    await userEvent.click(stepButtonOf('Müll rausbringen', '▼'))

    expect(spinButtonNames()).toEqual([
      'Keller aufräumen',
      'Müll rausbringen',
      'Reifen wechseln',
    ])
    expect(spinButton('Müll rausbringen')).toHaveFocus()
  })

  it('shows the custom order in the list after done, with the heading focused', async () => {
    renderHousehold()
    await openSorting()
    await pressOn(spinButton('Keller aufräumen'), 'ArrowUp')

    await userEvent.click(button('Fertig'))

    expect(heading('Haushalt')).toHaveFocus()
    expect(shownTaskNames()).toEqual(
      startingWith('Müll rausbringen', 'Keller aufräumen', 'Reifen wechseln'),
    )
  })

  it('goes back to the list with the heading focused', async () => {
    renderHousehold()
    await openSorting()

    await userEvent.click(button('Zurück'))

    expect(heading('Haushalt')).toHaveFocus()
  })

  it('shows a custom order stored on this device right away', async () => {
    renderHousehold(undefined, KELLER_FIRST)

    await openList('Familie', 'Haushalt')

    expect(shownTaskNames()).toEqual(
      startingWith('Keller aufräumen', 'Müll rausbringen', 'Reifen wechseln'),
    )
  })

  it('places a created task right behind its automatic predecessor', async () => {
    renderHousehold(undefined, KELLER_FIRST)
    await openList('Familie', 'Haushalt')
    await userEvent.click(button('Aufgabe anlegen'))
    await userEvent.type(screen.getByLabelText('Name'), 'Fenster putzen')

    await userEvent.click(button('Speichern'))

    expect(shownTaskNames()).toEqual(
      startingWith(
        'Keller aufräumen',
        'Fenster putzen',
        'Müll rausbringen',
        'Reifen wechseln',
      ),
    )
  })

  it('focuses the task following in the custom order after completing one', async () => {
    renderHousehold(undefined, KELLER_FIRST)
    await openList('Familie', 'Haushalt')

    await userEvent.click(button('Keller aufräumen erledigen'))
    await userEvent.click(button('Erledigen'))

    expect(buttonNamedFirst('Müll rausbringen')).toHaveFocus()
  })

  it('shows the folder when the list is deleted elsewhere while sorting', async () => {
    const { client } = renderHousehold()
    await openSorting()

    act(() => client.arrivesFromElsewhere({ lists: [], tasks: [] }))

    expect(heading('Familie')).toBeInTheDocument()
    expect(announced()).toHaveTextContent('Liste Haushalt wurde gelöscht.')
  })
})

describe('FoldersArea resetting the custom task order', () => {
  async function editList() {
    await openList('Familie', 'Haushalt')
    await userEvent.click(button('Liste bearbeiten'))
  }

  function resetButton() {
    return screen.queryByRole('button', { name: 'Zurücksetzen' })
  }

  it('offers no reset without a custom order', async () => {
    renderHousehold()

    await openSorting()

    expect(resetButton()).not.toBeInTheDocument()
  })

  it('offers the reset after the first step', async () => {
    renderHousehold()
    await openSorting()

    await pressOn(spinButton('Reifen wechseln'), 'ArrowUp')

    expect(resetButton()).toBeInTheDocument()
  })

  it('offers the reset accessibly while a custom order exists', async () => {
    const { container } = renderHousehold(undefined, KELLER_FIRST)

    await openSorting()

    expect(button('Zurücksetzen')).toBeInTheDocument()
    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('resets the order at once and stays sorting', async () => {
    const { taskOrderClient } = renderHousehold(undefined, KELLER_FIRST)
    await openSorting()

    await userEvent.click(button('Zurücksetzen'))

    expect(taskOrderClient.storedOrders()).toEqual({})
    expect(spinButtonNames()).toEqual([
      'Müll rausbringen',
      'Reifen wechseln',
      'Keller aufräumen',
    ])
    expect(announced()).toHaveTextContent('Reihenfolge zurückgesetzt.')
    expect(soundEffects.played().at(-1)).toBe('confirm')
    expect(resetButton()).not.toBeInTheDocument()
    expect(heading('Haushalt sortieren')).toHaveFocus()
  })

  it('shows the automatic order again after the reset', async () => {
    renderHousehold(undefined, KELLER_FIRST)
    await openSorting()
    await userEvent.click(button('Zurücksetzen'))

    await userEvent.click(button('Fertig'))

    expect(shownTaskNames()).toEqual(
      startingWith('Müll rausbringen', 'Reifen wechseln', 'Keller aufräumen'),
    )
  })

  it('offers no reset when editing the list, even with a custom order', async () => {
    renderHousehold(undefined, KELLER_FIRST)

    await editList()

    expect(
      screen.queryByRole('button', { name: /zurücksetzen/i }),
    ).not.toBeInTheDocument()
  })

  it('forgets the order of a deleted list', async () => {
    const { taskOrderClient } = renderHousehold(undefined, KELLER_FIRST)
    await editList()

    await userEvent.click(button('Löschen'))
    await userEvent.click(button('Löschen'))

    expect(taskOrderClient.storedOrders()).toEqual({})
  })

  it('forgets the orders of the lists of a deleted folder', async () => {
    const { taskOrderClient } = renderHousehold(undefined, {
      ...KELLER_FIRST,
      'list-elsewhere': ['task-elsewhere'],
    })
    await openFolder('Familie')
    await userEvent.click(button('Ordner bearbeiten'))

    await userEvent.click(button('Löschen'))
    await userEvent.click(button('Löschen'))

    expect(taskOrderClient.storedOrders()).toEqual({
      'list-elsewhere': ['task-elsewhere'],
    })
  })
})
