import { describe, expect, it } from 'vitest'
import {
  choreAddedAnnouncement,
  CHORES_AREA_NAME,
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
})
