import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

const staubsaugen = storedChore('stored-1', 'Staubsaugen', 'first')
const bad = storedChore(
  'stored-2',
  'Bad putzen',
  'first',
  'Waschbecken, Dusche, WC',
)
const muell = storedChore('stored-3', 'Müll rausbringen', 'second')

async function createChore(name: string, description = '') {
  await userEvent.click(button('Alltagsaufgabe anlegen'))
  await userEvent.type(screen.getByLabelText('Name'), name)
  if (description !== '')
    await userEvent.type(screen.getByLabelText('Beschreibung'), description)
  await userEvent.click(button('Speichern'))
}

describe('ChoresArea', () => {
  it('tells that the chosen person has no chores yet', () => {
    renderChoresArea()

    expect(heading('Alltag')).toHaveFocus()
    expect(
      screen.getByText('Benny hat keine Alltagsaufgaben.'),
    ).toBeInTheDocument()
    expect(personFilter('Benny')).toHaveAccessibleName('Benny (0)')
    expect(personFilter('Mela')).toHaveAccessibleName('Mela (0)')
  })

  it('lists the chores of the chosen person by name', () => {
    renderChoresArea({ chores: [staubsaugen, bad, muell] })

    expect(choreNames()).toEqual([
      'Bad putzen, mit Beschreibung',
      'Staubsaugen',
    ])
    expect(personFilter('Benny')).toHaveAttribute('aria-pressed', 'true')
    expect(personFilter('Benny')).toHaveAccessibleName('Benny (2)')
    expect(personFilter('Mela')).toHaveAccessibleName('Mela (1)')
  })

  it('shows the chores of the other person once chosen', async () => {
    renderChoresArea({ chores: [staubsaugen, bad, muell] })

    await userEvent.click(personFilter('Mela'))

    expect(choreNames()).toEqual(['Müll rausbringen'])
    expect(personFilter('Mela')).toHaveAttribute('aria-pressed', 'true')
    expect(personFilter('Benny')).toHaveAttribute('aria-pressed', 'false')
  })

  it('remembers the chosen person on this device', async () => {
    const { personChoiceClient } = renderChoresArea()

    await userEvent.click(personFilter('Mela'))

    expect(personChoiceClient.storedPerson()).toBe('mela')
  })

  it('starts with the person remembered on this device', () => {
    renderChoresArea({ chores: [staubsaugen, muell], person: 'mela' })

    expect(personFilter('Mela')).toHaveAttribute('aria-pressed', 'true')
    expect(choreNames()).toEqual(['Müll rausbringen'])
  })

  it('adds a chore to the set of the chosen person and announces it', async () => {
    const { client } = renderChoresArea({ chores: [staubsaugen, muell] })
    await userEvent.click(personFilter('Mela'))

    await createChore('Fenster putzen', 'Innen und außen')

    expect(heading('Alltag')).toBeInTheDocument()
    expect(choreNames()).toEqual([
      'Fenster putzen, mit Beschreibung',
      'Müll rausbringen',
    ])
    expect(personFilter('Mela')).toHaveAccessibleName('Mela (2)')
    expect(personFilter('Benny')).toHaveAccessibleName('Benny (1)')
    expect(button(/^Fenster putzen/)).toHaveFocus()
    expect(announced()).toHaveTextContent(
      'Alltagsaufgabe Fenster putzen für Mela angelegt.',
    )
    expect(client.storedChores().at(-1)).toMatchObject({
      name: 'Fenster putzen',
      description: 'Innen und außen',
      set: 'second',
    })
  })

  it('refuses a chore without a name', async () => {
    const { client } = renderChoresArea()

    await createChore('   ')

    expect(heading('Alltagsaufgabe anlegen')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveFocus()
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(
      'Bitte einen Namen eingeben.',
    )
    expect(announced()).toHaveTextContent('Bitte einen Namen eingeben.')
    expect(client.storedChores()).toEqual([])
  })

  it('returns to the chores without adding one on going back', async () => {
    const { client } = renderChoresArea()
    await userEvent.click(button('Alltagsaufgabe anlegen'))

    await userEvent.click(button('Zurück'))

    expect(heading('Alltag')).toHaveFocus()
    expect(client.storedChores()).toEqual([])
  })

  it('shows a chore added on another device', () => {
    const { client } = renderChoresArea({ chores: [staubsaugen] })

    act(() => client.arrivesFromElsewhere([staubsaugen, bad]))

    expect(choreNames()).toEqual([
      'Bad putzen, mit Beschreibung',
      'Staubsaugen',
    ])
  })

  it('shows the chores without accessibility violations', async () => {
    const { container } = renderChoresArea({ chores: [staubsaugen, bad] })

    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('shows the chore form without accessibility violations', async () => {
    const { container } = renderChoresArea()

    await userEvent.click(button('Alltagsaufgabe anlegen'))

    expect(await accessibilityViolations(container)).toEqual([])
  })
})

describe('ChoresArea at the turn of the week', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('swaps the chores of both persons at midnight before Monday', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    let moment = new Date(2026, 11, 6, 23, 59)
    renderChoresArea({ chores: [staubsaugen, muell], now: () => moment })
    expect(choreNames()).toEqual(['Staubsaugen'])

    moment = new Date(2026, 11, 7, 0, 0)
    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    expect(choreNames()).toEqual(['Müll rausbringen'])
    expect(personFilter('Benny')).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('ChoresArea sliding and sounds', () => {
  let viewTransitions: FakeViewTransitions

  afterEach(() => {
    viewTransitions.uninstall()
  })

  it('turns the items forward to Mela and back to Benny', async () => {
    viewTransitions = installFakeViewTransitions()
    const soundEffects = createInMemorySoundEffects()
    renderChoresArea({ soundEffects })

    await userEvent.click(personFilter('Mela'))
    viewTransitions.finishPendingUpdates()
    await userEvent.click(personFilter('Mela'))
    await userEvent.click(personFilter('Benny'))
    viewTransitions.finishPendingUpdates()

    expect(viewTransitions.directions()).toEqual(['itemsForward', 'itemsBack'])
    expect(soundEffects.played()).toEqual(['pageTurn', 'pageTurn'])
  })

  it('slides into the form and back with the confirm sound on saving', async () => {
    viewTransitions = installFakeViewTransitions()
    const soundEffects = createInMemorySoundEffects()
    renderChoresArea({ soundEffects })

    await userEvent.click(button('Alltagsaufgabe anlegen'))
    viewTransitions.finishPendingUpdates()
    await userEvent.type(screen.getByLabelText('Name'), 'Bad putzen')
    await userEvent.click(button('Speichern'))
    viewTransitions.finishPendingUpdates()

    expect(viewTransitions.directions()).toEqual(['forward', 'back'])
    expect(soundEffects.played()).toEqual(['pageTurn', 'confirm'])
    expect(button(/^Bad putzen/)).toHaveFocus()
  })

  it('plays the refuse sound for a chore without a name', async () => {
    viewTransitions = installFakeViewTransitions()
    const soundEffects = createInMemorySoundEffects()
    renderChoresArea({ soundEffects })
    await userEvent.click(button('Alltagsaufgabe anlegen'))
    viewTransitions.finishPendingUpdates()

    await userEvent.click(button('Speichern'))

    expect(soundEffects.played()).toEqual(['pageTurn', 'refuse'])
  })
})
