import {
  addDays,
  daysBetween,
  type CalendarDay,
} from '../../shared/domain/calendarDay'
import type { ChoreSet } from './chore'

export const PERSONS = ['benny', 'mela'] as const

export type Person = (typeof PERSONS)[number]

export const PERSON_NAMES: Record<Person, string> = {
  benny: 'Benny',
  mela: 'Mela',
}

export const ROTATION_REFERENCE_MONDAY: CalendarDay = '2026-11-30'

const DAYS_PER_WEEK = 7

export function isPerson(value: unknown): value is Person {
  return PERSONS.some((person) => person === value)
}

export function otherPerson(person: Person): Person {
  return person === 'benny' ? 'mela' : 'benny'
}

function daysSinceReference(today: CalendarDay): number {
  return daysBetween(ROTATION_REFERENCE_MONDAY, today)
}

function weeksSinceReference(today: CalendarDay): number {
  return Math.floor(daysSinceReference(today) / DAYS_PER_WEEK)
}

function isReferenceAssignmentWeek(today: CalendarDay): boolean {
  return weeksSinceReference(today) % 2 === 0
}

function nextMondayAfter(today: CalendarDay): CalendarDay {
  const daysSinceMonday =
    daysSinceReference(today) - weeksSinceReference(today) * DAYS_PER_WEEK
  return addDays(today, DAYS_PER_WEEK - daysSinceMonday)
}

export function personHolding(set: ChoreSet, today: CalendarDay): Person {
  const holderOfFirstSet = isReferenceAssignmentWeek(today) ? 'benny' : 'mela'
  return set === 'first' ? holderOfFirstSet : otherPerson(holderOfFirstSet)
}

export function setHeldBy(person: Person, today: CalendarDay): ChoreSet {
  return personHolding('first', today) === person ? 'first' : 'second'
}

export function personHoldingFromNextMonday(
  set: ChoreSet,
  today: CalendarDay,
): Person {
  return personHolding(set, nextMondayAfter(today))
}
