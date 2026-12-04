import { describe, expect, it } from 'vitest'
import type { Chore } from '../domain/chore'
import {
  awaitedChore,
  CHORE_OVERVIEW_STEP,
  CHORES_HEADING_FOCUS,
  resolveChoresAreaPage,
  withoutRemovedChore,
  type ChoresAreaPage,
  type ChoreStep,
} from './choresAreaPage'

function chore(id: string): Chore {
  return { id, name: id, description: '', set: 'first', createdAt: 0 }
}

const bad = chore('bad')
const muell = chore('muell')

const chores = [bad, muell]

describe('resolveChoresAreaPage', () => {
  it('passes the overview through', () => {
    const page: ChoresAreaPage = {
      kind: 'overview',
      focus: { kind: 'returningChore', id: bad.id },
    }

    expect(resolveChoresAreaPage(page, chores)).toEqual({
      shown: page,
      vanished: false,
    })
  })

  it('passes the form for a new chore through', () => {
    const page: ChoresAreaPage = {
      kind: 'create',
      draft: { name: 'Fenster', description: '' },
    }

    expect(resolveChoresAreaPage(page, chores)).toEqual({
      shown: page,
      vanished: false,
    })
  })

  it.each<ChoreStep>([
    CHORE_OVERVIEW_STEP,
    { kind: 'edit', draft: { name: 'Bad', description: '' } },
    { kind: 'confirmDeletion' },
  ])('shows the opened chore at step %o', (step) => {
    expect(
      resolveChoresAreaPage({ kind: 'chore', id: bad.id, step }, chores),
    ).toEqual({
      shown: { kind: 'chore', chore: bad, step },
      vanished: false,
    })
  })

  it('returns to the chores with the heading focused once the chore is gone', () => {
    expect(
      resolveChoresAreaPage(
        { kind: 'chore', id: bad.id, step: CHORE_OVERVIEW_STEP },
        [muell],
      ),
    ).toEqual({
      shown: { kind: 'overview', focus: CHORES_HEADING_FOCUS },
      vanished: true,
    })
  })
})

describe('withoutRemovedChore', () => {
  it('leaves out the chore just removed from its set', () => {
    expect(
      withoutRemovedChore(chores, {
        kind: 'followingChore',
        removedAt: 0,
        removedId: bad.id,
        removedFrom: 'first',
      }),
    ).toEqual([muell])
  })

  it('keeps the removed chore once it has arrived in the other set', () => {
    const movedBad: Chore = { ...bad, set: 'second' }

    expect(
      withoutRemovedChore([movedBad, muell], {
        kind: 'followingChore',
        removedAt: 0,
        removedId: bad.id,
        removedFrom: 'first',
      }),
    ).toEqual([movedBad, muell])
  })

  it('keeps every chore otherwise', () => {
    expect(withoutRemovedChore(chores, CHORES_HEADING_FOCUS)).toEqual(chores)
  })
})

describe('awaitedChore', () => {
  it.each(['arrivingChore', 'returningChore'] as const)(
    'awaits the chore of an %s focus',
    (kind) => {
      expect(awaitedChore({ kind, id: bad.id })).toBe(bad.id)
    },
  )

  it('awaits no chore for the heading or a following chore', () => {
    expect(awaitedChore(CHORES_HEADING_FOCUS)).toBeNull()
    expect(
      awaitedChore({
        kind: 'followingChore',
        removedAt: 0,
        removedId: bad.id,
        removedFrom: 'first',
      }),
    ).toBeNull()
  })
})
