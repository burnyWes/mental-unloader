import { describe, expect, it } from 'vitest'
import type { Chore, ChoreSet } from './chore'
import { choreCountsOf, choresOf } from './chores'

function chore(id: string, name: string, set: ChoreSet): Chore {
  return { id, name, description: '', set, createdAt: 0 }
}

const staubsaugen = chore('chore-1', 'Staubsaugen', 'first')
const bad = chore('chore-2', 'Bad putzen', 'first')
const muell = chore('chore-3', 'Müll rausbringen', 'second')

const chores = [staubsaugen, bad, muell]

const REFERENCE_WEEK = '2026-12-02'
const FOLLOWING_WEEK = '2026-12-09'

describe('choresOf', () => {
  it('lists the chores of the set the person holds, by name', () => {
    expect(choresOf(chores, 'benny', REFERENCE_WEEK)).toEqual([
      bad,
      staubsaugen,
    ])
    expect(choresOf(chores, 'mela', REFERENCE_WEEK)).toEqual([muell])
  })

  it('hands the sets over from the next Monday on', () => {
    expect(choresOf(chores, 'benny', FOLLOWING_WEEK)).toEqual([muell])
    expect(choresOf(chores, 'mela', FOLLOWING_WEEK)).toEqual([bad, staubsaugen])
  })

  it('lists nothing without chores', () => {
    expect(choresOf([], 'benny', REFERENCE_WEEK)).toEqual([])
  })
})

describe('choreCountsOf', () => {
  it('counts the chores of each person', () => {
    expect(choreCountsOf(chores, REFERENCE_WEEK)).toEqual({
      benny: 2,
      mela: 1,
    })
  })

  it('swaps the counts from the next Monday on', () => {
    expect(choreCountsOf(chores, FOLLOWING_WEEK)).toEqual({
      benny: 1,
      mela: 2,
    })
  })
})
