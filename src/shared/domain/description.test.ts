import { describe, expect, it } from 'vitest'
import {
  createDescription,
  InvalidDescription,
  MAXIMUM_DESCRIPTION_LENGTH,
} from './description'

function rejectionOf(written: string): InvalidDescription {
  try {
    createDescription(written)
  } catch (error) {
    if (error instanceof InvalidDescription) return error
    throw error
  }
  throw new Error('the description was accepted')
}

describe('createDescription', () => {
  it('trims the written description', () => {
    expect(createDescription('  Gelbe Tonne auch.\n')).toBe('Gelbe Tonne auch.')
  })

  it('accepts an empty description', () => {
    expect(createDescription('   ')).toBe('')
  })

  it('accepts a description of the maximum length', () => {
    const longest = 'a'.repeat(MAXIMUM_DESCRIPTION_LENGTH)

    expect(createDescription(longest)).toBe(longest)
  })

  it('rejects a description beyond the maximum length', () => {
    const tooLong = 'a'.repeat(MAXIMUM_DESCRIPTION_LENGTH + 1)

    expect(rejectionOf(tooLong).reason).toBe('tooLong')
  })
})
