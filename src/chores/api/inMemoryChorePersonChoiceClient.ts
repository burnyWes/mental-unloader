import type { Person } from '../domain/rotation'
import type { ChorePersonChoiceClient } from './chorePersonChoiceClient'

export type StoringChorePersonChoiceClient = ChorePersonChoiceClient & {
  storedPerson(): Person
}

export function createInMemoryChorePersonChoiceClient(
  person: Person = 'benny',
): StoringChorePersonChoiceClient {
  let storedPerson = person

  return {
    readPerson: () => storedPerson,
    writePerson: (chosen) => {
      storedPerson = chosen
    },
    storedPerson: () => storedPerson,
  }
}
