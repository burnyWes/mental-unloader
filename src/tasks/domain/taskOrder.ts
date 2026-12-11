import {
  hasCompletions,
  isOpen,
  lastCompletion,
  type Task,
  type TaskId,
} from './task'

export type CustomTaskOrder = readonly TaskId[]

export type OrderStep = 'up' | 'down'

function urgencyRank(task: Task): number {
  switch (task.due.kind) {
    case 'urgent':
      return 0
    case 'deadline':
      return 1
    case 'someday':
      return 2
  }
}

function sortDayOf(task: Task): string {
  switch (task.due.kind) {
    case 'urgent':
      return task.due.since
    case 'deadline':
      return task.due.deadline
    case 'someday':
      return ''
  }
}

function byUrgencyThenAge(one: Task, other: Task): number {
  return (
    urgencyRank(one) - urgencyRank(other) ||
    sortDayOf(one).localeCompare(sortDayOf(other)) ||
    one.createdAt - other.createdAt ||
    one.id.localeCompare(other.id)
  )
}

function byLatestCompletion(one: Task, other: Task): number {
  return (
    (lastCompletion(other) ?? 0) - (lastCompletion(one) ?? 0) ||
    one.id.localeCompare(other.id)
  )
}

export function openTasksInOrder(tasks: readonly Task[]): readonly Task[] {
  return tasks.filter(isOpen).sort(byUrgencyThenAge)
}

export function completedTasksInOrder(tasks: readonly Task[]): readonly Task[] {
  return tasks.filter(hasCompletions).sort(byLatestCompletion)
}

export function inCustomOrder<Item extends object>(
  automaticOrder: readonly Item[],
  customOrder: CustomTaskOrder,
  idOf: (item: Item) => TaskId,
): readonly Item[] {
  const byId = new Map(automaticOrder.map((item) => [idOf(item), item]))
  const shown = [...new Set(customOrder)].flatMap((id) => {
    const item = byId.get(id)
    return item === undefined ? [] : [item]
  })
  const placed = new Set(shown.map(idOf))
  automaticOrder.forEach((item, index) => {
    if (placed.has(idOf(item))) return
    const predecessor = index === 0 ? null : automaticOrder[index - 1]
    const place = predecessor === null ? 0 : shown.indexOf(predecessor) + 1
    shown.splice(place, 0, item)
    placed.add(idOf(item))
  })
  return shown
}

export function openTasksInCustomOrder(
  tasks: readonly Task[],
  customOrder: CustomTaskOrder | null,
): readonly Task[] {
  const automaticOrder = openTasksInOrder(tasks)
  if (customOrder === null) return automaticOrder
  return inCustomOrder(automaticOrder, customOrder, (task) => task.id)
}

export function moveTaskInOrder(
  order: CustomTaskOrder,
  id: TaskId,
  step: OrderStep,
): CustomTaskOrder | null {
  const from = order.indexOf(id)
  if (from === -1) return null
  const to = step === 'up' ? from - 1 : from + 1
  if (to < 0 || to >= order.length) return null
  const moved = [...order]
  moved[from] = order[to]
  moved[to] = id
  return moved
}
