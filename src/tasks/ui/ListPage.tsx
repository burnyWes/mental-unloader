import type { ReactNode } from 'react'
import { BackIcon } from '../../shared/ui/BackIcon'
import { PencilIcon } from '../../shared/ui/PencilIcon'
import { PlusIcon } from '../../shared/ui/PlusIcon'
import { useHeadingFocus } from '../../shared/ui/useHeadingFocus'
import type { CalendarDay } from '../../shared/domain/calendarDay'
import type { List } from '../domain/list'
import type { Task, TaskId } from '../domain/task'
import type { CustomTaskOrder } from '../domain/taskOrder'
import {
  tasksShownIn,
  type ListPageFocus,
  type StatusFilter,
} from './foldersAreaPage'
import { ReopenAllIcon } from './ReopenAllIcon'
import { SortIcon } from './SortIcon'
import { StatusFilterButtons } from './StatusFilterButtons'
import { TaskRow } from './TaskRow'
import { useTaskRowFocus, withoutRemovedTask } from './useTaskRowFocus'

const SORTABLE_TASK_COUNT = 2

const EMPTY_FILTER_TEXTS: Record<StatusFilter, string> = {
  open: 'Keine offenen Aufgaben.',
  completed: 'Noch nichts erledigt.',
}

function idOf(task: Task): TaskId {
  return task.id
}

type ListPageProps = {
  navigation: ReactNode
  list: List
  tasks: readonly Task[]
  customOrder: CustomTaskOrder | null
  today: CalendarDay
  filter: StatusFilter
  focus: ListPageFocus
  canReopenAll: boolean
  onBack: () => void
  onEdit: () => void
  onSort: () => void
  onReopenAll: () => void
  onFilter: (filter: StatusFilter) => void
  onCreateTask: () => void
  onOpenTask: (task: Task) => void
  onCompleteTask: (task: Task) => void
}

export function ListPage({
  navigation,
  list,
  tasks,
  customOrder,
  today,
  filter,
  focus,
  canReopenAll,
  onBack,
  onEdit,
  onSort,
  onReopenAll,
  onFilter,
  onCreateTask,
  onOpenTask,
  onCompleteTask,
}: ListPageProps) {
  const heading = useHeadingFocus()

  function rowsOf(kind: StatusFilter): readonly Task[] {
    const shown = tasksShownIn(kind, tasks, customOrder)
    return kind === filter ? withoutRemovedTask(shown, focus, idOf) : shown
  }

  const counts: Record<StatusFilter, number> = {
    open: rowsOf('open').length,
    completed: rowsOf('completed').length,
  }
  const rows = rowsOf(filter)
  const { openButton, completeButton } = useTaskRowFocus(
    rows.map(idOf),
    focus,
    heading,
  )

  const sortable = filter === 'open' && rows.length >= SORTABLE_TASK_COUNT
  const reopenable = filter === 'completed' && canReopenAll

  function emptyText(): string {
    if (counts.open + counts.completed === 0) return 'Noch keine Aufgaben.'
    return EMPTY_FILTER_TEXTS[filter]
  }

  return (
    <>
      {navigation}
      <main className="page pageBelowNavigation">
        <button type="button" className="backButton" onClick={onBack}>
          <BackIcon /> Zurück
        </button>
        <div className="pageHeader">
          <h1 ref={heading} tabIndex={-1}>
            {list.name}
          </h1>
          <div className="pageHeaderButtons">
            {sortable && (
              <button
                type="button"
                className="headerButton"
                aria-label="Aufgaben sortieren"
                onClick={onSort}
              >
                <SortIcon />
              </button>
            )}
            {reopenable && (
              <button
                type="button"
                className="headerButton"
                aria-label="Alle Aufgaben wieder öffnen"
                onClick={onReopenAll}
              >
                <ReopenAllIcon />
              </button>
            )}
            <button
              type="button"
              className="headerButton"
              aria-label="Liste bearbeiten"
              onClick={onEdit}
            >
              <PencilIcon />
            </button>
            <button
              type="button"
              className="headerButton"
              aria-label="Aufgabe anlegen"
              onClick={onCreateTask}
            >
              <PlusIcon />
            </button>
          </div>
        </div>
        <StatusFilterButtons
          chosen={filter}
          counts={counts}
          onChoose={onFilter}
        />
        <div className="filteredItems">
          {rows.length === 0 ? (
            <p>{emptyText()}</p>
          ) : (
            <ul className="folderList">
              {rows.map((task) => (
                <li key={task.id}>
                  <TaskRow
                    task={task}
                    shownAs={filter}
                    today={today}
                    onOpen={onOpenTask}
                    onComplete={filter === 'open' ? onCompleteTask : undefined}
                    openButton={openButton(task.id)}
                    completeButton={completeButton(task.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  )
}
