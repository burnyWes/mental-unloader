import { describe, expect, it } from 'vitest'
import { addDays } from '../../shared/domain/calendarDay'
import {
  otherPerson,
  PERSON_NAMES,
  PERSONS,
  personHolding,
  personHoldingFromNextMonday,
  ROTATION_REFERENCE_MONDAY,
  setHeldBy,
} from './rotation'

const DAYS_OF_THE_REFERENCE_WEEK = Array.from({ length: 7 }, (_, offset) =>
  addDays(ROTATION_REFERENCE_MONDAY, offset),
)

describe('persons', () => {
  it('knows Benny and Mela in this order', () => {
    expect(PERSONS).toEqual(['benny', 'mela'])
  })

  it('names the persons', () => {
    expect(PERSON_NAMES).toEqual({ benny: 'Benny', mela: 'Mela' })
  })

  it('finds the other person', () => {
    expect(otherPerson('benny')).toBe('mela')
    expect(otherPerson('mela')).toBe('benny')
  })
})

describe('personHolding', () => {
  it('starts the rotation on Monday, 30 November 2026', () => {
    expect(ROTATION_REFERENCE_MONDAY).toBe('2026-11-30')
  })

  it.each([
    ['2026-11-30', 'benny'],
    ['2026-12-06', 'benny'],
    ['2026-12-07', 'mela'],
    ['2026-12-13', 'mela'],
    ['2026-12-14', 'benny'],
    ['2026-11-29', 'mela'],
    ['2026-11-23', 'mela'],
    ['2026-11-22', 'benny'],
  ] as const)('gives the first set on %s to %s', (today, person) => {
    expect(personHolding('first', today)).toBe(person)
  })

  it.each([
    ['2026-11-30', 'mela'],
    ['2026-12-07', 'benny'],
    ['2026-11-29', 'benny'],
  ] as const)('gives the second set on %s to %s', (today, person) => {
    expect(personHolding('second', today)).toBe(person)
  })

  it('keeps alternating across a year with 53 ISO weeks', () => {
    expect(personHolding('first', '2026-12-28')).toBe('benny')
    expect(personHolding('first', '2027-01-04')).toBe('mela')
    expect(personHolding('first', '2027-01-11')).toBe('benny')
  })
})

describe('setHeldBy', () => {
  it.each(['2026-11-29', '2026-11-30', '2026-12-07', '2027-01-04'])(
    'reverses personHolding on %s',
    (today) => {
      for (const person of PERSONS)
        expect(personHolding(setHeldBy(person, today), today)).toBe(person)
    },
  )

  it('gives Benny the first set in the reference week', () => {
    expect(setHeldBy('benny', '2026-12-02')).toBe('first')
    expect(setHeldBy('mela', '2026-12-02')).toBe('second')
  })
})

describe('personHoldingFromNextMonday', () => {
  it.each(DAYS_OF_THE_REFERENCE_WEEK)(
    'gives the first set from the Monday after %s to Mela',
    (today) => {
      expect(personHoldingFromNextMonday('first', today)).toBe('mela')
      expect(personHoldingFromNextMonday('second', today)).toBe('benny')
    },
  )

  it('looks a week ahead on a Monday', () => {
    expect(personHoldingFromNextMonday('first', '2026-12-07')).toBe('benny')
  })
})
