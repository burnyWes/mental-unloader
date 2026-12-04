import { describe, expect, it } from 'vitest'
import type { DeviceStorage } from '../../shared/appearance/appearanceClient'
import {
  CHORE_PERSON_KEY,
  createLocalStorageChorePersonChoiceClient,
} from './localStorageChorePersonChoiceClient'

function storageHolding(storedValue: string | null) {
  const written: Record<string, string> = {}
  const storage: DeviceStorage = {
    getItem: (key) => (key === CHORE_PERSON_KEY ? storedValue : null),
    setItem: (key, value) => {
      written[key] = value
    },
  }
  return { storage, written }
}

const throwingStorage: DeviceStorage = {
  getItem() {
    throw new Error('storage is blocked')
  },
  setItem() {
    throw new Error('storage is blocked')
  },
}

describe('localStorageChorePersonChoiceClient', () => {
  it.each(['benny', 'mela'] as const)('reads %s as remembered', (person) => {
    const { storage } = storageHolding(person)

    expect(
      createLocalStorageChorePersonChoiceClient(storage).readPerson(),
    ).toBe(person)
  })

  it.each([null, 'paul', ''])('reads %o as Benny', (stored) => {
    const { storage } = storageHolding(stored)

    expect(
      createLocalStorageChorePersonChoiceClient(storage).readPerson(),
    ).toBe('benny')
  })

  it('remembers the chosen person', () => {
    const { storage, written } = storageHolding(null)

    createLocalStorageChorePersonChoiceClient(storage).writePerson('mela')

    expect(written).toEqual({ [CHORE_PERSON_KEY]: 'mela' })
  })

  it('stays usable without any storage', () => {
    const client = createLocalStorageChorePersonChoiceClient(null)

    expect(client.readPerson()).toBe('benny')
    expect(() => client.writePerson('mela')).not.toThrow()
  })

  it('stays usable while the storage is blocked', () => {
    const client = createLocalStorageChorePersonChoiceClient(throwingStorage)

    expect(client.readPerson()).toBe('benny')
    expect(() => client.writePerson('mela')).not.toThrow()
  })
})
