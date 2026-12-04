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

export const EDIT_CHORE_LABEL = 'Alltagsaufgabe bearbeiten'

export function choreSavedAnnouncement(name: string): string {
  return `Alltagsaufgabe ${name} gespeichert.`
}

export function choreDeletionHeading(name: string): string {
  return `Alltagsaufgabe ${name} löschen?`
}

export const CHORE_DELETION_EXPLANATION = 'Sie verschwindet auf allen Geräten.'

export function choreDeletedAnnouncement(name: string): string {
  return `Alltagsaufgabe ${name} gelöscht.`
}

export function choreDeletedElsewhereAnnouncement(name: string): string {
  return `Alltagsaufgabe ${name} wurde gelöscht.`
}

export function moveChoreLabel(person: Person): string {
  return `Zu ${PERSON_NAMES[person]} verschieben`
}

export function choreMovedAnnouncement(name: string, person: Person): string {
  return `Alltagsaufgabe ${name} zu ${PERSON_NAMES[person]} verschoben.`
}
