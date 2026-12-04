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

const BAD_ROW = 'Bad putzen, mit Beschreibung'

const bad = storedChore(
  'stored-1',
  'Bad putzen',
  'first',
  'Waschbecken, Dusche, WC',
)
const fenster = storedChore('stored-2', 'Fenster putzen', 'first')
const staubsaugen = storedChore('stored-3', 'Staubsaugen', 'first')
const muell = storedChore('stored-4', 'Müll rausbringen', 'second')

const chores = [bad, fenster, staubsaugen, muell]

function facts(): Record<string, string> {
  const terms = screen.getAllByRole('term')
  return Object.fromEntries(
    terms.map((term) => [
      term.textContent ?? '',
      term.nextElementSibling?.textContent ?? '',
    ]),
  )
}

async function openChore(name: string) {
  await userEvent.click(button(name))
}

describe('ChoresArea chore page', () => {
  it('shows name, description and who holds the chore now and from Monday', async () => {
    renderChoresArea({ chores })

    await openChore(BAD_ROW)

    expect(heading('Bad putzen')).toHaveFocus()
    expect(screen.getByText('Waschbecken, Dusche, WC')).toBeInTheDocument()
    expect(facts()).toEqual({ 'Diese Woche': 'Benny', 'Ab Montag': 'Mela' })
  })

  it('shows the other person holding a chore of the second set', async () => {
    renderChoresArea({ chores, person: 'mela' })

    await openChore('Müll rausbringen')

    expect(facts()).toEqual({ 'Diese Woche': 'Mela', 'Ab Montag': 'Benny' })
    expect(
      screen.queryByText('Waschbecken, Dusche, WC'),
    ).not.toBeInTheDocument()
  })

  it('offers editing and deleting but no completing', async () => {
    renderChoresArea({ chores })

    await openChore(BAD_ROW)

    expect(button('Bearbeiten')).toBeInTheDocument()
    expect(button('Löschen')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Erledigen/ }),
    ).not.toBeInTheDocument()
  })

  it('returns to the row of the chore on going back', async () => {
    renderChoresArea({ chores })
    await openChore(BAD_ROW)

    await userEvent.click(button('Zurück'))

    expect(heading('Alltag')).toBeInTheDocument()
    expect(button(BAD_ROW)).toHaveFocus()
  })

  it('saves an edited chore and announces it', async () => {
    const { client } = renderChoresArea({ chores })
    await openChore(BAD_ROW)

    await userEvent.click(button('Bearbeiten'))
    expect(heading('Alltagsaufgabe bearbeiten')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Bad putzen')
    expect(screen.getByLabelText('Beschreibung')).toHaveValue(
      'Waschbecken, Dusche, WC',
    )
    await userEvent.clear(screen.getByLabelText('Name'))
    await userEvent.type(screen.getByLabelText('Name'), 'Badezimmer putzen')
    await userEvent.clear(screen.getByLabelText('Beschreibung'))
    await userEvent.click(button('Speichern'))

    expect(heading('Badezimmer putzen')).toHaveFocus()
    expect(announced()).toHaveTextContent(
      'Alltagsaufgabe Badezimmer putzen gespeichert.',
    )
    expect(client.storedChores()[0]).toEqual({
      ...bad,
      name: 'Badezimmer putzen',
      description: '',
    })
  })

  it('returns to the chore unchanged on going back from editing', async () => {
    const { client } = renderChoresArea({ chores })
    await openChore(BAD_ROW)
    await userEvent.click(button('Bearbeiten'))
    await userEvent.type(screen.getByLabelText('Name'), ' gründlich')

    await userEvent.click(button('Zurück'))

    expect(heading('Bad putzen')).toHaveFocus()
    expect(client.storedChores()[0]).toEqual(bad)
  })

  it('refuses an edited chore without a name', async () => {
    const { client } = renderChoresArea({ chores })
    await openChore(BAD_ROW)
    await userEvent.click(button('Bearbeiten'))

    await userEvent.clear(screen.getByLabelText('Name'))
    await userEvent.click(button('Speichern'))

    expect(heading('Alltagsaufgabe bearbeiten')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveFocus()
    expect(announced()).toHaveTextContent('Bitte einen Namen eingeben.')
    expect(client.storedChores()[0]).toEqual(bad)
  })

  it('keeps the chore when its deletion is cancelled', async () => {
    const { client } = renderChoresArea({ chores })
    await openChore(BAD_ROW)

    await userEvent.click(button('Löschen'))
    expect(heading('Alltagsaufgabe Bad putzen löschen?')).toHaveFocus()
    expect(
      screen.getByText('Sie verschwindet auf allen Geräten.'),
    ).toBeInTheDocument()
    await userEvent.click(button('Abbrechen'))

    expect(heading('Bad putzen')).toHaveFocus()
    expect(client.storedChores()).toEqual(chores)
  })

  it('deletes the chore after confirming and focuses the following row', async () => {
    const { client } = renderChoresArea({ chores })
    await openChore(BAD_ROW)

    await userEvent.click(button('Löschen'))
    await userEvent.click(button('Löschen'))

    expect(heading('Alltag')).toBeInTheDocument()
    expect(choreNames()).toEqual(['Fenster putzen', 'Staubsaugen'])
    expect(personFilter('Benny')).toHaveAccessibleName('Benny (2)')
    expect(button('Fenster putzen')).toHaveFocus()
    expect(announced()).toHaveTextContent('Alltagsaufgabe Bad putzen gelöscht.')
    expect(client.storedChores()).toEqual([fenster, staubsaugen, muell])
  })

  it('focuses the new last row after deleting the last one', async () => {
    renderChoresArea({ chores })
    await openChore('Staubsaugen')

    await userEvent.click(button('Löschen'))
    await userEvent.click(button('Löschen'))

    expect(button('Fenster putzen')).toHaveFocus()
  })

  it('focuses the heading after deleting the only chore of the person', async () => {
    renderChoresArea({ chores, person: 'mela' })
    await openChore('Müll rausbringen')

    await userEvent.click(button('Löschen'))
    await userEvent.click(button('Löschen'))

    expect(heading('Alltag')).toHaveFocus()
    expect(
      screen.getByText('Mela hat keine Alltagsaufgaben.'),
    ).toBeInTheDocument()
  })

  it.each([
    ['the chore page', []],
    ['the edit form', ['Bearbeiten']],
    ['the deletion question', ['Löschen']],
  ])(
    'returns to the chores from %s when the chore is deleted elsewhere',
    async (_page, buttons) => {
      const { client } = renderChoresArea({ chores })
      await openChore(BAD_ROW)
      for (const name of buttons) await userEvent.click(button(name))

      act(() => client.arrivesFromElsewhere([fenster, staubsaugen, muell]))

      expect(heading('Alltag')).toHaveFocus()
      expect(announced()).toHaveTextContent(
        'Alltagsaufgabe Bad putzen wurde gelöscht.',
      )
      expect(choreNames()).toEqual(['Fenster putzen', 'Staubsaugen'])
    },
  )

  it('shows a chore changed elsewhere while it is open', async () => {
    const { client } = renderChoresArea({ chores })
    await openChore(BAD_ROW)

    act(() =>
      client.arrivesFromElsewhere([
        { ...bad, name: 'Badezimmer putzen' },
        fenster,
      ]),
    )

    expect(heading('Badezimmer putzen')).toBeInTheDocument()
  })

  it('shows the chore page without accessibility violations', async () => {
    const { container } = renderChoresArea({ chores })

    await openChore(BAD_ROW)

    expect(await accessibilityViolations(container)).toEqual([])
  })

  it('shows the deletion question without accessibility violations', async () => {
    const { container } = renderChoresArea({ chores })
    await openChore(BAD_ROW)

    await userEvent.click(button('Löschen'))

    expect(await accessibilityViolations(container)).toEqual([])
  })
})

describe('ChoresArea chore page sliding and sounds', () => {
  let viewTransitions: FakeViewTransitions

  afterEach(() => {
    viewTransitions.uninstall()
  })

  it('slides into the chore, edits it and returns with the confirm sound', async () => {
    viewTransitions = installFakeViewTransitions()
    const soundEffects = createInMemorySoundEffects()
    renderChoresArea({ chores, soundEffects })

    await openChore(BAD_ROW)
    viewTransitions.finishPendingUpdates()
    await userEvent.click(button('Bearbeiten'))
    viewTransitions.finishPendingUpdates()
    await userEvent.click(button('Speichern'))
    viewTransitions.finishPendingUpdates()
    await userEvent.click(button('Zurück'))
    viewTransitions.finishPendingUpdates()

    expect(viewTransitions.directions()).toEqual([
      'forward',
      'forward',
      'back',
      'back',
    ])
    expect(soundEffects.played()).toEqual([
      'pageTurn',
      'pageTurn',
      'confirm',
      'pageTurn',
    ])
    expect(button(BAD_ROW)).toHaveFocus()
  })

  it('returns with the confirm sound after deleting', async () => {
    viewTransitions = installFakeViewTransitions()
    const soundEffects = createInMemorySoundEffects()
    renderChoresArea({ chores, soundEffects })

    await openChore(BAD_ROW)
    viewTransitions.finishPendingUpdates()
    await userEvent.click(button('Löschen'))
    viewTransitions.finishPendingUpdates()
    await userEvent.click(button('Löschen'))
    viewTransitions.finishPendingUpdates()

    expect(soundEffects.played()).toEqual(['pageTurn', 'pageTurn', 'confirm'])
    expect(button('Fenster putzen')).toHaveFocus()
  })
})
