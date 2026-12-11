import { describe, expect, it } from 'vitest'
import type { Due, Task } from './task'
import {
  completedTasksInOrder,
  inCustomOrder,
  moveTaskInOrder,
  openTasksInCustomOrder,
  openTasksInOrder,
} from './taskOrder'

const SOMEDAY: Due = { kind: 'someday' }

function urgentSince(since: string): Due {
  return { kind: 'urgent', since }
}

function deadlineOn(deadline: string): Due {
  return { kind: 'deadline', deadline, urgentFrom: 'oneWeek', repetition: null }
}

function task(
  name: string,
  due: Due,
  createdAt: number,
  completions: readonly number[] = [],
): Task {
  return {
    id: name,
    listId: 'list-1',
    name,
    description: '',
    due,
    createdAt,
    completions,
  }
}

function namesOf(tasks: readonly Task[]) {
  return tasks.map((each) => each.name)
}

describe('openTasksInOrder', () => {
  it('puts urgent tasks before someday tasks', () => {
    const tasks = [
      task('Keller', SOMEDAY, 1),
      task('Müll', urgentSince('2026-10-10'), 2),
    ]

    expect(namesOf(openTasksInOrder(tasks))).toEqual(['Müll', 'Keller'])
  })

  it('puts deadline tasks between urgent and someday tasks', () => {
    const tasks = [
      task('Keller', SOMEDAY, 1),
      task('Reifen', deadlineOn('2026-10-17'), 2),
      task('Müll', urgentSince('2026-10-10'), 3),
    ]

    expect(namesOf(openTasksInOrder(tasks))).toEqual([
      'Müll',
      'Reifen',
      'Keller',
    ])
  })

  it('orders deadline tasks by their deadline across the turn of the year', () => {
    const tasks = [
      task('Januar', deadlineOn('2027-01-01'), 1),
      task('Silvester', deadlineOn('2026-12-31'), 2),
    ]

    expect(namesOf(openTasksInOrder(tasks))).toEqual(['Silvester', 'Januar'])
  })

  it('orders tasks with the same deadline by their creation', () => {
    const tasks = [
      task('später', deadlineOn('2026-10-17'), 9),
      task('früher', deadlineOn('2026-10-17'), 3),
    ]

    expect(namesOf(openTasksInOrder(tasks))).toEqual(['früher', 'später'])
  })

  it('orders urgent tasks by the day they became urgent', () => {
    const tasks = [
      task('neu', urgentSince('2026-10-10'), 1),
      task('alt', urgentSince('2026-10-01'), 2),
    ]

    expect(namesOf(openTasksInOrder(tasks))).toEqual(['alt', 'neu'])
  })

  it('orders tasks urgent since the same day by their creation', () => {
    const tasks = [
      task('später', urgentSince('2026-10-10'), 9),
      task('früher', urgentSince('2026-10-10'), 3),
    ]

    expect(namesOf(openTasksInOrder(tasks))).toEqual(['früher', 'später'])
  })

  it('orders someday tasks by their creation', () => {
    const tasks = [task('später', SOMEDAY, 9), task('früher', SOMEDAY, 3)]

    expect(namesOf(openTasksInOrder(tasks))).toEqual(['früher', 'später'])
  })

  it('leaves out completed tasks', () => {
    const tasks = [task('offen', SOMEDAY, 1), task('erledigt', SOMEDAY, 2, [5])]

    expect(namesOf(openTasksInOrder(tasks))).toEqual(['offen'])
  })
})

describe('a completed recurring task', () => {
  const recurring = task(
    'Müll',
    {
      kind: 'deadline',
      deadline: '2026-10-17',
      urgentFrom: 'oneWeek',
      repetition: { rhythm: 'weekly', anchorDay: 17 },
    },
    1,
    [5],
  )

  it('stays among the open tasks', () => {
    expect(namesOf(openTasksInOrder([recurring]))).toEqual(['Müll'])
  })

  it('also shows among the completed tasks', () => {
    expect(namesOf(completedTasksInOrder([recurring]))).toEqual(['Müll'])
  })
})

describe('completedTasksInOrder', () => {
  it('shows only completed tasks, the latest completed first', () => {
    const tasks = [
      task('früh erledigt', SOMEDAY, 1, [10]),
      task('offen', SOMEDAY, 2),
      task('spät erledigt', SOMEDAY, 3, [5, 20]),
    ]

    expect(namesOf(completedTasksInOrder(tasks))).toEqual([
      'spät erledigt',
      'früh erledigt',
    ])
  })
})

describe('openTasksInCustomOrder', () => {
  const a = task('A', SOMEDAY, 1)
  const b = task('B', SOMEDAY, 2)
  const n = task('N', SOMEDAY, 3)
  const c = task('C', SOMEDAY, 4)
  const d = task('D', SOMEDAY, 5)

  it('shows the automatic order without a custom order', () => {
    const tasks = [
      task('Keller', SOMEDAY, 1),
      task('Müll', urgentSince('2026-10-10'), 2),
    ]

    expect(openTasksInCustomOrder(tasks, null)).toEqual(openTasksInOrder(tasks))
  })

  it('keeps the custom order even against urgency', () => {
    const tasks = [
      task('Keller', SOMEDAY, 1),
      task('Müll', urgentSince('2026-10-10'), 2),
    ]

    expect(namesOf(openTasksInCustomOrder(tasks, ['Keller', 'Müll']))).toEqual([
      'Keller',
      'Müll',
    ])
  })

  it('puts a missing task right behind its automatic predecessor', () => {
    expect(
      namesOf(openTasksInCustomOrder([a, b, n, c, d], ['C', 'A', 'B', 'D'])),
    ).toEqual(['C', 'A', 'B', 'N', 'D'])
  })

  it('puts a missing task without automatic predecessor first', () => {
    const first = task('N', SOMEDAY, 0)

    expect(
      namesOf(
        openTasksInCustomOrder([a, b, first, c, d], ['C', 'A', 'B', 'D']),
      ),
    ).toEqual(['N', 'C', 'A', 'B', 'D'])
  })

  it('keeps several missing tasks in their automatic order', () => {
    const second = task('M', SOMEDAY, 3.5)

    expect(
      namesOf(
        openTasksInCustomOrder([a, b, n, second, c, d], ['D', 'B', 'A', 'C']),
      ),
    ).toEqual(['D', 'B', 'N', 'M', 'A', 'C'])
  })

  it('ignores completed, deleted and foreign tasks', () => {
    const completed = task('erledigt', SOMEDAY, 6, [5])

    expect(
      namesOf(
        openTasksInCustomOrder(
          [a, b, completed],
          ['B', 'erledigt', 'weg', 'A', 'B'],
        ),
      ),
    ).toEqual(['B', 'A'])
  })

  it('keeps a completed recurring task at its own place', () => {
    const recurring = task(
      'Müll',
      {
        kind: 'deadline',
        deadline: '2026-10-17',
        urgentFrom: 'oneWeek',
        repetition: { rhythm: 'weekly', anchorDay: 17 },
      },
      9,
      [5],
    )

    expect(
      namesOf(openTasksInCustomOrder([a, b, recurring], ['A', 'B', 'Müll'])),
    ).toEqual(['A', 'B', 'Müll'])
  })
})

describe('inCustomOrder', () => {
  type Row = { label: string; taskId: string }

  function row(taskId: string): Row {
    return { label: `row of ${taskId}`, taskId }
  }

  it('orders any items by the task ids they carry', () => {
    const rows = [row('A'), row('B'), row('N'), row('C')]

    expect(
      inCustomOrder(rows, ['C', 'A', 'B'], (each) => each.taskId).map(
        (each) => each.label,
      ),
    ).toEqual(['row of C', 'row of A', 'row of B', 'row of N'])
  })
})

describe('moveTaskInOrder', () => {
  const order = ['A', 'B', 'C']

  it('moves a task up by one place', () => {
    expect(moveTaskInOrder(order, 'B', 'up')).toEqual(['B', 'A', 'C'])
  })

  it('moves a task down by one place', () => {
    expect(moveTaskInOrder(order, 'B', 'down')).toEqual(['A', 'C', 'B'])
  })

  it('refuses to move the first task up', () => {
    expect(moveTaskInOrder(order, 'A', 'up')).toBeNull()
  })

  it('refuses to move the last task down', () => {
    expect(moveTaskInOrder(order, 'C', 'down')).toBeNull()
  })

  it('refuses to move an unknown task', () => {
    expect(moveTaskInOrder(order, 'X', 'up')).toBeNull()
  })
})
