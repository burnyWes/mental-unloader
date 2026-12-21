import { describe, expect, it } from 'vitest'
import {
  folderCreatedAnnouncement,
  folderDeletedAnnouncement,
  folderDeletedElsewhereAnnouncement,
  folderDeletionExplanation,
  folderDeletionHeading,
  folderSavedAnnouncement,
  folderSummaryLabel,
  listCompletedAnnouncement,
  listCountLabel,
  listCreatedAnnouncement,
  listDeletedAnnouncement,
  listDeletedElsewhereAnnouncement,
  listDeletionExplanation,
  listDeletionHeading,
  listMovedAnnouncement,
  listSavedAnnouncement,
  completedOnLabel,
  completionCountLabel,
  deadlineLabel,
  openTaskSummaryLabel,
  overdueLabel,
  recurringCompletedLabel,
  recurringTaskCompletedAnnouncement,
  recurringTaskCompletionExplanation,
  listsReopenedAnnouncement,
  REOPEN_LISTS_EXPLANATION,
  REOPEN_TASKS_EXPLANATION,
  reopenListsHeading,
  reopenTasksHeading,
  shortCompletionCountOf,
  sortListHeading,
  tasksReopenedAnnouncement,
  TASK_ORDER_RESET_ANNOUNCEMENT,
  taskPositionLabel,
  taskWithOriginLabel,
  URGENT_SORT_HEADING,
  REPEAT_RHYTHM_LABELS,
  TASK_COMPLETION_EXPLANATION,
  TASK_DELETION_EXPLANATION,
  taskAlreadyCompletedAnnouncement,
  taskCompletedAnnouncement,
  taskCompletionHeading,
  taskCountLabel,
  taskCreatedAnnouncement,
  taskDeletedAnnouncement,
  taskDeletedElsewhereAnnouncement,
  taskDeletionHeading,
  taskMovedAnnouncement,
  taskNoLongerUrgentAnnouncement,
  taskReopenedAnnouncement,
  taskSavedAnnouncement,
  URGENCY_LEAD_LABELS,
  URGENT_AREA_NAME,
  urgentAreaLabel,
  WITH_DESCRIPTION_LABEL,
} from './announcements'

describe('task completion announcements', () => {
  it('asks before completing a task', () => {
    expect(taskCompletionHeading('Müll rausbringen')).toBe(
      'Müll rausbringen erledigen?',
    )
  })

  it('explains where a completed task goes', () => {
    expect(TASK_COMPLETION_EXPLANATION).toBe(
      'Sie wandert in die erledigten Aufgaben.',
    )
  })

  it('announces a completed task', () => {
    expect(taskCompletedAnnouncement('Müll rausbringen')).toBe(
      'Müll rausbringen erledigt.',
    )
  })

  it('announces a reopened task', () => {
    expect(taskReopenedAnnouncement('Müll rausbringen')).toBe(
      'Müll rausbringen wieder geöffnet.',
    )
  })

  it('announces a task completed on another device meanwhile', () => {
    expect(taskAlreadyCompletedAnnouncement('Müll rausbringen')).toBe(
      'Müll rausbringen wurde schon erledigt.',
    )
  })

  it('names the day a task was completed', () => {
    expect(completedOnLabel(new Date(2026, 9, 10, 9, 0).getTime())).toBe(
      'erledigt am 10. Oktober',
    )
  })
})

describe('recurring task completion announcements', () => {
  it('names the next deadline before completing', () => {
    expect(recurringTaskCompletionExplanation('2026-10-22', '2026-10-10')).toBe(
      'Der nächste Stichtag ist der 22. Oktober.',
    )
  })

  it('names the year of a next deadline in another year', () => {
    expect(recurringTaskCompletionExplanation('2027-01-05', '2026-10-10')).toBe(
      'Der nächste Stichtag ist der 5. Januar 2027.',
    )
  })

  it('announces a completed recurring task with its next deadline', () => {
    expect(
      recurringTaskCompletedAnnouncement(
        'Müll rausbringen',
        '2026-10-22',
        '2026-10-10',
      ),
    ).toBe('Müll rausbringen erledigt, nächster Stichtag 22. Oktober.')
  })

  it.each([
    [1, '1 mal erledigt'],
    [3, '3 mal erledigt'],
  ])('counts %i completions as %s', (count, label) => {
    expect(completionCountLabel(count)).toBe(label)
  })

  it('names the count and the last completion', () => {
    expect(
      recurringCompletedLabel(3, new Date(2026, 9, 10, 9, 0).getTime()),
    ).toBe('3 mal erledigt, zuletzt am 10. Oktober')
  })

  it('shows the count of completions briefly', () => {
    expect(shortCompletionCountOf(3)).toBe('3× erledigt')
  })
})

describe('deadline labels', () => {
  it('names the deadline of the running year', () => {
    expect(deadlineLabel('2026-10-17', '2026-10-10')).toBe(
      'Stichtag 17. Oktober',
    )
  })

  it('names the year of a deadline in another year', () => {
    expect(deadlineLabel('2027-01-17', '2026-10-10')).toBe(
      'Stichtag 17. Januar 2027',
    )
  })
})

describe('overdue labels', () => {
  it('names the day a task has been overdue since', () => {
    expect(overdueLabel('2026-10-08', '2026-10-10')).toBe(
      'überfällig seit 8. Oktober',
    )
  })
})

describe('urgency lead labels', () => {
  it.each([
    ['immediately', 'sofort'],
    ['onDeadline', 'am Stichtag'],
    ['oneDay', '1 Tag vorher'],
    ['oneWeek', '1 Woche vorher'],
    ['oneMonth', '1 Monat vorher'],
    ['oneQuarter', '¼ Jahr vorher'],
    ['halfYear', '½ Jahr vorher'],
    ['oneYear', '1 Jahr vorher'],
  ] as const)('names %s as %s', (lead, label) => {
    expect(URGENCY_LEAD_LABELS[lead]).toBe(label)
  })
})

describe('repeat rhythm labels', () => {
  it.each([
    ['weekly', 'wöchentlich'],
    ['monthly', 'monatlich'],
    ['quarterly', 'vierteljährlich'],
    ['halfYearly', 'halbjährlich'],
    ['yearly', 'jährlich'],
  ] as const)('names %s as %s', (rhythm, label) => {
    expect(REPEAT_RHYTHM_LABELS[rhythm]).toBe(label)
  })
})

describe('task deletion announcements', () => {
  it('asks before deleting a task', () => {
    expect(taskDeletionHeading('Müll rausbringen')).toBe(
      'Aufgabe Müll rausbringen löschen?',
    )
  })

  it('explains that a deleted task vanishes everywhere', () => {
    expect(TASK_DELETION_EXPLANATION).toBe(
      'Sie verschwindet auf allen Geräten.',
    )
  })

  it('announces a task deleted here', () => {
    expect(taskDeletedAnnouncement('Müll rausbringen')).toBe(
      'Aufgabe Müll rausbringen gelöscht.',
    )
  })
})

describe('folder announcements', () => {
  it('announces a created folder', () => {
    expect(folderCreatedAnnouncement('Familie')).toBe(
      'Ordner Familie angelegt.',
    )
  })

  it('announces a saved folder', () => {
    expect(folderSavedAnnouncement('Familie')).toBe(
      'Ordner Familie gespeichert.',
    )
  })

  it('announces a folder deleted here', () => {
    expect(folderDeletedAnnouncement('Familie')).toBe(
      'Ordner Familie gelöscht.',
    )
  })

  it('announces a folder deleted on another device', () => {
    expect(folderDeletedElsewhereAnnouncement('Familie')).toBe(
      'Ordner Familie wurde gelöscht.',
    )
  })

  it.each([
    [0, 0, 'Ordner Familie löschen?'],
    [1, 0, 'Ordner Familie mit 1 Liste löschen?'],
    [3, 0, 'Ordner Familie mit 3 Listen löschen?'],
    [1, 1, 'Ordner Familie mit 1 Liste und 1 Aufgabe löschen?'],
    [3, 17, 'Ordner Familie mit 3 Listen und 17 Aufgaben löschen?'],
  ])(
    'asks before deleting a folder with %i lists and %i tasks',
    (listCount, taskCount, asked) => {
      expect(folderDeletionHeading('Familie', listCount, taskCount)).toBe(asked)
    },
  )

  it('explains that a deleted folder vanishes everywhere', () => {
    expect(folderDeletionExplanation(0, 0)).toBe(
      'Er verschwindet auf allen Geräten.',
    )
  })

  it('explains that a deleted folder takes its lists along', () => {
    expect(folderDeletionExplanation(3, 0)).toBe(
      'Er verschwindet mitsamt seinen Listen auf allen Geräten.',
    )
  })

  it('explains that a deleted folder takes its lists and tasks along', () => {
    expect(folderDeletionExplanation(3, 17)).toBe(
      'Er verschwindet mitsamt seinen Listen und Aufgaben auf allen Geräten.',
    )
  })
})

describe('folderSummaryLabel', () => {
  it.each([
    [{ lists: 1, urgent: 0 }, '1 Liste'],
    [{ lists: 3, urgent: 0 }, '3 Listen'],
    [{ lists: 3, urgent: 1 }, '3 Listen, 1 dringend'],
    [{ lists: 3, urgent: 4 }, '3 Listen, 4 dringend'],
  ])('sums up %o as %s', (summary, label) => {
    expect(folderSummaryLabel(summary)).toBe(label)
  })
})

describe('list announcements', () => {
  it('counts a single list', () => {
    expect(listCountLabel(1)).toBe('1 Liste')
  })

  it('counts several lists', () => {
    expect(listCountLabel(2)).toBe('2 Listen')
  })

  it('announces a created list', () => {
    expect(listCreatedAnnouncement('Haushalt')).toBe('Liste Haushalt angelegt.')
  })

  it('announces a saved list', () => {
    expect(listSavedAnnouncement('Haushalt')).toBe(
      'Liste Haushalt gespeichert.',
    )
  })

  it('announces a list moved to another folder', () => {
    expect(listMovedAnnouncement('Haushalt', 'Garten')).toBe(
      'Liste Haushalt nach Garten verschoben.',
    )
  })

  it('announces a list deleted here', () => {
    expect(listDeletedAnnouncement('Haushalt')).toBe('Liste Haushalt gelöscht.')
  })

  it('announces a list whose last open task was completed', () => {
    expect(listCompletedAnnouncement('Umzug')).toBe('Liste Umzug erledigt.')
  })

  it('announces a list deleted on another device', () => {
    expect(listDeletedElsewhereAnnouncement('Haushalt')).toBe(
      'Liste Haushalt wurde gelöscht.',
    )
  })

  it.each([
    [0, 'Liste Haushalt löschen?'],
    [1, 'Liste Haushalt mit 1 Aufgabe löschen?'],
    [5, 'Liste Haushalt mit 5 Aufgaben löschen?'],
  ])('asks before deleting a list with %i tasks', (taskCount, asked) => {
    expect(listDeletionHeading('Haushalt', taskCount)).toBe(asked)
  })

  it('explains that a deleted list vanishes everywhere', () => {
    expect(listDeletionExplanation(0)).toBe(
      'Sie verschwindet auf allen Geräten.',
    )
  })

  it('explains that a deleted list takes its tasks along', () => {
    expect(listDeletionExplanation(5)).toBe(
      'Sie verschwindet mitsamt ihren Aufgaben auf allen Geräten.',
    )
  })

  it('counts the open tasks of a list without urgent ones', () => {
    expect(openTaskSummaryLabel({ open: 5, urgent: 0 })).toBe('5 offen')
  })

  it('counts the open and the urgent tasks of a list', () => {
    expect(openTaskSummaryLabel({ open: 5, urgent: 2 })).toBe(
      '5 offen, 2 dringend',
    )
  })
})

describe('task announcements', () => {
  it('counts a single task', () => {
    expect(taskCountLabel(1)).toBe('1 Aufgabe')
  })

  it('counts several tasks', () => {
    expect(taskCountLabel(5)).toBe('5 Aufgaben')
  })

  it('announces a created task', () => {
    expect(taskCreatedAnnouncement('Müll rausbringen')).toBe(
      'Aufgabe Müll rausbringen angelegt.',
    )
  })

  it('announces a saved task', () => {
    expect(taskSavedAnnouncement('Müll rausbringen')).toBe(
      'Aufgabe Müll rausbringen gespeichert.',
    )
  })

  it('announces a task moved to a list of a folder', () => {
    expect(taskMovedAnnouncement('Müll rausbringen', 'Garten', 'Beete')).toBe(
      'Aufgabe Müll rausbringen nach Garten, Beete verschoben.',
    )
  })

  it('announces a task deleted on another device', () => {
    expect(taskDeletedElsewhereAnnouncement('Müll rausbringen')).toBe(
      'Aufgabe Müll rausbringen wurde gelöscht.',
    )
  })
})

describe('urgent page announcements', () => {
  it('names the urgent area', () => {
    expect(URGENT_AREA_NAME).toBe('Dringend')
  })

  it.each([
    [0, 'Dringend'],
    [1, 'Dringend, 1 Aufgabe'],
    [3, 'Dringend, 3 Aufgaben'],
  ])('names the urgent area with %i urgent tasks %s', (count, label) => {
    expect(urgentAreaLabel(count)).toBe(label)
  })

  it('tells that a task left the urgent page', () => {
    expect(taskNoLongerUrgentAnnouncement('Reifen wechseln')).toBe(
      'Reifen wechseln ist nicht mehr dringend.',
    )
  })
})

describe('task row labels', () => {
  it('tells that a task has a description', () => {
    expect(WITH_DESCRIPTION_LABEL).toBe('mit Beschreibung')
  })
})

describe('custom task order texts', () => {
  it('names the sorting page after the list', () => {
    expect(sortListHeading('Haushalt')).toBe('Haushalt sortieren')
  })

  it('tells the position of a task among all', () => {
    expect(taskPositionLabel(2, 3)).toBe('Position 2 von 3')
  })

  it('names the sorting page of the urgent tasks', () => {
    expect(URGENT_SORT_HEADING).toBe('Dringend sortieren')
  })

  it('names a task together with its folder and list', () => {
    expect(taskWithOriginLabel('Reifen wechseln', 'Auto', 'Wartung')).toBe(
      'Reifen wechseln, Auto, Wartung',
    )
  })

  it('tells that the custom order was reset', () => {
    expect(TASK_ORDER_RESET_ANNOUNCEMENT).toBe('Reihenfolge zurückgesetzt.')
  })
})

describe('reopening all completed tasks of a list', () => {
  it('asks to reopen a single task', () => {
    expect(reopenTasksHeading('Haushalt', 1)).toBe(
      '1 Aufgabe in Haushalt wieder öffnen?',
    )
  })

  it('asks to reopen several tasks', () => {
    expect(reopenTasksHeading('Haushalt', 2)).toBe(
      '2 Aufgaben in Haushalt wieder öffnen?',
    )
  })

  it('explains where the tasks go', () => {
    expect(REOPEN_TASKS_EXPLANATION).toBe(
      'Sie stehen auf allen Geräten wieder unter „offen“.',
    )
  })

  it('announces a single reopened task', () => {
    expect(tasksReopenedAnnouncement(1)).toBe('1 Aufgabe wieder geöffnet.')
  })

  it('announces several reopened tasks', () => {
    expect(tasksReopenedAnnouncement(2)).toBe('2 Aufgaben wieder geöffnet.')
  })
})

describe('reopening all completed lists of a folder', () => {
  it('asks to reopen a single list', () => {
    expect(reopenListsHeading('Garten', 1)).toBe(
      '1 Liste in Garten wieder öffnen?',
    )
  })

  it('asks to reopen several lists', () => {
    expect(reopenListsHeading('Garten', 3)).toBe(
      '3 Listen in Garten wieder öffnen?',
    )
  })

  it('explains where the tasks of the lists go', () => {
    expect(REOPEN_LISTS_EXPLANATION).toBe(
      'Ihre Aufgaben stehen auf allen Geräten wieder unter „offen“.',
    )
  })

  it('announces a single reopened list', () => {
    expect(listsReopenedAnnouncement(1)).toBe('1 Liste wieder geöffnet.')
  })

  it('announces several reopened lists', () => {
    expect(listsReopenedAnnouncement(3)).toBe('3 Listen wieder geöffnet.')
  })
})
