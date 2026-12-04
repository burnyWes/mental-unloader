import { PERSON_NAMES, type Person } from './rotation'

export const CHORES_AREA_NAME = 'Alltag'

export const CREATE_CHORE_LABEL = 'Alltagsaufgabe anlegen'

export const WITH_DESCRIPTION_LABEL = 'mit Beschreibung'

export function choreAddedAnnouncement(name: string, person: Person): string {
  return `Alltagsaufgabe ${name} für ${PERSON_NAMES[person]} angelegt.`
}

export function noChoresText(person: Person): string {
  return `${PERSON_NAMES[person]} hat keine Alltagsaufgaben.`
}
