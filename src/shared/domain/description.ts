export const MAXIMUM_DESCRIPTION_LENGTH = 2000

export type InvalidDescriptionReason = 'tooLong'

export class InvalidDescription extends Error {
  reason: InvalidDescriptionReason

  constructor(reason: InvalidDescriptionReason) {
    super(reason)
    this.name = 'InvalidDescription'
    this.reason = reason
  }
}

export function createDescription(written: string): string {
  const description = written.trim()
  if (description.length > MAXIMUM_DESCRIPTION_LENGTH)
    throw new InvalidDescription('tooLong')
  return description
}
