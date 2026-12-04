import { describe, expect, it } from 'vitest'
import { descriptionFailureMessage, nameFailureMessage } from './fieldFailures'

describe('field failure messages', () => {
  it('asks for a name when none was written', () => {
    expect(nameFailureMessage('empty')).toBe('Bitte einen Namen eingeben.')
  })

  it('names the maximum length of a name that is too long', () => {
    expect(nameFailureMessage('tooLong')).toBe(
      'Der Name darf höchstens 100 Zeichen lang sein.',
    )
  })

  it('names the maximum length of a description that is too long', () => {
    expect(descriptionFailureMessage()).toBe(
      'Die Beschreibung darf höchstens 2000 Zeichen lang sein.',
    )
  })
})
