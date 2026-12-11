import type { ListId } from '../domain/list'
import type { CustomTaskOrder } from '../domain/taskOrder'

export type TaskOrders = Readonly<Record<ListId, CustomTaskOrder>>

export interface TaskOrderClient {
  readOrders(): TaskOrders
  writeOrder(listId: ListId, order: CustomTaskOrder): void
  removeOrders(listIds: readonly ListId[]): void
  readUrgentOrder(): CustomTaskOrder | null
  writeUrgentOrder(order: CustomTaskOrder): void
  removeUrgentOrder(): void
}
