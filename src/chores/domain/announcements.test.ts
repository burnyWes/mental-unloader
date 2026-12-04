import { describe, expect, it } from 'vitest'
import {
  CHORE_DELETION_EXPLANATION,
  choreAddedAnnouncement,
  choreDeletedAnnouncement,
  choreDeletedElsewhereAnnouncement,
  choreDeletionHeading,
  choreMovedAnnouncement,
  choreSavedAnnouncement,
  CHORES_AREA_NAME,
  EDIT_CHORE_LABEL,
  moveChoreLabel,
  CREATE_CHORE_LABEL,
  noChoresText,
  WITH_DESCRIPTION_LABEL,
} from './announcements'

describe('chore announcements', () => {
  it('names the area', () => {
    expect(CHORES_AREA_NAME).toBe('Alltag')
  })

  it('announces a chore added for a person', () => {
    expect(choreAddedAnnouncement('Bad putzen', 'mela')).toBe(
      'Alltagsaufgabe Bad putzen für Mela angelegt.',
    )
  })

  it('names the button that adds a chore', () => {
    expect(CREATE_CHORE_LABEL).toBe('Alltagsaufgabe anlegen')
  })

  it('tells that a chore has a description', () => {
    expect(WITH_DESCRIPTION_LABEL).toBe('mit Beschreibung')
  })

  it('tells that a person has no chores', () => {
    expect(noChoresText('benny')).toBe('Benny hat keine Alltagsaufgaben.')
  })

  it('names the form that edits a chore', () => {
    expect(EDIT_CHORE_LABEL).toBe('Alltagsaufgabe bearbeiten')
  })

  it('announces a saved chore', () => {
    expect(choreSavedAnnouncement('Bad putzen')).toBe(
      'Alltagsaufgabe Bad putzen gespeichert.',
    )
  })

  it('asks before deleting a chore', () => {
    expect(choreDeletionHeading('Bad putzen')).toBe(
      'Alltagsaufgabe Bad putzen löschen?',
    )
  })

  it('explains that a deleted chore vanishes everywhere', () => {
    expect(CHORE_DELETION_EXPLANATION).toBe(
      'Sie verschwindet auf allen Geräten.',
    )
  })

  it('announces a deleted chore', () => {
    expect(choreDeletedAnnouncement('Bad putzen')).toBe(
      'Alltagsaufgabe Bad putzen gelöscht.',
    )
  })

  it('announces a chore deleted on another device', () => {
    expect(choreDeletedElsewhereAnnouncement('Bad putzen')).toBe(
      'Alltagsaufgabe Bad putzen wurde gelöscht.',
    )
  })

  it('names the button that moves a chore to the other person', () => {
    expect(moveChoreLabel('mela')).toBe('Zu Mela verschieben')
  })

  it('announces a chore moved to the other person', () => {
    expect(choreMovedAnnouncement('Bad putzen', 'mela')).toBe(
      'Alltagsaufgabe Bad putzen zu Mela verschoben.',
    )
  })
})
