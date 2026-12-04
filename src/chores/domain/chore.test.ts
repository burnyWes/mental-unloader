import { describe, expect, it } from 'vitest'
import {
  choreById,
  hasDescription,
  isChoreSet,
  otherSet,
  type Chore,
} from './chore'

function chore(id: string, description = ''): Chore {
  return { id, name: id, description, set: 'first', createdAt: 0 }
}

describe('otherSet', () => {
  it('turns the first set into the second', () => {
    expect(otherSet('first')).toBe('second')
  })

  it('turns the second set into the first', () => {
    expect(otherSet('second')).toBe('first')
  })
})

describe('isChoreSet', () => {
  it.each(['first', 'second'])('recognizes %s as a set', (value) => {
    expect(isChoreSet(value)).toBe(true)
  })

  it.each(['third', '', 1, null, undefined])('rejects %o as a set', (value) => {
    expect(isChoreSet(value)).toBe(false)
  })
})

describe('hasDescription', () => {
  it('sees a chore with an empty description as undescribed', () => {
    expect(hasDescription(chore('Bad putzen'))).toBe(false)
  })

  it('sees a chore with a written description as described', () => {
    expect(hasDescription(chore('Bad putzen', 'Waschbecken, Dusche'))).toBe(
      true,
    )
  })
})

describe('choreById', () => {
  const chores = [chore('chore-1'), chore('chore-2')]

  it('finds the chore with the id', () => {
    expect(choreById(chores, 'chore-2')).toEqual(chore('chore-2'))
  })

  it('finds nothing for an unknown id', () => {
    expect(choreById(chores, 'chore-3')).toBeNull()
  })
})
