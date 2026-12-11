import type { DeviceStorage } from '../../shared/appearance/appearanceClient'
import type { CustomTaskOrder } from '../domain/taskOrder'
import type { TaskOrderClient, TaskOrders } from './taskOrderClient'

export const TASK_ORDERS_KEY = 'taskOrders'

function deviceStorage(): DeviceStorage | null {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

function storedValue(storage: DeviceStorage | null): string | null {
  try {
    return storage?.getItem(TASK_ORDERS_KEY) ?? null
  } catch {
    return null
  }
}

function parsed(text: string): unknown {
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
  const value = text === null ? null : parsed(text)
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(([, order]) => isCustomTaskOrder(order)),
  ) as TaskOrders
}

export function createLocalStorageTaskOrderClient(
  storage: DeviceStorage | null = deviceStorage(),
): TaskOrderClient {
  function readOrders(): TaskOrders {
    return ordersIn(storedValue(storage))
  }

  function writeOrders(orders: TaskOrders) {
    try {
      storage?.setItem(TASK_ORDERS_KEY, JSON.stringify(orders))
    } catch {
      return
    }
  }

  return {
    readOrders,
    writeOrder(listId, order) {
      writeOrders({ ...readOrders(), [listId]: order })
    },
    removeOrders(listIds) {
      writeOrders(
        Object.fromEntries(
          Object.entries(readOrders()).filter(
            ([listId]) => !listIds.includes(listId),
          ),
        ),
      )
    },
  }
}
