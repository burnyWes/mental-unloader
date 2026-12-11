import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { BackIcon } from '../../shared/ui/BackIcon'
import { BottomBar } from '../../shared/ui/BottomBar'
import { CheckIcon } from '../../shared/ui/CheckIcon'
import { ReopenIcon } from '../../shared/ui/ReopenIcon'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import { SpinButton, type SpinStep } from '../../shared/ui/SpinButton'
import { useHeadingFocus } from '../../shared/ui/useHeadingFocus'
import { taskPositionLabel, taskWithOriginLabel } from '../domain/announcements'
import type { Task, TaskId } from '../domain/task'
import type { OrderStep } from '../domain/taskOrder'
import type { TaskOrigin } from './TaskRow'

const ORDER_STEP_OF_SPIN_STEP: Record<SpinStep, OrderStep> = {
  1: 'up',
  [-1]: 'down',
}

function keepFocusWhereItIs(event: PointerEvent<HTMLButtonElement>) {
  event.preventDefault()
}

type MovedTask = { id: TaskId; move: number }

export type TaskSortRow = { task: Task; origin?: TaskOrigin }

function labelOf({ task, origin }: TaskSortRow): string {
  if (origin === undefined) return task.name
  return taskWithOriginLabel(task.name, origin.folderName, origin.listName)
}

type TaskSortPageProps = {
  heading: string
  rows: readonly TaskSortRow[]
  onMove: (id: TaskId, step: OrderStep) => boolean
  canReset: boolean
  onReset: () => void
  onDone: () => void
  onBack: () => void
}

export function TaskSortPage({
  heading: headingText,
  rows,
  onMove,
  canReset,
  onReset,
  onDone,
  onBack,
}: TaskSortPageProps) {
  const { playSound } = usePageSlide()
  const heading = useHeadingFocus()
  const spinButtons = useRef(new Map<TaskId, HTMLDivElement>())
  const [movedTask, setMovedTask] = useState<MovedTask | null>(null)

  useEffect(() => {
    if (movedTask !== null) spinButtons.current.get(movedTask.id)?.focus()
  }, [movedTask])

  function move(id: TaskId, step: OrderStep) {
    if (!onMove(id, step)) {
      playSound('refuse')
      return
    }
    playSound('arrow')
    setMovedTask((last) => ({ id, move: (last?.move ?? 0) + 1 }))
  }

  function reset() {
    onReset()
    setMovedTask(null)
    heading.current?.focus()
  }

  function keepSpinButton(id: TaskId) {
    return (spinButton: HTMLDivElement | null) => {
      if (spinButton === null) spinButtons.current.delete(id)
      else spinButtons.current.set(id, spinButton)
    }
  }

  return (
    <main className="page">
      <button type="button" className="backButton" onClick={onBack}>
        <BackIcon /> Zurück
      </button>
      <h1 ref={heading} tabIndex={-1}>
        {headingText}
      </h1>
      <ul className="folderList">
        {rows.map((row, index) => {
          const { task, origin } = row
          return (
            <li key={task.id} className="taskSortRow">
              <button
                type="button"
                className="stepButton"
                aria-hidden="true"
                tabIndex={-1}
                onPointerDown={keepFocusWhereItIs}
                onClick={() => move(task.id, 'up')}
              >
                ▲
              </button>
              <SpinButton
                ref={keepSpinButton(task.id)}
                label={labelOf(row)}
                value={index + 1}
                minimum={1}
                maximum={rows.length}
                valueText={taskPositionLabel(index + 1, rows.length)}
                onStep={(step) => move(task.id, ORDER_STEP_OF_SPIN_STEP[step])}
              >
                <span className="taskSortText">
                  <span className="taskSortName">{task.name}</span>
                  {origin !== undefined && (
                    <span className="taskRowOrigin" aria-hidden="true">
                      {origin.folderName} › {origin.listName}
                    </span>
                  )}
                </span>
              </SpinButton>
              <button
                type="button"
                className="stepButton"
                aria-hidden="true"
                tabIndex={-1}
                onPointerDown={keepFocusWhereItIs}
                onClick={() => move(task.id, 'down')}
              >
                ▼
              </button>
            </li>
          )
        })}
      </ul>
      <BottomBar>
        {canReset && (
          <button type="button" onClick={reset}>
            <ReopenIcon />
            Zurücksetzen
          </button>
        )}
        <button type="button" onClick={onDone}>
          <CheckIcon />
          Fertig
        </button>
      </BottomBar>
    </main>
  )
}
