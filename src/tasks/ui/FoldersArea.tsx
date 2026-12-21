import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ConfirmationPage } from '../../shared/ui/ConfirmationPage'
import { directionBetween } from '../../shared/ui/pageSlide'
import { usePageSlide } from '../../shared/ui/PageSlideProvider'
import {
  folderCreatedAnnouncement,
  folderDeletedAnnouncement,
  folderDeletedElsewhereAnnouncement,
  folderDeletionExplanation,
  folderDeletionHeading,
  folderSavedAnnouncement,
  listCreatedAnnouncement,
  listDeletedAnnouncement,
  listDeletedElsewhereAnnouncement,
  listDeletionExplanation,
  listDeletionHeading,
  listMovedAnnouncement,
  listSavedAnnouncement,
  listsReopenedAnnouncement,
  REOPEN_LISTS_EXPLANATION,
  REOPEN_TASKS_EXPLANATION,
  reopenListsHeading,
  reopenTasksHeading,
  sortListHeading,
  taskCreatedAnnouncement,
  taskDeletedElsewhereAnnouncement,
  TASK_ORDER_RESET_ANNOUNCEMENT,
  tasksReopenedAnnouncement,
} from '../domain/announcements'
import type { TaskOrderClient } from '../api/taskOrderClient'
import type { CalendarDay } from '../../shared/domain/calendarDay'
import { createDescription } from '../../shared/domain/description'
import type { Folder, FolderId } from '../domain/folder'
import type { List, ListId } from '../domain/list'
import { createName } from '../../shared/domain/name'
import {
  completedListsOfFolder,
  folderSummaryOf,
  listCountOfFolder,
  listsOfFolder,
  openTaskSummaryOfList,
  reopenableTasksOfFolder,
  reopenableTasksOfList,
  taskCountOfList,
  tasksOfFolder,
  tasksOfList,
} from '../domain/organizer'
import {
  dueAfterChange,
  isRecurring,
  type Task,
  type TaskId,
} from '../domain/task'
import { moveTaskInOrder, type OrderStep } from '../domain/taskOrder'
import { FolderPage } from './FolderPage'
import { FolderSelect } from './FolderSelect'
import {
  dueChoiceOf,
  emptyTaskDraft,
  filterOf,
  FOLDER_HEADING_FOCUS,
  listFilterOf,
  listsShownIn,
  tasksShownIn,
  LIST_HEADING_FOCUS,
  OVERVIEW_HEADING_FOCUS,
  resolveFoldersAreaPage,
  STATUS_FILTER_ORDER,
  type FolderPageFocus,
  type FoldersAreaPage,
  type ListPageFocus,
  type ShownFoldersAreaPage,
  type StatusFilter,
  type TaskFlowEntry,
} from './foldersAreaPage'
import { FoldersPage, type FoldersOverviewFocus } from './FoldersPage'
import { ListPage } from './ListPage'
import { NameFormPage } from './NameFormPage'
import { TaskFlow, type TaskFlowLeaveReason } from './TaskFlow'
import { TaskFormPage } from './TaskFormPage'
import { TaskSortPage } from './TaskSortPage'
import type { OrganizerState } from './useOrganizer'
import { useTaskOrders } from './useTaskOrders'

type ShownListDraftPage = Extract<
  ShownFoldersAreaPage,
  { kind: 'editList' | 'confirmListDeletion' }
>

type ShownCreateTaskPage = Extract<ShownFoldersAreaPage, { kind: 'createTask' }>

type ShownListPage = Extract<ShownFoldersAreaPage, { kind: 'list' }>

type ShownTaskPage = Extract<ShownFoldersAreaPage, { kind: 'task' }>

function idsOf(identified: readonly { id: string }[]): readonly string[] {
  return identified.map((each) => each.id)
}

type FoldersAreaProps = {
  organizer: OrganizerState
  navigation: ReactNode
  announce: (text: string) => void
  today: CalendarDay
  now: () => Date
  taskOrderClient: TaskOrderClient
}

export function FoldersArea({
  organizer,
  navigation,
  announce,
  today,
  now,
  taskOrderClient,
}: FoldersAreaProps) {
  const { slideBack, slideForward, slideItems, playSound } = usePageSlide()
  const { customOrderOf, saveOrder, removeOrders } =
    useTaskOrders(taskOrderClient)
  const [page, setPage] = useState<FoldersAreaPage>({
    kind: 'overview',
    focus: OVERVIEW_HEADING_FOCUS,
  })
  const { shown, vanished } = resolveFoldersAreaPage(page, organizer)
  const shownFolder = 'folder' in shown ? shown.folder : null
  const shownList = 'list' in shown ? shown.list : null
  const shownTask = 'task' in shown ? shown.task : null
  const lastKnownFolderName = useRef('')
  const lastKnownListName = useRef('')
  const lastKnownTaskName = useRef('')

  function switchFilter(
    from: StatusFilter,
    to: StatusFilter,
    action: () => void,
  ) {
    const direction = directionBetween(
      STATUS_FILTER_ORDER.indexOf(from),
      STATUS_FILTER_ORDER.indexOf(to),
    )
    if (direction === null) action()
    else slideItems(direction, action)
  }

  useEffect(() => {
    if (shownFolder !== null) lastKnownFolderName.current = shownFolder.name
  }, [shownFolder])

  useEffect(() => {
    if (shownList !== null) lastKnownListName.current = shownList.name
  }, [shownList])

  useEffect(() => {
    if (shownTask !== null) lastKnownTaskName.current = shownTask.name
  }, [shownTask])

  useEffect(() => {
    if (vanished === 'folder')
      announce(folderDeletedElsewhereAnnouncement(lastKnownFolderName.current))
    if (vanished === 'list')
      announce(listDeletedElsewhereAnnouncement(lastKnownListName.current))
    if (vanished === 'task')
      announce(taskDeletedElsewhereAnnouncement(lastKnownTaskName.current))
  }, [vanished, announce])

  function showOverview(focus: FoldersOverviewFocus = OVERVIEW_HEADING_FOCUS) {
    setPage({ kind: 'overview', focus })
  }

  function showFolder(
    id: FolderId,
    filter: StatusFilter = 'open',
    focus: FolderPageFocus = FOLDER_HEADING_FOCUS,
  ) {
    setPage({ kind: 'folder', id, filter, focus })
  }

  function showList(
    list: List,
    folderId: FolderId = list.folderId,
    filter: StatusFilter = 'open',
    focus: ListPageFocus = LIST_HEADING_FOCUS,
  ) {
    setPage({ kind: 'list', id: list.id, folderId, filter, focus })
  }

  function showListDraft(
    kind: 'editList' | 'confirmListDeletion',
    shownDraft: ShownListDraftPage,
    changes: { draftName?: string; draftFolderId?: FolderId } = {},
  ) {
    setPage({
      kind,
      id: shownDraft.list.id,
      folderId: shownDraft.list.folderId,
      draftName: shownDraft.draftName,
      draftFolderId: shownDraft.draftFolderId,
      ...changes,
    })
  }

  function createFolder(name: string) {
    const id = organizer.addFolder(name)
    showOverview({ kind: 'arrivingFolder', id })
    announce(folderCreatedAnnouncement(name))
  }

  function renameFolder(folder: Folder, name: string) {
    organizer.renameFolder(folder.id, name)
    showFolder(folder.id)
    announce(folderSavedAnnouncement(name))
  }

  function deleteFolder(folder: Folder) {
    showOverview({
      kind: 'followingFolder',
      removedAt: organizer.folders.indexOf(folder),
      removedId: folder.id,
    })
    const listIds = idsOf(listsOfFolder(organizer, folder.id))
    removeOrders(listIds)
    organizer.removeFolder(
      folder.id,
      listIds,
      idsOf(tasksOfFolder(organizer, folder.id)),
    )
    announce(folderDeletedAnnouncement(folder.name))
  }

  function createList(folder: Folder, name: string) {
    const id = organizer.addList(folder.id, name)
    showFolder(folder.id, 'open', { kind: 'arrivingList', id })
    announce(listCreatedAnnouncement(name))
  }

  function saveList(shownDraft: ShownListDraftPage, name: string) {
    const { list, folder, targetFolder } = shownDraft
    organizer.changeList(list.id, name, targetFolder.id)
    showList(list, targetFolder.id)
    announce(
      targetFolder.id === folder.id
        ? listSavedAnnouncement(name)
        : listMovedAnnouncement(name, targetFolder.name),
    )
  }

  function deleteList(list: List) {
    const filter = listFilterOf(organizer, list.id)
    showFolder(list.folderId, filter, {
      kind: 'followingList',
      removedAt: listsShownIn(filter, organizer, list.folderId).indexOf(list),
      removedId: list.id,
    })
    removeOrders([list.id])
    organizer.removeList(list.id, idsOf(tasksOfList(organizer, list.id)))
    announce(listDeletedAnnouncement(list.name))
  }

  function createTask(
    shownPage: ShownCreateTaskPage,
    name: string,
    description: string,
  ) {
    const { list, folder, draft } = shownPage
    const id = organizer.addTask({
      listId: list.id,
      name,
      description,
      due: dueAfterChange(null, dueChoiceOf(draft), today),
      createdAt: now().getTime(),
    })
    showList(list, folder.id, 'open', { kind: 'arrivingTask', id })
    announce(taskCreatedAnnouncement(name))
  }

  function openTask(
    shownPage: ShownListPage,
    task: Task,
    entry: TaskFlowEntry,
  ) {
    setPage({
      kind: 'task',
      id: task.id,
      listId: shownPage.list.id,
      folderId: shownPage.folder.id,
      filter: shownPage.filter,
      entry,
    })
  }

  function tasksShownInList(filter: StatusFilter, listId: ListId) {
    return tasksShownIn(
      filter,
      tasksOfList(organizer, listId),
      customOrderOf(listId),
    )
  }

  function followingTask(task: Task, filter: StatusFilter): ListPageFocus {
    const shownTasks = tasksShownInList(filter, task.listId)
    return {
      kind: 'followingTask',
      removedAt: shownTasks.findIndex((each) => each.id === task.id),
      removedId: task.id,
    }
  }

  function followingPlace(task: Task): ListPageFocus {
    const shownTasks = tasksShownInList('open', task.listId)
    return {
      kind: 'followingPlace',
      at: shownTasks.findIndex((each) => each.id === task.id),
      completedId: task.id,
    }
  }

  function leaveCompletedRecurringTask(shownPage: ShownTaskPage) {
    const { task, list, folder, filter } = shownPage
    if (filter === 'completed') {
      showList(list, folder.id, 'completed', {
        kind: 'returningTask',
        id: task.id,
        button: 'open',
      })
      return
    }
    showList(list, folder.id, 'open', followingPlace(task))
  }

  function leaveTask(shownPage: ShownTaskPage, reason: TaskFlowLeaveReason) {
    const { task, list, folder } = shownPage
    const returnFilter = filterOf(task, shownPage.filter)
    switch (reason) {
      case 'back':
        showList(list, folder.id, returnFilter, {
          kind: 'returningTask',
          id: task.id,
          button: 'open',
        })
        return
      case 'cancelled':
        showList(list, folder.id, 'open', {
          kind: 'returningTask',
          id: task.id,
          button: 'complete',
        })
        return
      case 'completed':
        if (isRecurring(task)) {
          leaveCompletedRecurringTask(shownPage)
          return
        }
        showList(list, folder.id, 'open', followingTask(task, 'open'))
        return
      case 'deleted':
        showList(
          list,
          folder.id,
          returnFilter,
          followingTask(task, returnFilter),
        )
    }
  }

  function moveTask(list: List, id: TaskId, step: OrderStep): boolean {
    const moved = moveTaskInOrder(
      idsOf(tasksShownInList('open', list.id)),
      id,
      step,
    )
    if (moved === null) return false
    saveOrder(list.id, moved)
    return true
  }

  function resetTaskOrder(list: List) {
    removeOrders([list.id])
    announce(TASK_ORDER_RESET_ANNOUNCEMENT)
    playSound('confirm')
  }

  function reopenAllTasks(list: List, folderId: FolderId) {
    const reopenable = idsOf(reopenableTasksOfList(organizer, list.id))
    if (reopenable.length > 0) organizer.reopenTasks(reopenable)
    showList(list, folderId, 'open')
    if (reopenable.length > 0)
      announce(tasksReopenedAnnouncement(reopenable.length))
  }

  function reopenAllLists(folder: Folder) {
    const reopenedListCount = completedListsOfFolder(
      organizer,
      folder.id,
    ).length
    const reopenable = idsOf(reopenableTasksOfFolder(organizer, folder.id))
    if (reopenable.length > 0) organizer.reopenTasks(reopenable)
    showFolder(folder.id, 'open')
    if (reopenedListCount > 0)
      announce(listsReopenedAnnouncement(reopenedListCount))
  }

  function followMovedTask(movedTo: List) {
    setPage((current) =>
      current.kind === 'task'
        ? { ...current, listId: movedTo.id, folderId: movedTo.folderId }
        : current,
    )
  }

  switch (shown.kind) {
    case 'create':
      return (
        <NameFormPage
          heading="Ordner anlegen"
          name={shown.draftName}
          onNameChange={(draftName) => setPage({ kind: 'create', draftName })}
          onSave={() => {
            const name = createName(shown.draftName)
            slideBack(() => createFolder(name), 'confirm')
          }}
          onBack={() => slideBack(() => showOverview())}
          announce={announce}
        />
      )

    case 'folder':
      return (
        <FolderPage
          navigation={navigation}
          folder={shown.folder}
          listsByFilter={{
            open: listsShownIn('open', organizer, shown.folder.id),
            completed: listsShownIn('completed', organizer, shown.folder.id),
          }}
          filter={shown.filter}
          openTaskSummary={(listId) =>
            openTaskSummaryOfList(organizer, listId, today)
          }
          focus={shown.focus}
          canReopenAll={
            completedListsOfFolder(organizer, shown.folder.id).length > 0
          }
          onReopenAll={() =>
            slideForward(() =>
              setPage({ kind: 'confirmReopenFolder', id: shown.folder.id }),
            )
          }
          onBack={() => slideBack(() => showOverview())}
          onFilter={(filter) =>
            switchFilter(shown.filter, filter, () =>
              showFolder(shown.folder.id, filter),
            )
          }
          onEdit={() =>
            slideForward(() =>
              setPage({
                kind: 'edit',
                id: shown.folder.id,
                draftName: shown.folder.name,
              }),
            )
          }
          onCreateList={() =>
            slideForward(() =>
              setPage({
                kind: 'createList',
                folderId: shown.folder.id,
                draftName: '',
              }),
            )
          }
          onOpenList={(list) => slideForward(() => showList(list))}
        />
      )

    case 'edit':
      return (
        <NameFormPage
          heading="Ordner bearbeiten"
          name={shown.draftName}
          onNameChange={(draftName) =>
            setPage({ kind: 'edit', id: shown.folder.id, draftName })
          }
          onSave={() => {
            const name = createName(shown.draftName)
            slideBack(() => renameFolder(shown.folder, name), 'confirm')
          }}
          onBack={() => slideBack(() => showFolder(shown.folder.id))}
          onDelete={() =>
            slideForward(() =>
              setPage({
                kind: 'confirmDeletion',
                id: shown.folder.id,
                draftName: shown.draftName,
              }),
            )
          }
          announce={announce}
        />
      )

    case 'confirmDeletion': {
      const listCount = listCountOfFolder(organizer, shown.folder.id)
      const taskCount = tasksOfFolder(organizer, shown.folder.id).length
      return (
        <ConfirmationPage
          heading={folderDeletionHeading(
            shown.folder.name,
            listCount,
            taskCount,
          )}
          explanation={folderDeletionExplanation(listCount, taskCount)}
          confirmLabel="Löschen"
          onConfirm={() =>
            slideBack(() => deleteFolder(shown.folder), 'confirm')
          }
          onCancel={(sound) =>
            slideBack(
              () =>
                setPage({
                  kind: 'edit',
                  id: shown.folder.id,
                  draftName: shown.draftName,
                }),
              sound,
            )
          }
        />
      )
    }

    case 'createList':
      return (
        <NameFormPage
          heading="Liste anlegen"
          name={shown.draftName}
          onNameChange={(draftName) =>
            setPage({
              kind: 'createList',
              folderId: shown.folder.id,
              draftName,
            })
          }
          onSave={() => {
            const name = createName(shown.draftName)
            slideBack(() => createList(shown.folder, name), 'confirm')
          }}
          onBack={() => slideBack(() => showFolder(shown.folder.id))}
          announce={announce}
        />
      )

    case 'list':
      return (
        <ListPage
          navigation={navigation}
          list={shown.list}
          tasks={tasksOfList(organizer, shown.list.id)}
          customOrder={customOrderOf(shown.list.id)}
          today={today}
          filter={shown.filter}
          focus={shown.focus}
          canReopenAll={
            reopenableTasksOfList(organizer, shown.list.id).length > 0
          }
          onReopenAll={() =>
            slideForward(() =>
              setPage({
                kind: 'confirmReopenList',
                id: shown.list.id,
                folderId: shown.folder.id,
              }),
            )
          }
          onFilter={(filter) =>
            switchFilter(shown.filter, filter, () =>
              showList(shown.list, shown.folder.id, filter, LIST_HEADING_FOCUS),
            )
          }
          onBack={() =>
            slideBack(() =>
              showFolder(
                shown.folder.id,
                listFilterOf(organizer, shown.list.id),
                { kind: 'returningList', id: shown.list.id },
              ),
            )
          }
          onEdit={() =>
            slideForward(() =>
              setPage({
                kind: 'editList',
                id: shown.list.id,
                folderId: shown.list.folderId,
                draftName: shown.list.name,
                draftFolderId: null,
              }),
            )
          }
          onSort={() =>
            slideForward(() =>
              setPage({
                kind: 'sortList',
                id: shown.list.id,
                folderId: shown.folder.id,
              }),
            )
          }
          onCreateTask={() =>
            slideForward(() =>
              setPage({
                kind: 'createTask',
                listId: shown.list.id,
                folderId: shown.folder.id,
                filter: shown.filter,
                draft: emptyTaskDraft(today),
              }),
            )
          }
          onOpenTask={(task) =>
            slideForward(() => openTask(shown, task, 'overview'))
          }
          onCompleteTask={(task) =>
            slideForward(() => openTask(shown, task, 'completion'))
          }
        />
      )

    case 'task':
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
          onMoved={followMovedTask}
        />
      )

    case 'createTask':
      return (
        <TaskFormPage
          heading="Aufgabe anlegen"
          draft={shown.draft}
          onDraftChange={(draft) =>
            setPage({
              kind: 'createTask',
              listId: shown.list.id,
              folderId: shown.folder.id,
              filter: shown.filter,
              draft,
            })
          }
          onSave={() => {
            const name = createName(shown.draft.name)
            const description = createDescription(shown.draft.description)
            slideBack(() => createTask(shown, name, description), 'confirm')
          }}
          onBack={() =>
            slideBack(() => showList(shown.list, shown.folder.id, shown.filter))
          }
          announce={announce}
        />
      )

    case 'sortList':
      return (
        <TaskSortPage
          heading={sortListHeading(shown.list.name)}
          rows={tasksShownInList('open', shown.list.id).map((task) => ({
            task,
          }))}
          onMove={(id, step) => moveTask(shown.list, id, step)}
          canReset={customOrderOf(shown.list.id) !== null}
          onReset={() => resetTaskOrder(shown.list)}
          onDone={() =>
            slideBack(
              () => showList(shown.list, shown.folder.id, 'open'),
              'confirm',
            )
          }
          onBack={() =>
            slideBack(() => showList(shown.list, shown.folder.id, 'open'))
          }
        />
      )

    case 'confirmReopenFolder':
      return (
        <ConfirmationPage
          heading={reopenListsHeading(
            shown.folder.name,
            completedListsOfFolder(organizer, shown.folder.id).length,
          )}
          explanation={REOPEN_LISTS_EXPLANATION}
          confirmLabel="Wieder öffnen"
          onConfirm={() =>
            slideBack(() => reopenAllLists(shown.folder), 'confirm')
          }
          onCancel={(sound) =>
            slideBack(() => showFolder(shown.folder.id, 'completed'), sound)
          }
        />
      )

    case 'confirmReopenList':
      return (
        <ConfirmationPage
          heading={reopenTasksHeading(
            shown.list.name,
            reopenableTasksOfList(organizer, shown.list.id).length,
          )}
          explanation={REOPEN_TASKS_EXPLANATION}
          confirmLabel="Wieder öffnen"
          onConfirm={() =>
            slideBack(
              () => reopenAllTasks(shown.list, shown.folder.id),
              'confirm',
            )
          }
          onCancel={(sound) =>
            slideBack(
              () => showList(shown.list, shown.folder.id, 'completed'),
              sound,
            )
          }
        />
      )

    case 'editList':
      return (
        <NameFormPage
          heading="Liste bearbeiten"
          name={shown.draftName}
          onNameChange={(draftName) =>
            showListDraft('editList', shown, { draftName })
          }
          onSave={() => {
            const name = createName(shown.draftName)
            slideBack(() => saveList(shown, name), 'confirm')
          }}
          onBack={() => slideBack(() => showList(shown.list))}
          onDelete={() =>
            slideForward(() => showListDraft('confirmListDeletion', shown))
          }
          announce={announce}
        >
          <FolderSelect
            folders={organizer.folders}
            value={shown.targetFolder.id}
            onChange={(draftFolderId) =>
              showListDraft('editList', shown, { draftFolderId })
            }
          />
        </NameFormPage>
      )

    case 'confirmListDeletion':
      return (
        <ConfirmationPage
          heading={listDeletionHeading(
            shown.list.name,
            taskCountOfList(organizer, shown.list.id),
          )}
          explanation={listDeletionExplanation(
            taskCountOfList(organizer, shown.list.id),
          )}
          confirmLabel="Löschen"
          onConfirm={() => slideBack(() => deleteList(shown.list), 'confirm')}
          onCancel={(sound) =>
            slideBack(() => showListDraft('editList', shown), sound)
          }
        />
      )

    case 'overview':
      return (
        <FoldersPage
          navigation={navigation}
          folders={organizer.folders}
          summary={(folderId) => folderSummaryOf(organizer, folderId, today)}
          focus={shown.focus}
          onCreateFolder={() =>
            slideForward(() => setPage({ kind: 'create', draftName: '' }))
          }
          onOpenFolder={(folder) => slideForward(() => showFolder(folder.id))}
        />
      )
  }
}
