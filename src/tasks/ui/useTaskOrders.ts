import { useState } from 'react'
import type { TaskOrderClient } from '../api/taskOrderClient'
import type { ListId } from '../domain/list'
import type { CustomTaskOrder } from '../domain/taskOrder'

export function useTaskOrders(client: TaskOrderClient) {
  const [orders, setOrders] = useState(() => client.readOrders())

  function customOrderOf(listId: ListId): CustomTaskOrder | null {
    return orders[listId] ?? null
  }

  function saveOrder(listId: ListId, order: CustomTaskOrder) {
    client.writeOrder(listId, order)
    setOrders((current) => ({ ...current, [listId]: order }))
  }

  function removeOrders(listIds: readonly ListId[]) {
    client.removeOrders(listIds)
    setOrders((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([listId]) => !listIds.includes(listId)),
      ),
    )
  }

  return { customOrderOf, saveOrder, removeOrders }
}
