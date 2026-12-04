import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { createInMemorySoundEffects } from '../../shared/sound/inMemorySoundEffects'
import { accessibilityViolations } from '../../testSupport/accessibility'
import {
  installFakeViewTransitions,
  type FakeViewTransitions,
} from '../../testSupport/fakeViewTransitions'
import {
  announced,
  button,
  choreNames,
  heading,
  personFilter,
  renderChoresArea,
  storedChore,
} from './choresAreaHarness'

const bad = storedChore('stored-1', 'Bad putzen', 'first')
const fenster = storedChore('stored-2', 'Fenster putzen', 'first')
const muell = storedChore('stored-3', 'Müll rausbringen', 'second')

const chores = [bad, fenster, muell]

async function moveChore(name: string, receiver: string) {
  await userEvent.click(button(name))
  await userEvent.click(button(`Zu ${receiver} verschieben`))
}

describe('ChoresArea moving a chore', () => {
  it('names the other person on the move button', async () => {
    renderChoresArea({ chores, person: 'mela' })

    await userEvent.click(button('Müll rausbringen'))

    expect(button('Zu Benny verschieben')).toBeInTheDocument()
  })

  it('moves a chore of Benny to Mela and announces it', async () => {
    const { client } = renderChoresArea({ chores })

    await moveChore('Bad putzen', 'Mela')

    expect(heading('Alltag')).toBeInTheDocument()
    expect(personFilter('Benny')).toHaveAttribute('aria-pressed', 'true')
    expect(choreNames()).toEqual(['Fenster putzen'])
    expect(personFilter('Benny')).toHaveAccessibleName('Benny (1)')
    expect(personFilter('Mela')).toHaveAccessibleName('Mela (2)')
    expect(button('Fenster putzen')).toHaveFocus()
    expect(announced()).toHaveTextContent(
      'Alltagsaufgabe Bad putzen zu Mela verschoben.',
    )
    expect(client.storedChores()[0]).toEqual({ ...bad, set: 'second' })
  })

  it('shows the moved chore among the chores of Mela', async () => {
    renderChoresArea({ chores })
    await moveChore('Bad putzen', 'Mela')

    await userEvent.click(personFilter('Mela'))

    expect(choreNames()).toEqual(['Bad putzen', 'Müll rausbringen'])
  })

  it('focuses the heading after moving the only chore of the person', async () => {
    renderChoresArea({ chores, person: 'mela' })

    await moveChore('Müll rausbringen', 'Benny')

    expect(heading('Alltag')).toHaveFocus()
    expect(
      screen.getByText('Mela hat keine Alltagsaufgaben.'),
    ).toBeInTheDocument()
    expect(personFilter('Benny')).toHaveAccessibleName('Benny (3)')
  })

  it('shows the chores after moving without accessibility violations', async () => {
    const { container } = renderChoresArea({ chores })

    await moveChore('Bad putzen', 'Mela')

    expect(await accessibilityViolations(container)).toEqual([])
  })
})

describe('ChoresArea moving a chore for good', () => {
  it('hands the moved chore back to Benny from the next Monday on', async () => {
    let moment = new Date(2026, 11, 6, 23, 59)
    renderChoresArea({ chores, now: () => moment })
    await moveChore('Bad putzen', 'Mela')
    expect(choreNames()).toEqual(['Fenster putzen'])

    moment = new Date(2026, 11, 7, 8, 0)
    act(() => {
      window.dispatchEvent(new Event('pageshow'))
    })

    expect(choreNames()).toEqual(['Bad putzen', 'Müll rausbringen'])
    expect(personFilter('Benny')).toHaveAccessibleName('Benny (2)')
  })
})

describe('ChoresArea moving sliding and sounds', () => {
  let viewTransitions: FakeViewTransitions

  afterEach(() => {
    viewTransitions.uninstall()
  })

  it('slides back to the chores with the confirm sound', async () => {
    viewTransitions = installFakeViewTransitions()
    const soundEffects = createInMemorySoundEffects()
    renderChoresArea({ chores, soundEffects })

    await userEvent.click(button('Bad putzen'))
    viewTransitions.finishPendingUpdates()
    await userEvent.click(button('Zu Mela verschieben'))
    viewTransitions.finishPendingUpdates()

    expect(viewTransitions.directions()).toEqual(['forward', 'back'])
    expect(soundEffects.played()).toEqual(['pageTurn', 'confirm'])
    expect(button('Fenster putzen')).toHaveFocus()
  })
})
