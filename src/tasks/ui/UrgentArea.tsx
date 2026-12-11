import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import type { TaskOrderClient } from '../api/taskOrderClient'
import {
  taskDeletedElsewhereAnnouncement,
  taskNoLongerUrgentAnnouncement,
  TASK_ORDER_RESET_ANNOUNCEMENT,
  URGENT_SORT_HEADING,
} from '../domain/announcements'
import type { CalendarDay } from '../../shared/domain/calendarDay'
import { urgentTasksInCustomOrder, type UrgentTask } from '../domain/organizer'
import type { Task, TaskId } from '../domain/task'
import { moveTaskInOrder, type OrderStep } from '../domain/taskOrder'
import type { TaskFlowEntry } from './foldersAreaPage'
import { TaskFlow, type TaskFlowLeaveReason } from './TaskFlow'
import { TaskSortPage } from './TaskSortPage'
import {
  focusAfterLeaving,
  resolveUrgentAreaPage,
  URGENT_HEADING_FOCUS,
  type ShownUrgentAreaPage,
  type UrgentAreaPage,
} from './urgentAreaPage'
import { UrgentPage } from './UrgentPage'
import type { OrganizerState } from './useOrganizer'
import { useUrgentTaskOrder } from './useUrgentTaskOrder'

type ShownTaskPage = Extract<ShownUrgentAreaPage, { kind: 'task' }>

type UrgentAreaProps = {
  organizer: OrganizerState
  urgentTasks: readonly UrgentTask[]
  navigation: ReactNode
  announce: (text: string) => void
  today: CalendarDay
  now: () => Date
  taskOrderClient: TaskOrderClient
}

export function UrgentArea({
  organizer,
  urgentTasks,
  navigation,
  announce,
  today,
  now,
  taskOrderClient,
}: UrgentAreaProps) {
  const { slideBack, slideForward, playSound } = usePageSlide()
  const { customOrder, saveOrder, removeOrder } =
    useUrgentTaskOrder(taskOrderClient)
  const shownUrgentTasks = urgentTasksInCustomOrder(urgentTasks, customOrder)
  const [page, setPage] = useState<UrgentAreaPage>({
    kind: 'overview',
    focus: URGENT_HEADING_FOCUS,
  })
  const { shown, vanished } = resolveUrgentAreaPage(page, organizer)
  const shownTask = shown.kind === 'task' ? shown.task : null
  const lastKnownTaskName = useRef('')

  useEffect(() => {
    if (shownTask !== null) lastKnownTaskName.current = shownTask.name
  }, [shownTask])

  useEffect(() => {
    if (vanished)
      announce(taskDeletedElsewhereAnnouncement(lastKnownTaskName.current))
  }, [vanished, announce])

  function openTask(task: Task, entry: TaskFlowEntry) {
    setPage({
      kind: 'task',
      id: task.id,
      entry,
      openedAt: shownUrgentTasks.findIndex((each) => each.task.id === task.id),
    })
  }

  function leaveTask(shownPage: ShownTaskPage, reason: TaskFlowLeaveReason) {
    const { focus, noLongerUrgent } = focusAfterLeaving(
      shownPage.task,
      shownUrgentTasks,
      shownPage.openedAt,
      reason,
    )
    setPage({ kind: 'overview', focus })
    if (noLongerUrgent)
      announce(taskNoLongerUrgentAnnouncement(shownPage.task.name))
  }

  function moveTask(id: TaskId, step: OrderStep): boolean {
    const moved = moveTaskInOrder(
      shownUrgentTasks.map(({ task }) => task.id),
      id,
      step,
    )
    if (moved === null) return false
    saveOrder(moved)
    return true
  }

  function resetTaskOrder() {
    removeOrder()
    announce(TASK_ORDER_RESET_ANNOUNCEMENT)
    playSound('confirm')
  }

  function showOverview() {
    setPage({ kind: 'overview', focus: URGENT_HEADING_FOCUS })
  }

  if (shown.kind === 'sort')
    return (
      <TaskSortPage
        heading={URGENT_SORT_HEADING}
        rows={shownUrgentTasks.map(({ task, list, folder }) => ({
          task,
          origin: { folderName: folder.name, listName: list.name },
        }))}
        onMove={moveTask}
        canReset={customOrder !== null}
        onReset={resetTaskOrder}
        onDone={() => slideBack(showOverview, 'confirm')}
        onBack={() => slideBack(showOverview)}
      />
    )

  if (shown.kind === 'task')
    return (
      <TaskFlow
        key={shown.task.id}
        task={shown.task}
        list={shown.list}
        folder={shown.folder}
        organizer={organizer}
        today={today}
        now={now}
        entry={shown.entry}
        announce={announce}
        onLeave={(reason) => leaveTask(shown, reason)}
      />
    )

  return (
    <UrgentPage
      navigation={navigation}
      urgentTasks={shownUrgentTasks}
      today={today}
      focus={shown.focus}
      onOpenTask={(task) => slideForward(() => openTask(task, 'overview'))}
      onCompleteTask={(task) =>
        slideForward(() => openTask(task, 'completion'))
      }
      onSort={() => slideForward(() => setPage({ kind: 'sort' }))}
    />
  )
}
