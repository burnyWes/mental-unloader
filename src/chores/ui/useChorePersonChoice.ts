import { useState } from 'react'
import type { ChorePersonChoiceClient } from '../api/chorePersonChoiceClient'
import type { Person } from '../domain/rotation'

export function useChorePersonChoice(client: ChorePersonChoiceClient) {
  const [person, setPerson] = useState(() => client.readPerson())

  function choosePerson(chosen: Person) {
    client.writePerson(chosen)
    setPerson(chosen)
  }

  return { person, choosePerson }
}
