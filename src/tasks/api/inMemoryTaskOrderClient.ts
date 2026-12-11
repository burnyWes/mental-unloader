import type { TaskOrderClient, TaskOrders } from './taskOrderClient'

export type StoringTaskOrderClient = TaskOrderClient & {
  storedOrders(): TaskOrders
}

export function createInMemoryTaskOrderClient(
  orders: TaskOrders = {},
): StoringTaskOrderClient {
  let storedOrders = orders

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
    storedOrders: () => storedOrders,
  }
}
