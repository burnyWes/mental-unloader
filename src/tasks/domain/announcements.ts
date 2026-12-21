import {
  spokenDateOf,
  spokenDayOf,
  type CalendarDay,
} from '../../shared/domain/calendarDay'
import type { FolderSummary, OpenTaskSummary } from './organizer'
import type { RepeatRhythm } from './repetition'
import type { UrgencyLead } from './task'

export function folderCreatedAnnouncement(name: string): string {
  return `Ordner ${name} angelegt.`
}

export function folderSavedAnnouncement(name: string): string {
  return `Ordner ${name} gespeichert.`
}

export function folderDeletedAnnouncement(name: string): string {
  return `Ordner ${name} gelöscht.`
}

export function folderDeletedElsewhereAnnouncement(name: string): string {
  return `Ordner ${name} wurde gelöscht.`
}

export function folderDeletionHeading(
  name: string,
  listCount: number,
  taskCount: number,
): string {
  if (listCount === 0) return `Ordner ${name} löschen?`
  if (taskCount === 0)
    return `Ordner ${name} mit ${listCountLabel(listCount)} löschen?`
  return `Ordner ${name} mit ${listCountLabel(listCount)} und ${taskCountLabel(taskCount)} löschen?`
}

export function folderDeletionExplanation(
  listCount: number,
  taskCount: number,
): string {
  if (listCount === 0) return 'Er verschwindet auf allen Geräten.'
  if (taskCount === 0)
    return 'Er verschwindet mitsamt seinen Listen auf allen Geräten.'
  return 'Er verschwindet mitsamt seinen Listen und Aufgaben auf allen Geräten.'
}

export function listCountLabel(count: number): string {
  return count === 1 ? '1 Liste' : `${count} Listen`
}

export function folderSummaryLabel({ lists, urgent }: FolderSummary): string {
  if (urgent === 0) return listCountLabel(lists)
  return `${listCountLabel(lists)}, ${urgent} dringend`
}

export function listCreatedAnnouncement(name: string): string {
  return `Liste ${name} angelegt.`
}

export function listSavedAnnouncement(name: string): string {
  return `Liste ${name} gespeichert.`
}

export function listMovedAnnouncement(
  name: string,
  folderName: string,
): string {
  return `Liste ${name} nach ${folderName} verschoben.`
}

export function listDeletedAnnouncement(name: string): string {
  return `Liste ${name} gelöscht.`
}

export function listCompletedAnnouncement(name: string): string {
  return `Liste ${name} erledigt.`
}

export function listDeletedElsewhereAnnouncement(name: string): string {
  return `Liste ${name} wurde gelöscht.`
}

export function listDeletionHeading(name: string, taskCount: number): string {
  if (taskCount === 0) return `Liste ${name} löschen?`
  return `Liste ${name} mit ${taskCountLabel(taskCount)} löschen?`
}

export function listDeletionExplanation(taskCount: number): string {
  if (taskCount === 0) return 'Sie verschwindet auf allen Geräten.'
  return 'Sie verschwindet mitsamt ihren Aufgaben auf allen Geräten.'
}

export function openTaskSummaryLabel({
  open,
  urgent,
}: OpenTaskSummary): string {
  if (urgent === 0) return `${open} offen`
  return `${open} offen, ${urgent} dringend`
}

export function taskCountLabel(count: number): string {
  return count === 1 ? '1 Aufgabe' : `${count} Aufgaben`
}

export function taskCreatedAnnouncement(name: string): string {
  return `Aufgabe ${name} angelegt.`
}

export function taskSavedAnnouncement(name: string): string {
  return `Aufgabe ${name} gespeichert.`
}

export function taskMovedAnnouncement(
  name: string,
  folderName: string,
  listName: string,
): string {
  return `Aufgabe ${name} nach ${folderName}, ${listName} verschoben.`
}

export function taskDeletedElsewhereAnnouncement(name: string): string {
  return `Aufgabe ${name} wurde gelöscht.`
}

export const URGENT_AREA_NAME = 'Dringend'

export function urgentAreaLabel(urgentTaskCount: number): string {
  if (urgentTaskCount === 0) return URGENT_AREA_NAME
  return `${URGENT_AREA_NAME}, ${taskCountLabel(urgentTaskCount)}`
}

export function taskNoLongerUrgentAnnouncement(name: string): string {
  return `${name} ist nicht mehr dringend.`
}

export function taskCompletionHeading(name: string): string {
  return `${name} erledigen?`
}

export const TASK_COMPLETION_EXPLANATION =
  'Sie wandert in die erledigten Aufgaben.'

export function taskCompletedAnnouncement(name: string): string {
  return `${name} erledigt.`
}

export function taskReopenedAnnouncement(name: string): string {
  return `${name} wieder geöffnet.`
}

export function taskAlreadyCompletedAnnouncement(name: string): string {
  return `${name} wurde schon erledigt.`
}

export function recurringTaskCompletionExplanation(
  next: CalendarDay,
  today: CalendarDay,
): string {
  return `Der nächste Stichtag ist der ${spokenDayOf(next, today)}.`
}

export function recurringTaskCompletedAnnouncement(
  name: string,
  next: CalendarDay,
  today: CalendarDay,
): string {
  return `${name} erledigt, nächster Stichtag ${spokenDayOf(next, today)}.`
}

export function completionCountLabel(count: number): string {
  return `${count} mal erledigt`
}

export function shortCompletionCountOf(count: number): string {
  return `${count}× erledigt`
}

export function recurringCompletedLabel(count: number, lastAt: number): string {
  return `${completionCountLabel(count)}, zuletzt am ${spokenDateOf(lastAt)}`
}

export const WITH_DESCRIPTION_LABEL = 'mit Beschreibung'

export function completedOnLabel(at: number): string {
  return `erledigt am ${spokenDateOf(at)}`
}

export function deadlineLabel(
  deadline: CalendarDay,
  today: CalendarDay,
): string {
  return `Stichtag ${spokenDayOf(deadline, today)}`
}

export function overdueLabel(
  deadline: CalendarDay,
  today: CalendarDay,
): string {
  return `überfällig seit ${spokenDayOf(deadline, today)}`
}

export const URGENCY_LEAD_LABELS: Record<UrgencyLead, string> = {
  immediately: 'sofort',
  onDeadline: 'am Stichtag',
  oneDay: '1 Tag vorher',
  oneWeek: '1 Woche vorher',
  oneMonth: '1 Monat vorher',
  oneQuarter: '¼ Jahr vorher',
  halfYear: '½ Jahr vorher',
  oneYear: '1 Jahr vorher',
}

export const REPEAT_RHYTHM_LABELS: Record<RepeatRhythm, string> = {
  weekly: 'wöchentlich',
  monthly: 'monatlich',
  quarterly: 'vierteljährlich',
  halfYearly: 'halbjährlich',
  yearly: 'jährlich',
}

export function taskDeletionHeading(name: string): string {
  return `Aufgabe ${name} löschen?`
}

export const TASK_DELETION_EXPLANATION = 'Sie verschwindet auf allen Geräten.'

export function taskDeletedAnnouncement(name: string): string {
  return `Aufgabe ${name} gelöscht.`
}

export function sortListHeading(name: string): string {
  return `${name} sortieren`
}

export const URGENT_SORT_HEADING = `${URGENT_AREA_NAME} sortieren`

export function taskWithOriginLabel(
  name: string,
  folderName: string,
  listName: string,
): string {
  return `${name}, ${folderName}, ${listName}`
}

export function taskPositionLabel(position: number, count: number): string {
  return `Position ${position} von ${count}`
}

export const TASK_ORDER_RESET_ANNOUNCEMENT = 'Reihenfolge zurückgesetzt.'

export function reopenTasksHeading(listName: string, count: number): string {
  return `${taskCountLabel(count)} in ${listName} wieder öffnen?`
}

export const REOPEN_TASKS_EXPLANATION =
  'Sie stehen auf allen Geräten wieder unter „offen“.'

export function tasksReopenedAnnouncement(count: number): string {
  return `${taskCountLabel(count)} wieder geöffnet.`
}

export function reopenListsHeading(folderName: string, count: number): string {
  return `${listCountLabel(count)} in ${folderName} wieder öffnen?`
}

export const REOPEN_LISTS_EXPLANATION =
  'Ihre Aufgaben stehen auf allen Geräten wieder unter „offen“.'

export function listsReopenedAnnouncement(count: number): string {
  return `${listCountLabel(count)} wieder geöffnet.`
}
