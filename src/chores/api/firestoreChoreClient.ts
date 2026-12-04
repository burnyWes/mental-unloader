import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import { isChoreSet, type Chore, type ChoreId } from '../domain/chore'
import type { ChoreClient, NewChore } from './choreClient'

const CHORES = 'chores'

const WRITE_FAILED = 'Konnte nicht gespeichert werden.'
const LOAD_FAILED = 'Alltagsaufgaben konnten nicht geladen werden.'

function toChore(id: ChoreId, stored: DocumentData): Chore {
  return {
    id,
    name: String(stored.name ?? ''),
    description: String(stored.description ?? ''),
    set: isChoreSet(stored.set) ? stored.set : 'first',
    createdAt: typeof stored.createdAt === 'number' ? stored.createdAt : 0,
  }
}

function newStoredChore(chore: NewChore): DocumentData {
  return {
    name: chore.name,
    description: chore.description,
    set: chore.set,
    createdAt: chore.createdAt,
  }
}

export function createFirestoreChoreClient(
  firestore: Firestore,
  onFailure: (message: string) => void,
): ChoreClient {
  const chores = collection(firestore, CHORES)

  function choreDocument(id: ChoreId) {
    return doc(firestore, CHORES, id)
  }

  function writeInBackground(write: Promise<void>) {
    write.catch(() => onFailure(WRITE_FAILED))
  }

  return {
    observeChores(onChores) {
      let loadFailureReported = false
      return onSnapshot(
        chores,
        (snapshot) =>
          onChores(
            snapshot.docs.map((document) =>
              toChore(document.id, document.data()),
            ),
          ),
        () => {
          onChores([])
          if (!loadFailureReported) onFailure(LOAD_FAILED)
          loadFailureReported = true
        },
      )
    },

    addChore(chore) {
      const reference = doc(chores)
      writeInBackground(setDoc(reference, newStoredChore(chore)))
      return reference.id
    },

    changeChore(id, content) {
      writeInBackground(
        updateDoc(choreDocument(id), {
          name: content.name,
          description: content.description,
        }),
      )
    },

    removeChore(id) {
      writeInBackground(deleteDoc(choreDocument(id)))
    },

    moveChore(id, set) {
      writeInBackground(updateDoc(choreDocument(id), { set }))
    },
  }
}
