export type ChoreId = string

export const CHORE_SETS = ['first', 'second'] as const

export type ChoreSet = (typeof CHORE_SETS)[number]

export type ChoreContent = {
  name: string
  description: string
}

export type Chore = ChoreContent & {
  id: ChoreId
  set: ChoreSet
  createdAt: number
}

export function isChoreSet(value: unknown): value is ChoreSet {
  return CHORE_SETS.some((set) => set === value)
}

export function otherSet(set: ChoreSet): ChoreSet {
  return set === 'first' ? 'second' : 'first'
}

export function hasDescription(chore: Chore): boolean {
  return chore.description !== ''
}

export function choreById(chores: readonly Chore[], id: ChoreId): Chore | null {
  return chores.find((chore) => chore.id === id) ?? null
}
