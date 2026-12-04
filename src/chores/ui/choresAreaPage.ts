import type { ChoreContent, ChoreId } from '../domain/chore'

export type ChoreDraft = ChoreContent

export type ChoresPageFocus =
  { kind: 'heading' } | { kind: 'arrivingChore'; id: ChoreId }

export type ChoresAreaPage =
  | { kind: 'overview'; focus: ChoresPageFocus }
  | { kind: 'create'; draft: ChoreDraft }

export const CHORES_HEADING_FOCUS: ChoresPageFocus = { kind: 'heading' }

export const EMPTY_CHORE_DRAFT: ChoreDraft = { name: '', description: '' }
