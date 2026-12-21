import {
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, setDoc, type Firestore } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Organizer } from '../domain/organizer'
import type { Task } from '../domain/task'
import { createFirestoreOrganizerClient } from './firestoreOrganizerClient'

let testEnvironment: RulesTestEnvironment

beforeAll(async () => {
  testEnvironment = await initializeTestEnvironment({
    projectId: 'demo-mental-unloader',
    firestore: { host: '127.0.0.1', port: 8080 },
  })
})

afterAll(async () => {
  await testEnvironment.cleanup()
})

beforeEach(async () => {
  await testEnvironment.clearFirestore()
})

function storedTask(name: string, completions: readonly number[]) {
  return {
    listId: 'haushalt',
    name,
    description: '',
    due: 'someday',
    createdAt: 1,
    completions,
  }
}

function organizerWhere(
  firestore: Firestore,
  matches: (organizer: Organizer) => boolean,
): Promise<Organizer> {
  const client = createFirestoreOrganizerClient(firestore, () => {})
  return new Promise((resolve) => {
    const stop = client.observeOrganizer((organizer) => {
      if (!matches(organizer)) return
      stop()
      resolve(organizer)
    })
  })
}

function completionsOf(tasks: readonly Task[]) {
  return Object.fromEntries(tasks.map((task) => [task.id, task.completions]))
}

describe('firestore organizer client', () => {
  it('reopens several tasks at once', async () => {
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      const firestore = context.firestore() as unknown as Firestore
      await setDoc(
        doc(firestore, 'tasks', 'fenster'),
        storedTask('Fenster', [1]),
      )
      await setDoc(
        doc(firestore, 'tasks', 'keller'),
        storedTask('Keller', [2, 3]),
      )
      await setDoc(doc(firestore, 'tasks', 'milch'), storedTask('Milch', [4]))

      createFirestoreOrganizerClient(firestore, () => {}).reopenTasks([
        'fenster',
        'keller',
      ])

      const organizer = await organizerWhere(
        firestore,
        ({ tasks }) =>
          tasks.length === 3 &&
          tasks.every(
            (task) => task.id === 'milch' || task.completions.length === 0,
          ),
      )
      expect(completionsOf(organizer.tasks)).toEqual({
        fenster: [],
        keller: [],
        milch: [4],
      })
    })
  })
})
