import type { CustomTaskOrder } from '../domain/taskOrder'
import type { TaskOrderClient, TaskOrders } from './taskOrderClient'

export type StoringTaskOrderClient = TaskOrderClient & {
  storedOrders(): TaskOrders
  storedUrgentOrder(): CustomTaskOrder | null
}

export function createInMemoryTaskOrderClient(
  orders: TaskOrders = {},
  urgentOrder: CustomTaskOrder | null = null,
): StoringTaskOrderClient {
  let storedOrders = orders
  let storedUrgentOrder = urgentOrder

  return {
    readOrders: () => storedOrders,
    writeOrder: (listId, order) => {
      storedOrders = { ...storedOrders, [listId]: order }
    },
    removeOrders: (listIds) => {
      storedOrders = Object.fromEntries(
        Object.entries(storedOrders).filter(
          ([listId]) => !listIds.includes(listId),
        ),
      )
    },
    readUrgentOrder: () => storedUrgentOrder,
    writeUrgentOrder: (order) => {
      storedUrgentOrder = order
    },
    removeUrgentOrder: () => {
      storedUrgentOrder = null
    },
    storedOrders: () => storedOrders,
    storedUrgentOrder: () => storedUrgentOrder,
  }
}
