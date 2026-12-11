import { describe, expect, it } from 'vitest'
import type { DeviceStorage } from '../../shared/appearance/appearanceClient'
import {
  createLocalStorageTaskOrderClient,
  TASK_ORDERS_KEY,
} from './localStorageTaskOrderClient'

function storageHolding(storedValue: string | null) {
  const written: Record<string, string> = {}
  const storage: DeviceStorage = {
    getItem: (key) =>
      key === TASK_ORDERS_KEY ? (written[key] ?? storedValue) : null,
    setItem: (key, value) => {
      written[key] = value
    },
  }
  return { storage, written }
}

function writtenOrders(written: Record<string, string>) {
  return JSON.parse(written[TASK_ORDERS_KEY])
}

const throwingStorage: DeviceStorage = {
  getItem() {
    throw new Error('storage is blocked')
  },
  setItem() {
    throw new Error('storage is blocked')
  },
}

describe('localStorageTaskOrderClient', () => {
  it('reads the stored orders', () => {
    const { storage } = storageHolding(
      JSON.stringify({ 'list-1': ['task-2', 'task-1'] }),
    )

    expect(createLocalStorageTaskOrderClient(storage).readOrders()).toEqual({
      'list-1': ['task-2', 'task-1'],
    })
  })

  it.each([null, '', '{kaputt', '42', '"text"', 'null', '["task-1"]'])(
    'reads %o as no orders',
    (stored) => {
      const { storage } = storageHolding(stored)

      expect(createLocalStorageTaskOrderClient(storage).readOrders()).toEqual(
        {},
      )
    },
  )

  it('leaves out entries that are no list of task ids', () => {
    const { storage } = storageHolding(
      JSON.stringify({
        'list-1': ['task-1'],
        'list-2': 'task-1',
        'list-3': [1, 2],
        'list-4': null,
      }),
    )

    expect(createLocalStorageTaskOrderClient(storage).readOrders()).toEqual({
      'list-1': ['task-1'],
    })
  })

  it('writes the order of one list and keeps the others', () => {
    const { storage, written } = storageHolding(
      JSON.stringify({ 'list-1': ['task-1'], 'list-2': ['task-2'] }),
    )

    createLocalStorageTaskOrderClient(storage).writeOrder('list-2', [
      'task-3',
      'task-2',
    ])

    expect(writtenOrders(written)).toEqual({
      'list-1': ['task-1'],
      'list-2': ['task-3', 'task-2'],
    })
  })

  it('removes the orders of the given lists', () => {
    const { storage, written } = storageHolding(
      JSON.stringify({
        'list-1': ['task-1'],
        'list-2': ['task-2'],
        'list-3': ['task-3'],
      }),
    )

    createLocalStorageTaskOrderClient(storage).removeOrders([
      'list-1',
      'list-3',
    ])

    expect(writtenOrders(written)).toEqual({ 'list-2': ['task-2'] })
  })

  it('stays usable without any storage', () => {
    const client = createLocalStorageTaskOrderClient(null)

    expect(client.readOrders()).toEqual({})
    expect(() => client.writeOrder('list-1', ['task-1'])).not.toThrow()
    expect(() => client.removeOrders(['list-1'])).not.toThrow()
  })

  it('stays usable while the storage is blocked', () => {
    const client = createLocalStorageTaskOrderClient(throwingStorage)

    expect(client.readOrders()).toEqual({})
    expect(() => client.writeOrder('list-1', ['task-1'])).not.toThrow()
    expect(() => client.removeOrders(['list-1'])).not.toThrow()
  })
})
