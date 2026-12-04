import {
  choreById,
  type Chore,
  type ChoreContent,
  type ChoreId,
  type ChoreSet,
} from '../domain/chore'

export type ChoreDraft = ChoreContent

export type ChoresPageFocus =
  | { kind: 'heading' }
  | { kind: 'arrivingChore'; id: ChoreId }
  | { kind: 'returningChore'; id: ChoreId }
  | {
      kind: 'followingChore'
      removedAt: number
      removedId: ChoreId
      removedFrom: ChoreSet
    }

export type ChoreStep =
  | { kind: 'overview' }
  | { kind: 'edit'; draft: ChoreDraft }
  | { kind: 'confirmDeletion' }

export type ChoresAreaPage =
  | { kind: 'overview'; focus: ChoresPageFocus }
  | { kind: 'create'; draft: ChoreDraft }
  | { kind: 'chore'; id: ChoreId; step: ChoreStep }

export type ShownChoresAreaPage =
  | Exclude<ChoresAreaPage, { kind: 'chore' }>
  | { kind: 'chore'; chore: Chore; step: ChoreStep }

export type ResolvedChoresAreaPage = {
  shown: ShownChoresAreaPage
  vanished: boolean
}

export const CHORES_HEADING_FOCUS: ChoresPageFocus = { kind: 'heading' }

export const CHORE_OVERVIEW_STEP: ChoreStep = { kind: 'overview' }

export const EMPTY_CHORE_DRAFT: ChoreDraft = { name: '', description: '' }

const OVERVIEW_AFTER_CHORE_VANISHED: ResolvedChoresAreaPage = {
  shown: { kind: 'overview', focus: CHORES_HEADING_FOCUS },
  vanished: true,
}

export function resolveChoresAreaPage(
  page: ChoresAreaPage,
  chores: readonly Chore[],
): ResolvedChoresAreaPage {
  if (page.kind !== 'chore') return { shown: page, vanished: false }
  const chore = choreById(chores, page.id)
  if (chore === null) return OVERVIEW_AFTER_CHORE_VANISHED
  return { shown: { kind: 'chore', chore, step: page.step }, vanished: false }
}

export function withoutRemovedChore(
  chores: readonly Chore[],
  focus: ChoresPageFocus,
): readonly Chore[] {
  if (focus.kind !== 'followingChore') return chores
  return chores.filter(
    (chore) => chore.id !== focus.removedId || chore.set !== focus.removedFrom,
  )
}

export function awaitedChore(focus: ChoresPageFocus): ChoreId | null {
  switch (focus.kind) {
    case 'arrivingChore':
    case 'returningChore':
      return focus.id
    case 'heading':
    case 'followingChore':
      return null
  }
}
