import type { DeviceStorage } from '../../shared/appearance/appearanceClient'
import { isPerson, type Person } from '../domain/rotation'
import type { ChorePersonChoiceClient } from './chorePersonChoiceClient'

export const CHORE_PERSON_KEY = 'chorePerson'

const PERSON_WITHOUT_CHOICE: Person = 'benny'

function deviceStorage(): DeviceStorage | null {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

function storedValue(storage: DeviceStorage | null): string | null {
  try {
    return storage?.getItem(CHORE_PERSON_KEY) ?? null
  } catch {
    return null
  }
}

export function createLocalStorageChorePersonChoiceClient(
  storage: DeviceStorage | null = deviceStorage(),
): ChorePersonChoiceClient {
  return {
    readPerson() {
      const stored = storedValue(storage)
      return isPerson(stored) ? stored : PERSON_WITHOUT_CHOICE
    },
    writePerson(person) {
      try {
        storage?.setItem(CHORE_PERSON_KEY, person)
      } catch {
        return
      }
    },
  }
}
