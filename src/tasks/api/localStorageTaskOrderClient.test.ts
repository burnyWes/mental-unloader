import { describe, expect, it } from 'vitest'
import {
  createLocalStorageTaskOrderClient,
  TASK_ORDERS_KEY,
  URGENT_TASK_ORDER_KEY,
  type TaskOrderStorage,
} from './localStorageTaskOrderClient'

function storageWith(stored: Record<string, string>) {
  const written: Record<string, string> = { ...stored }
  const storage: TaskOrderStorage = {
    getItem: (key) => written[key] ?? null,
    setItem: (key, value) => {
      written[key] = value
    },
    removeItem: (key) => {
      delete written[key]
    },
  }
  return { storage, written }
}

function storageHolding(storedValue: string | null) {
  return storageWith(
    storedValue === null ? {} : { [TASK_ORDERS_KEY]: storedValue },
  )
}

function storageHoldingUrgentOrder(storedValue: string | null) {
  return storageWith(
    storedValue === null ? {} : { [URGENT_TASK_ORDER_KEY]: storedValue },
  )
}

function writtenOrders(written: Record<string, string>) {
  return JSON.parse(written[TASK_ORDERS_KEY])
}

const throwingStorage: TaskOrderStorage = {
  getItem() {
    throw new Error('storage is blocked')
  },
  setItem() {
    throw new Error('storage is blocked')
  },
  removeItem() {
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

  it('reads the stored order of the urgent tasks', () => {
    const { storage } = storageHoldingUrgentOrder(
      JSON.stringify(['task-2', 'task-1']),
    )

    expect(
      createLocalStorageTaskOrderClient(storage).readUrgentOrder(),
    ).toEqual(['task-2', 'task-1'])
  })

  it.each([null, '', '{kaputt', '42', '"text"', 'null', '{}', '[1, 2]'])(
    'reads %o as no order of the urgent tasks',
    (stored) => {
      const { storage } = storageHoldingUrgentOrder(stored)

      expect(
        createLocalStorageTaskOrderClient(storage).readUrgentOrder(),
      ).toBeNull()
    },
  )

  it('writes the order of the urgent tasks apart from the orders of the lists', () => {
    const { storage, written } = storageWith({
      [TASK_ORDERS_KEY]: JSON.stringify({ 'list-1': ['task-1'] }),
    })
    const client = createLocalStorageTaskOrderClient(storage)

    client.writeUrgentOrder(['task-3', 'task-1'])

    expect(JSON.parse(written[URGENT_TASK_ORDER_KEY])).toEqual([
      'task-3',
      'task-1',
    ])
    expect(client.readOrders()).toEqual({ 'list-1': ['task-1'] })
  })

  it('keeps the order of the urgent tasks while writing the order of a list', () => {
    const { storage } = storageWith({
      [URGENT_TASK_ORDER_KEY]: JSON.stringify(['task-1']),
    })
    const client = createLocalStorageTaskOrderClient(storage)

    client.writeOrder('list-1', ['task-2'])

    expect(client.readUrgentOrder()).toEqual(['task-1'])
  })

  it('removes the order of the urgent tasks', () => {
    const { storage, written } = storageHoldingUrgentOrder(
      JSON.stringify(['task-1']),
    )

    createLocalStorageTaskOrderClient(storage).removeUrgentOrder()

    expect(written).not.toHaveProperty(URGENT_TASK_ORDER_KEY)
  })

  it('keeps the urgent order usable without any storage', () => {
    const client = createLocalStorageTaskOrderClient(null)

    expect(client.readUrgentOrder()).toBeNull()
    expect(() => client.writeUrgentOrder(['task-1'])).not.toThrow()
    expect(() => client.removeUrgentOrder()).not.toThrow()
  })

  it('keeps the urgent order usable while the storage is blocked', () => {
    const client = createLocalStorageTaskOrderClient(throwingStorage)

    expect(client.readUrgentOrder()).toBeNull()
    expect(() => client.writeUrgentOrder(['task-1'])).not.toThrow()
    expect(() => client.removeUrgentOrder()).not.toThrow()
  })
})
