import type { Person } from '../domain/rotation'

export interface ChorePersonChoiceClient {
  readPerson(): Person
  writePerson(person: Person): void
}
