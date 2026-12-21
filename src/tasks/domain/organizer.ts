import type { CalendarDay } from '../../shared/domain/calendarDay'
import { folderById, type Folder, type FolderId } from './folder'
import { listById, type List, type ListId } from './list'
import { byName } from '../../shared/domain/name'
import { isOpen, isRecurring, type Task } from './task'
import {
  inCustomOrder,
  openTasksInOrder,
  type CustomTaskOrder,
} from './taskOrder'
import { isUrgentOn } from './urgency'

export type Organizer = {
  folders: readonly Folder[]
  lists: readonly List[]
  tasks: readonly Task[]
}

export type OpenTaskSummary = {
  open: number
  urgent: number
}

export type FolderSummary = {
  lists: number
  urgent: number
}

export type UrgentTask = {
  task: Task
  list: List
  folder: Folder
}

export const EMPTY_ORGANIZER: Organizer = { folders: [], lists: [], tasks: [] }

export function listsOfFolder(
  organizer: Organizer,
  folderId: FolderId,
): readonly List[] {
  return byName(organizer.lists.filter((list) => list.folderId === folderId))
}

export function listCountOfFolder(
  organizer: Organizer,
  folderId: FolderId,
): number {
  return listsOfFolder(organizer, folderId).length
}

export function folderOfList(organizer: Organizer, list: List): Folder | null {
  return folderById(organizer.folders, list.folderId)
}

export function sortedFolders(organizer: Organizer): readonly Folder[] {
  return byName(organizer.folders)
}

export function tasksOfList(
  organizer: Organizer,
  listId: ListId,
): readonly Task[] {
  return organizer.tasks.filter((task) => task.listId === listId)
}

export function taskCountOfList(organizer: Organizer, listId: ListId): number {
  return tasksOfList(organizer, listId).length
}

export function isListCompleted(organizer: Organizer, listId: ListId): boolean {
  const tasks = tasksOfList(organizer, listId)
  return tasks.length > 0 && !tasks.some(isOpen)
}

export function reopenableTasksOfList(
  organizer: Organizer,
  listId: ListId,
): readonly Task[] {
  return tasksOfList(organizer, listId).filter((task) => !isOpen(task))
}

export function completedListsOfFolder(
  organizer: Organizer,
  folderId: FolderId,
): readonly List[] {
  return listsOfFolder(organizer, folderId).filter((list) =>
    isListCompleted(organizer, list.id),
  )
}

export function reopenableTasksOfFolder(
  organizer: Organizer,
  folderId: FolderId,
): readonly Task[] {
  return completedListsOfFolder(organizer, folderId).flatMap((list) =>
    reopenableTasksOfList(organizer, list.id),
  )
}

export function completesList(organizer: Organizer, task: Task): boolean {
  if (!isOpen(task) || isRecurring(task)) return false
  return tasksOfList(organizer, task.listId)
    .filter(isOpen)
    .every((each) => each.id === task.id)
}

export function openTaskSummaryOfList(
  organizer: Organizer,
  listId: ListId,
  today: CalendarDay,
): OpenTaskSummary {
  const openTasks = tasksOfList(organizer, listId).filter(isOpen)
  return {
    open: openTasks.length,
    urgent: openTasks.filter((task) => isUrgentOn(task, today)).length,
  }
}

export function tasksOfFolder(
  organizer: Organizer,
  folderId: FolderId,
): readonly Task[] {
  return listsOfFolder(organizer, folderId).flatMap((list) =>
    tasksOfList(organizer, list.id),
  )
}

export function folderSummaryOf(
  organizer: Organizer,
  folderId: FolderId,
  today: CalendarDay,
): FolderSummary {
  return {
    lists: listCountOfFolder(organizer, folderId),
    urgent: tasksOfFolder(organizer, folderId)
      .filter(isOpen)
      .filter((task) => isUrgentOn(task, today)).length,
  }
}

export function listOfTask(organizer: Organizer, task: Task): List | null {
  return listById(organizer.lists, task.listId)
}

function withOrigin(organizer: Organizer, task: Task): UrgentTask | null {
  const list = listOfTask(organizer, task)
  if (list === null) return null
  const folder = folderOfList(organizer, list)
  if (folder === null) return null
  return { task, list, folder }
}

export function urgentTasksOf(
  organizer: Organizer,
  today: CalendarDay,
): readonly UrgentTask[] {
  return openTasksInOrder(organizer.tasks)
    .filter((task) => isUrgentOn(task, today))
    .map((task) => withOrigin(organizer, task))
    .filter((urgentTask) => urgentTask !== null)
}

export function urgentTasksInCustomOrder(
  urgentTasks: readonly UrgentTask[],
  customOrder: CustomTaskOrder | null,
): readonly UrgentTask[] {
  if (customOrder === null) return urgentTasks
  return inCustomOrder(urgentTasks, customOrder, ({ task }) => task.id)
}
