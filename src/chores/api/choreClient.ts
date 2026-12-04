import type { Chore, ChoreContent, ChoreId, ChoreSet } from '../domain/chore'

export type NewChore = ChoreContent & { set: ChoreSet; createdAt: number }

export interface ChoreClient {
  observeChores(onChores: (chores: readonly Chore[]) => void): () => void
  addChore(chore: NewChore): ChoreId
}
