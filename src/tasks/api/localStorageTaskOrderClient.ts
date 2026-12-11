import type { DeviceStorage } from '../../shared/appearance/appearanceClient'
import type { CustomTaskOrder } from '../domain/taskOrder'
import type { TaskOrderClient, TaskOrders } from './taskOrderClient'

export const TASK_ORDERS_KEY = 'taskOrders'

export const URGENT_TASK_ORDER_KEY = 'urgentTaskOrder'

export type TaskOrderStorage = DeviceStorage & Pick<Storage, 'removeItem'>

function deviceStorage(): TaskOrderStorage | null {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

function storedValue(
  storage: TaskOrderStorage | null,
  key: string,
): string | null {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null
  }
}

function parsed(text: string | null): unknown {
  if (text === null) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function isCustomTaskOrder(value: unknown): value is CustomTaskOrder {
  return (
    Array.isArray(value) && value.every((entry) => typeof entry === 'string')
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function ordersIn(text: string | null): TaskOrders {
  const value = parsed(text)
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(([, order]) => isCustomTaskOrder(order)),
  ) as TaskOrders
}

function orderIn(text: string | null): CustomTaskOrder | null {
  const value = parsed(text)
  return isCustomTaskOrder(value) ? value : null
}

export function createLocalStorageTaskOrderClient(
  storage: TaskOrderStorage | null = deviceStorage(),
): TaskOrderClient {
  function readOrders(): TaskOrders {
    return ordersIn(storedValue(storage, TASK_ORDERS_KEY))
  }

  function write(key: string, value: unknown) {
    try {
      storage?.setItem(key, JSON.stringify(value))
    } catch {
      return
    }
  }

  return {
    readOrders,
    writeOrder(listId, order) {
      write(TASK_ORDERS_KEY, { ...readOrders(), [listId]: order })
    },
    removeOrders(listIds) {
      write(
        TASK_ORDERS_KEY,
        Object.fromEntries(
          Object.entries(readOrders()).filter(
            ([listId]) => !listIds.includes(listId),
          ),
        ),
      )
    },
    readUrgentOrder() {
      return orderIn(storedValue(storage, URGENT_TASK_ORDER_KEY))
    },
    writeUrgentOrder(order) {
      write(URGENT_TASK_ORDER_KEY, order)
    },
    removeUrgentOrder() {
      try {
        storage?.removeItem(URGENT_TASK_ORDER_KEY)
      } catch {
        return
      }
    },
  }
}
