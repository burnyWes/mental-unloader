import { useEffect, useState } from 'react'
import { ConfirmationPage } from '../../shared/ui/ConfirmationPage'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import {
  listCompletedAnnouncement,
  recurringTaskCompletedAnnouncement,
  recurringTaskCompletionExplanation,
  TASK_COMPLETION_EXPLANATION,
  TASK_DELETION_EXPLANATION,
  taskAlreadyCompletedAnnouncement,
  taskCompletedAnnouncement,
  taskCompletionHeading,
  taskDeletedAnnouncement,
  taskDeletionHeading,
  taskMovedAnnouncement,
  taskReopenedAnnouncement,
  taskSavedAnnouncement,
} from '../domain/announcements'
import type { CalendarDay } from '../../shared/domain/calendarDay'
import { createDescription } from '../../shared/domain/description'
import type { List } from '../domain/list'
import { createName } from '../../shared/domain/name'
import { completesList } from '../domain/organizer'
import { DEFAULT_REPEAT_RHYTHM } from '../domain/repetition'
import {
  DEFAULT_URGENCY_LEAD,
  dueAfterChange,
  endsRepetition,
  initialDeadlineOf,
  nextDeadlineOf,
  type Task,
} from '../domain/task'
import {
  dueChoiceOf,
  type TaskDraft,
  type TaskFlowEntry,
} from './foldersAreaPage'
import { TaskFormPage } from './TaskFormPage'
import {
  OVERVIEW_STEP,
  resolveTaskFlowStep,
  type CompletionAskedFrom,
  type ShownTask,
  type ShownTaskFlowStep,
  type TaskFlowStep,
} from './taskFlowStep'
import { TaskListSelect } from './TaskListSelect'
import { TaskPage } from './TaskPage'
import type { OrganizerState } from './useOrganizer'

export type TaskFlowLeaveReason = 'back' | 'cancelled' | 'completed' | 'deleted'

type ShownEditStep = Extract<ShownTaskFlowStep, { kind: 'edit' }>

function deadlineDraftOf(
  task: Task,
  today: CalendarDay,
): Pick<TaskDraft, 'deadline' | 'urgentFrom' | 'repeats' | 'rhythm'> {
  if (task.due.kind === 'deadline')
    return {
      deadline: task.due.deadline,
      urgentFrom: task.due.urgentFrom,
      repeats: task.due.repetition !== null,
      rhythm: task.due.repetition?.rhythm ?? DEFAULT_REPEAT_RHYTHM,
    }
  return {
    deadline: initialDeadlineOf(today),
    urgentFrom: DEFAULT_URGENCY_LEAD,
    repeats: false,
    rhythm: DEFAULT_REPEAT_RHYTHM,
  }
}

function draftOf(task: Task, today: CalendarDay): TaskDraft {
  return {
    name: task.name,
    description: task.description,
    dueKind: task.due.kind,
    ...deadlineDraftOf(task, today),
  }
}

function completionExplanationOf(task: Task, today: CalendarDay): string {
  const next = nextDeadlineOf(task, today)
  if (next === null) return TASK_COMPLETION_EXPLANATION
  return recurringTaskCompletionExplanation(next, today)
}

function completedAnnouncementOf(task: Task, today: CalendarDay): string {
  const next = nextDeadlineOf(task, today)
  if (next === null) return taskCompletedAnnouncement(task.name)
  return recurringTaskCompletedAnnouncement(task.name, next, today)
}

function completionAnnouncementOf(
  task: Task,
  list: List,
  closesList: boolean,
  today: CalendarDay,
): string {
  const taskAnnouncement = completedAnnouncementOf(task, today)
  if (!closesList) return taskAnnouncement
  return `${taskAnnouncement} ${listCompletedAnnouncement(list.name)}`
}

function firstStep(entry: TaskFlowEntry): TaskFlowStep {
  return entry === 'completion'
    ? { kind: 'confirmCompletion', from: 'row' }
    : OVERVIEW_STEP
}

type TaskFlowProps = ShownTask & {
  organizer: OrganizerState
  today: CalendarDay
  now: () => Date
  entry: TaskFlowEntry
  announce: (text: string) => void
  onLeave: (reason: TaskFlowLeaveReason) => void
  onMoved?: (list: List) => void
}

export function TaskFlow({
  task,
  list,
  folder,
  organizer,
  today,
  now,
  entry,
  announce,
  onLeave,
  onMoved,
}: TaskFlowProps) {
  const { slideBack, slideForward, playSound } = usePageSlide()
  const [step, setStep] = useState<TaskFlowStep>(() => firstStep(entry))
  const shownStep = resolveTaskFlowStep(step, { task, list, folder }, organizer)
  const alreadyCompleted =
    shownStep.kind === 'overview' && shownStep.alreadyCompleted

  useEffect(() => {
    if (alreadyCompleted) announce(taskAlreadyCompletedAnnouncement(task.name))
  }, [alreadyCompleted, announce, task.name])

  function save(
    { draft, targetList, targetFolder }: ShownEditStep,
    name: string,
    description: string,
  ) {
    const due = dueAfterChange(task.due, dueChoiceOf(draft), today)
    organizer.changeTask(
      task.id,
      { name, description, due },
      targetList.id,
      endsRepetition(task.due, due),
    )
    setStep(OVERVIEW_STEP)
    if (targetList.id === list.id) {
      announce(taskSavedAnnouncement(name))
      return
    }
    onMoved?.(targetList)
    announce(taskMovedAnnouncement(name, targetFolder.name, targetList.name))
  }

  function complete() {
    const closesList = completesList(organizer, task)
    onLeave('completed')
    organizer.completeTask(
      task.id,
      now().getTime(),
      nextDeadlineOf(task, today),
    )
    announce(completionAnnouncementOf(task, list, closesList, today))
  }

  function cancelCompletion(from: CompletionAskedFrom) {
    if (from === 'row') onLeave('cancelled')
    else setStep(OVERVIEW_STEP)
  }

  function reopen() {
    setStep(OVERVIEW_STEP)
    organizer.reopenTask(task.id)
    announce(taskReopenedAnnouncement(task.name))
  }

  function remove() {
    onLeave('deleted')
    organizer.removeTask(task.id)
    announce(taskDeletedAnnouncement(task.name))
  }

  switch (shownStep.kind) {
    case 'overview':
      return (
        <TaskPage
          task={task}
          list={list}
          folder={folder}
          today={today}
          onBack={() => slideBack(() => onLeave('back'))}
          onComplete={() =>
            slideForward(() =>
              setStep({ kind: 'confirmCompletion', from: 'overview' }),
            )
          }
          onReopen={() => {
            playSound('confirm')
            reopen()
          }}
          onEdit={() =>
            slideForward(() =>
              setStep({
                kind: 'edit',
                draft: draftOf(task, today),
                draftListId: null,
              }),
            )
          }
          onDelete={() =>
            slideForward(() => setStep({ kind: 'confirmDeletion' }))
          }
        />
      )

    case 'edit':
      return (
        <TaskFormPage
          heading="Aufgabe bearbeiten"
          draft={shownStep.draft}
          onDraftChange={(draft) =>
            setStep({
              kind: 'edit',
              draft,
              draftListId: shownStep.draftListId,
            })
          }
          onSave={() => {
            const name = createName(shownStep.draft.name)
            const description = createDescription(shownStep.draft.description)
            slideBack(() => save(shownStep, name, description), 'confirm')
          }}
          onBack={() => slideBack(() => setStep(OVERVIEW_STEP))}
          announce={announce}
        >
          <TaskListSelect
            organizer={organizer}
            value={shownStep.targetList.id}
            onChange={(draftListId) =>
              setStep({ kind: 'edit', draft: shownStep.draft, draftListId })
            }
          />
        </TaskFormPage>
      )

    case 'confirmCompletion':
      return (
        <ConfirmationPage
          heading={taskCompletionHeading(task.name)}
          explanation={completionExplanationOf(task, today)}
          confirmLabel="Erledigen"
          onConfirm={() => slideBack(complete, 'confirm')}
          onCancel={(sound) =>
            slideBack(() => cancelCompletion(shownStep.from), sound)
          }
        />
      )

    case 'confirmDeletion':
      return (
        <ConfirmationPage
          heading={taskDeletionHeading(task.name)}
          explanation={TASK_DELETION_EXPLANATION}
          confirmLabel="Löschen"
          onConfirm={() => slideBack(remove, 'confirm')}
          onCancel={(sound) => slideBack(() => setStep(OVERVIEW_STEP), sound)}
        />
      )
  }
}
