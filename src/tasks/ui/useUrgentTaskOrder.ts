import { useState } from 'react'
import type { TaskOrderClient } from '../api/taskOrderClient'
import type { CustomTaskOrder } from '../domain/taskOrder'

export function useUrgentTaskOrder(client: TaskOrderClient) {
  const [customOrder, setCustomOrder] = useState(() => client.readUrgentOrder())

  function saveOrder(order: CustomTaskOrder) {
    client.writeUrgentOrder(order)
    setCustomOrder(order)
  }

  function removeOrder() {
    client.removeUrgentOrder()
    setCustomOrder(null)
  }

  return { customOrder, saveOrder, removeOrder }
}
