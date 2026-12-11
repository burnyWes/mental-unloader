import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { BackIcon } from '../../shared/ui/BackIcon'
import { BottomBar } from '../../shared/ui/BottomBar'
import { CheckIcon } from '../../shared/ui/CheckIcon'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import { SpinButton, type SpinStep } from '../../shared/ui/SpinButton'
import { useHeadingFocus } from '../../shared/ui/useHeadingFocus'
import { sortListHeading, taskPositionLabel } from '../domain/announcements'
import type { List } from '../domain/list'
import type { Task, TaskId } from '../domain/task'
import type { OrderStep } from '../domain/taskOrder'

const ORDER_STEP_OF_SPIN_STEP: Record<SpinStep, OrderStep> = {
  1: 'up',
  [-1]: 'down',
}

function keepFocusWhereItIs(event: PointerEvent<HTMLButtonElement>) {
  event.preventDefault()
}

type MovedTask = { id: TaskId; move: number }

type TaskSortPageProps = {
  list: List
  tasks: readonly Task[]
  onMove: (id: TaskId, step: OrderStep) => boolean
  onDone: () => void
  onBack: () => void
}

export function TaskSortPage({
  list,
  tasks,
  onMove,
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
        {sortListHeading(list.name)}
      </h1>
      <ul className="folderList">
        {tasks.map((task, index) => (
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
              label={task.name}
              value={index + 1}
              minimum={1}
              maximum={tasks.length}
              valueText={taskPositionLabel(index + 1, tasks.length)}
              onStep={(step) => move(task.id, ORDER_STEP_OF_SPIN_STEP[step])}
            >
              <span className="taskSortName">{task.name}</span>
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
        ))}
      </ul>
      <BottomBar>
        <button type="button" onClick={onDone}>
          <CheckIcon />
          Fertig
        </button>
      </BottomBar>
    </main>
  )
}
