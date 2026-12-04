import { MAXIMUM_DESCRIPTION_LENGTH } from './description'
import { MAXIMUM_NAME_LENGTH, type InvalidNameReason } from './name'

export function nameFailureMessage(reason: InvalidNameReason): string {
  switch (reason) {
    case 'empty':
      return 'Bitte einen Namen eingeben.'
    case 'tooLong':
      return `Der Name darf höchstens ${MAXIMUM_NAME_LENGTH} Zeichen lang sein.`
  }
}

export function descriptionFailureMessage(): string {
  return `Die Beschreibung darf höchstens ${MAXIMUM_DESCRIPTION_LENGTH} Zeichen lang sein.`
}
