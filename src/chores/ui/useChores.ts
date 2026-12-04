import { useCallback, useEffect, useState } from 'react'
import type { ChoreClient, NewChore } from '../api/choreClient'
import type { Chore, ChoreId } from '../domain/chore'

export type ChoresState = {
  chores: readonly Chore[]
  addChore: (chore: NewChore) => ChoreId
}

export function useChores(client: ChoreClient): ChoresState {
  const [chores, setChores] = useState<readonly Chore[]>([])

  useEffect(() => client.observeChores(setChores), [client])

  const addChore = useCallback(
    (chore: NewChore) => client.addChore(chore),
    [client],
  )

  return { chores, addChore }
}
