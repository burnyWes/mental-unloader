import { useCallback, useEffect, useState } from 'react'
import type { ChoreClient, NewChore } from '../api/choreClient'
import type { Chore, ChoreContent, ChoreId, ChoreSet } from '../domain/chore'

export type ChoresState = {
  chores: readonly Chore[]
  addChore: (chore: NewChore) => ChoreId
  changeChore: (id: ChoreId, content: ChoreContent) => void
  removeChore: (id: ChoreId) => void
  moveChore: (id: ChoreId, set: ChoreSet) => void
}

export function useChores(client: ChoreClient): ChoresState {
  const [chores, setChores] = useState<readonly Chore[]>([])

  useEffect(() => client.observeChores(setChores), [client])

  const addChore = useCallback(
    (chore: NewChore) => client.addChore(chore),
    [client],
  )

  const changeChore = useCallback(
    (id: ChoreId, content: ChoreContent) => client.changeChore(id, content),
    [client],
  )

  const removeChore = useCallback(
    (id: ChoreId) => client.removeChore(id),
    [client],
  )

  const moveChore = useCallback(
    (id: ChoreId, set: ChoreSet) => client.moveChore(id, set),
    [client],
  )

  return { chores, addChore, changeChore, removeChore, moveChore }
}
