import type { CalendarDay } from '../../shared/domain/calendarDay'
import { byName } from '../../shared/domain/name'
import type { Chore } from './chore'
import { setHeldBy, type Person } from './rotation'

export function choresOf(
  chores: readonly Chore[],
  person: Person,
  today: CalendarDay,
): readonly Chore[] {
  const set = setHeldBy(person, today)
  return byName(chores.filter((chore) => chore.set === set))
}

export function choreCountsOf(
  chores: readonly Chore[],
  today: CalendarDay,
): Record<Person, number> {
  return {
    benny: choresOf(chores, 'benny', today).length,
    mela: choresOf(chores, 'mela', today).length,
  }
}
