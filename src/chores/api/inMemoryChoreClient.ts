import type { Chore } from '../domain/chore'
import type { ChoreClient } from './choreClient'

export type InMemoryChoreClient = ChoreClient & {
  arrivesFromElsewhere(chores: readonly Chore[]): void
  storedChores(): readonly Chore[]
}

export function createInMemoryChoreClient(
  initialChores: readonly Chore[] = [],
): InMemoryChoreClient {
  let chores = [...initialChores]
  let nextChoreId = 1
  const listeners = new Set<(chores: readonly Chore[]) => void>()

  function publish() {
    listeners.forEach((listener) => listener([...chores]))
  }

  return {
    observeChores(onChores) {
      listeners.add(onChores)
      onChores([...chores])
      return () => listeners.delete(onChores)
    },
    addChore(newChore) {
      const id = `chore-${nextChoreId}`
      nextChoreId += 1
      chores = [...chores, { id, ...newChore }]
      publish()
      return id
    },
    changeChore(id, content) {
      chores = chores.map((chore) =>
        chore.id === id ? { ...chore, ...content } : chore,
      )
      publish()
    },
    removeChore(id) {
      chores = chores.filter((chore) => chore.id !== id)
      publish()
    },
    moveChore(id, set) {
      chores = chores.map((chore) =>
        chore.id === id ? { ...chore, set } : chore,
      )
      publish()
    },
    arrivesFromElsewhere(arriving) {
      chores = [...arriving]
      publish()
    },
    storedChores() {
      return [...chores]
    },
  }
}
