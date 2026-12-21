import type { CalendarDay } from '../../shared/domain/calendarDay'
import { folderById, type Folder, type FolderId } from '../domain/folder'
import { listById, type List, type ListId } from '../domain/list'
import {
  completedListsOfFolder,
  folderOfList,
  isListCompleted,
  listsOfFolder,
  type Organizer,
} from '../domain/organizer'
import {
  DEFAULT_URGENCY_LEAD,
  initialDeadlineOf,
  hasCompletions,
  isRecurring,
  taskById,
  type DueChoice,
  type DueKind,
  type Task,
  type TaskId,
  type UrgencyLead,
} from '../domain/task'
import {
  completedTasksInOrder,
  openTasksInCustomOrder,
  type CustomTaskOrder,
} from '../domain/taskOrder'
import { DEFAULT_REPEAT_RHYTHM, type RepeatRhythm } from '../domain/repetition'
import type { FoldersOverviewFocus } from './FoldersPage'

export type FolderPageFocus =
  | { kind: 'heading' }
  | { kind: 'arrivingList'; id: ListId }
  | { kind: 'returningList'; id: ListId }
  | { kind: 'followingList'; removedAt: number; removedId: ListId }

export type StatusFilter = 'open' | 'completed'

export const STATUS_FILTER_ORDER: readonly StatusFilter[] = [
  'open',
  'completed',
]

export type ListPageFocus =
  | { kind: 'heading' }
  | { kind: 'arrivingTask'; id: TaskId }
  | { kind: 'returningTask'; id: TaskId; button: 'open' | 'complete' }
  | { kind: 'followingTask'; removedAt: number; removedId: TaskId }
  | { kind: 'followingPlace'; at: number; completedId: TaskId }

export type TaskFlowEntry = 'overview' | 'completion'

export type TaskDraft = {
  name: string
  description: string
  dueKind: DueKind
  deadline: CalendarDay
  urgentFrom: UrgencyLead
  repeats: boolean
  rhythm: RepeatRhythm
}

type ListDraft = {
  id: ListId
  folderId: FolderId
  draftName: string
  draftFolderId: FolderId | null
}

export type FoldersAreaPage =
  | { kind: 'overview'; focus: FoldersOverviewFocus }
  | { kind: 'create'; draftName: string }
  | {
      kind: 'folder'
      id: FolderId
      filter: StatusFilter
      focus: FolderPageFocus
    }
  | { kind: 'edit'; id: FolderId; draftName: string }
  | { kind: 'confirmDeletion'; id: FolderId; draftName: string }
  | { kind: 'createList'; folderId: FolderId; draftName: string }
  | {
      kind: 'list'
      id: ListId
      folderId: FolderId
      filter: StatusFilter
      focus: ListPageFocus
    }
  | {
      kind: 'createTask'
      listId: ListId
      folderId: FolderId
      filter: StatusFilter
      draft: TaskDraft
    }
  | {
      kind: 'task'
      id: TaskId
      listId: ListId
      folderId: FolderId
      filter: StatusFilter
      entry: TaskFlowEntry
    }
  | { kind: 'sortList'; id: ListId; folderId: FolderId }
  | { kind: 'confirmReopenList'; id: ListId; folderId: FolderId }
  | { kind: 'confirmReopenFolder'; id: FolderId }
  | ({ kind: 'editList' } & ListDraft)
  | ({ kind: 'confirmListDeletion' } & ListDraft)

type ShownListDraft = {
  list: List
  folder: Folder
  draftName: string
  draftFolderId: FolderId | null
  targetFolder: Folder
}

export type ShownFoldersAreaPage =
  | { kind: 'overview'; focus: FoldersOverviewFocus }
  | { kind: 'create'; draftName: string }
  | {
      kind: 'folder'
      folder: Folder
      filter: StatusFilter
      focus: FolderPageFocus
    }
  | { kind: 'edit'; folder: Folder; draftName: string }
  | { kind: 'confirmDeletion'; folder: Folder; draftName: string }
  | { kind: 'createList'; folder: Folder; draftName: string }
  | {
      kind: 'list'
      list: List
      folder: Folder
      filter: StatusFilter
      focus: ListPageFocus
    }
  | {
      kind: 'createTask'
      list: List
      folder: Folder
      filter: StatusFilter
      draft: TaskDraft
    }
  | {
      kind: 'task'
      task: Task
      list: List
      folder: Folder
      filter: StatusFilter
      entry: TaskFlowEntry
    }
  | { kind: 'sortList'; list: List; folder: Folder }
  | { kind: 'confirmReopenList'; list: List; folder: Folder }
  | { kind: 'confirmReopenFolder'; folder: Folder }
  | ({ kind: 'editList' } & ShownListDraft)
  | ({ kind: 'confirmListDeletion' } & ShownListDraft)

type TaskPage = Extract<FoldersAreaPage, { kind: 'task' }>

export type VanishedElsewhere = 'folder' | 'list' | 'task' | null

export type ResolvedFoldersAreaPage = {
  shown: ShownFoldersAreaPage
  vanished: VanishedElsewhere
}

export const OVERVIEW_HEADING_FOCUS: FoldersOverviewFocus = { kind: 'heading' }

export const FOLDER_HEADING_FOCUS: FolderPageFocus = { kind: 'heading' }

export const LIST_HEADING_FOCUS: ListPageFocus = { kind: 'heading' }

export function emptyTaskDraft(today: CalendarDay): TaskDraft {
  return {
    name: '',
    description: '',
    dueKind: 'someday',
    deadline: initialDeadlineOf(today),
    urgentFrom: DEFAULT_URGENCY_LEAD,
    repeats: false,
    rhythm: DEFAULT_REPEAT_RHYTHM,
  }
}

export function dueChoiceOf(draft: TaskDraft): DueChoice {
  return {
    kind: draft.dueKind,
    deadline: draft.deadline,
    urgentFrom: draft.urgentFrom,
    repeats: draft.repeats,
    rhythm: draft.rhythm,
  }
}

export function filterOf(task: Task, cameFrom: StatusFilter): StatusFilter {
  if (isRecurring(task)) return cameFrom
  return hasCompletions(task) ? 'completed' : 'open'
}

export function tasksShownIn(
  filter: StatusFilter,
  tasks: readonly Task[],
  customOrder: CustomTaskOrder | null,
): readonly Task[] {
  return filter === 'open'
    ? openTasksInCustomOrder(tasks, customOrder)
    : completedTasksInOrder(tasks)
}

export function listsShownIn(
  filter: StatusFilter,
  organizer: Organizer,
  folderId: FolderId,
): readonly List[] {
  if (filter === 'completed') return completedListsOfFolder(organizer, folderId)
  return listsOfFolder(organizer, folderId).filter(
    (list) => !isListCompleted(organizer, list.id),
  )
}

export function listFilterOf(
  organizer: Organizer,
  listId: ListId,
): StatusFilter {
  return isListCompleted(organizer, listId) ? 'completed' : 'open'
}

const OVERVIEW_AFTER_FOLDER_VANISHED: ResolvedFoldersAreaPage = {
  shown: { kind: 'overview', focus: OVERVIEW_HEADING_FOCUS },
  vanished: 'folder',
}

function shownWithFolder(
  folder: Folder | null,
  show: (folder: Folder) => ShownFoldersAreaPage,
): ResolvedFoldersAreaPage {
  if (folder === null) return OVERVIEW_AFTER_FOLDER_VANISHED
  return { shown: show(folder), vanished: null }
}

function folderPageAfterListVanished(
  organizer: Organizer,
  lastKnownFolderId: FolderId,
): ResolvedFoldersAreaPage {
  const folder = folderById(organizer.folders, lastKnownFolderId)
  if (folder === null) return OVERVIEW_AFTER_FOLDER_VANISHED
  return {
    shown: {
      kind: 'folder',
      folder,
      filter: 'open',
      focus: FOLDER_HEADING_FOCUS,
    },
    vanished: 'list',
  }
}

function shownWithList(
  organizer: Organizer,
  id: ListId,
  lastKnownFolderId: FolderId,
  show: (list: List, folder: Folder) => ShownFoldersAreaPage,
): ResolvedFoldersAreaPage {
  const list = listById(organizer.lists, id)
  if (list === null)
    return folderPageAfterListVanished(organizer, lastKnownFolderId)
  return shownWithFolder(folderOfList(organizer, list), (folder) =>
    show(list, folder),
  )
}

function listPageAfterTaskVanished(
  organizer: Organizer,
  page: TaskPage,
): ResolvedFoldersAreaPage {
  const resolved = shownWithList(
    organizer,
    page.listId,
    page.folderId,
    (list, folder) => ({
      kind: 'list',
      list,
      folder,
      filter: page.filter,
      focus: LIST_HEADING_FOCUS,
    }),
  )
  if (resolved.vanished !== null) return resolved
  return { ...resolved, vanished: 'task' }
}

function shownTask(
  organizer: Organizer,
  page: TaskPage,
): ResolvedFoldersAreaPage {
  const task = taskById(organizer.tasks, page.id)
  if (task === null) return listPageAfterTaskVanished(organizer, page)
  return shownWithList(
    organizer,
    task.listId,
    page.folderId,
    (list, folder) => ({
      kind: 'task',
      task,
      list,
      folder,
      filter: page.filter,
      entry: page.entry,
    }),
  )
}

function shownListDraft(
  organizer: Organizer,
  draft: ListDraft,
  list: List,
  folder: Folder,
): ShownListDraft {
  const chosenFolder =
    draft.draftFolderId === null
      ? null
      : folderById(organizer.folders, draft.draftFolderId)
  return {
    list,
    folder,
    draftName: draft.draftName,
    draftFolderId: chosenFolder?.id ?? null,
    targetFolder: chosenFolder ?? folder,
  }
}

export function resolveFoldersAreaPage(
  page: FoldersAreaPage,
  organizer: Organizer,
): ResolvedFoldersAreaPage {
  switch (page.kind) {
    case 'overview':
    case 'create':
      return { shown: page, vanished: null }
    case 'folder':
    case 'edit':
    case 'confirmDeletion':
      return shownWithFolder(
        folderById(organizer.folders, page.id),
        (folder) => ({ ...page, folder }),
      )
    case 'confirmReopenFolder':
      return shownWithFolder(
        folderById(organizer.folders, page.id),
        (folder) => ({ kind: 'confirmReopenFolder', folder }),
      )
    case 'createList':
      return shownWithFolder(
        folderById(organizer.folders, page.folderId),
        (folder) => ({ ...page, folder }),
      )
    case 'list':
      return shownWithList(
        organizer,
        page.id,
        page.folderId,
        (list, folder) => ({
          kind: 'list',
          list,
          folder,
          filter: page.filter,
          focus: page.focus,
        }),
      )
    case 'createTask':
      return shownWithList(
        organizer,
        page.listId,
        page.folderId,
        (list, folder) => ({
          kind: 'createTask',
          list,
          folder,
          filter: page.filter,
          draft: page.draft,
        }),
      )
    case 'task':
      return shownTask(organizer, page)
    case 'sortList':
    case 'confirmReopenList':
      return shownWithList(
        organizer,
        page.id,
        page.folderId,
        (list, folder) => ({ kind: page.kind, list, folder }),
      )
    case 'editList':
    case 'confirmListDeletion':
      return shownWithList(
        organizer,
        page.id,
        page.folderId,
        (list, folder) => ({
          kind: page.kind,
          ...shownListDraft(organizer, page, list, folder),
        }),
      )
  }
}
