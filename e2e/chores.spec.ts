import { expect, test } from '@playwright/test'
import {
  prepareEmulators,
  settleWrites,
  storedDocumentIds,
} from './emulatorHousehold.ts'
import { pressButton, signIn, typeInto } from './keyboard.ts'
import { exactButton, heading, openChores, personFilter } from './organizer.ts'

test.beforeEach(async () => {
  await prepareEmulators()
})

test('adds a chore for Mela and keeps Mela chosen after a reload', async ({
  page,
}) => {
  await page.goto('/')
  await signIn(page)
  await expect(heading(page, 'Dringend')).toBeVisible()
  await openChores(page)

  await personFilter(page, 'Mela').focus()
  await page.keyboard.press('Enter')
  await expect(personFilter(page, 'Mela')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await pressButton(page, 'Alltagsaufgabe anlegen')
  await typeInto(page, 'Name', 'Bad putzen')
  await pressButton(page, 'Speichern')
  await expect(exactButton(page, 'Bad putzen')).toBeFocused()
  await expect(exactButton(page, 'Mela (1)')).toBeVisible()
  await expect(exactButton(page, 'Benny (0)')).toBeVisible()

  await settleWrites(page)
  await page.reload()
  await openChores(page)

  await expect(personFilter(page, 'Mela')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(exactButton(page, 'Bad putzen')).toBeVisible()
  await personFilter(page, 'Benny').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Benny hat keine Alltagsaufgaben.')).toBeVisible()
})

test('renames a chore and deletes it after confirming', async ({ page }) => {
  await page.goto('/')
  await signIn(page)
  await expect(heading(page, 'Dringend')).toBeVisible()
  await openChores(page)
  await pressButton(page, 'Alltagsaufgabe anlegen')
  await typeInto(page, 'Name', 'Bad putzen')
  await pressButton(page, 'Speichern')

  await pressButton(page, 'Bad putzen')
  await expect(heading(page, 'Bad putzen')).toBeFocused()
  await expect(page.getByText('Diese Woche')).toBeVisible()
  await pressButton(page, 'Bearbeiten')
  await page.getByLabel('Name', { exact: true }).focus()
  await page.keyboard.press('Control+A')
  await page.keyboard.type('Badezimmer putzen')
  await pressButton(page, 'Speichern')
  await expect(heading(page, 'Badezimmer putzen')).toBeFocused()

  await pressButton(page, 'Löschen')
  await expect(
    heading(page, 'Alltagsaufgabe Badezimmer putzen löschen?'),
  ).toBeFocused()
  await pressButton(page, 'Löschen')

  await expect(heading(page, 'Alltag')).toBeFocused()
  await expect(page.getByText('Benny hat keine Alltagsaufgaben.')).toBeVisible()
  await settleWrites(page)
  expect(await storedDocumentIds('chores')).toEqual([])
})

test('moves a chore from Benny to Mela', async ({ page }) => {
  await page.goto('/')
  await signIn(page)
  await expect(heading(page, 'Dringend')).toBeVisible()
  await openChores(page)
  await pressButton(page, 'Alltagsaufgabe anlegen')
  await typeInto(page, 'Name', 'Bad putzen')
  await pressButton(page, 'Speichern')

  await pressButton(page, 'Bad putzen')
  await pressButton(page, 'Zu Mela verschieben')

  await expect(heading(page, 'Alltag')).toBeFocused()
  await expect(page.getByText('Benny hat keine Alltagsaufgaben.')).toBeVisible()
  await expect(exactButton(page, 'Mela (1)')).toBeVisible()
  await personFilter(page, 'Mela').focus()
  await page.keyboard.press('Enter')
  await expect(exactButton(page, 'Bad putzen')).toBeVisible()
})
