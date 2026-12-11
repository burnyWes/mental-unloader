import { expect, test, type Page } from '@playwright/test'
import { prepareEmulators, settleWrites } from './emulatorHousehold.ts'
import { pressButton } from './keyboard.ts'
import {
  createFolder,
  createList,
  createTask,
  heading,
  openFolder,
  openFolders,
  openList,
  signInAndOpenFolders,
} from './organizer.ts'

test.beforeEach(async () => {
  await prepareEmulators()
})

function spinButton(page: Page, name: string) {
  return page.getByRole('spinbutton', { name, exact: true })
}

function shownTaskNames(page: Page) {
  return page.locator('.taskRowName')
}

test('keeps a custom task order on this device after a reload', async ({
  page,
}) => {
  await signInAndOpenFolders(page)
  await createFolder(page, 'Familie')
  await openFolder(page, 'Familie')
  await createList(page, 'Haushalt')
  await openList(page, 'Haushalt')
  await createTask(page, 'Müll rausbringen')
  await createTask(page, 'Reifen wechseln')
  await createTask(page, 'Keller aufräumen')

  await pressButton(page, 'Aufgaben sortieren')
  await expect(heading(page, 'Haushalt sortieren')).toBeFocused()
  const keller = spinButton(page, 'Keller aufräumen')
  await keller.focus()
  await page.keyboard.press('ArrowUp')
  await expect(keller).toBeFocused()
  await expect(keller).toHaveAttribute('aria-valuetext', 'Position 2 von 3')
  await page.keyboard.press('ArrowUp')
  await expect(keller).toBeFocused()
  await expect(keller).toHaveAttribute('aria-valuetext', 'Position 1 von 3')
  await pressButton(page, 'Fertig')

  await expect(heading(page, 'Haushalt')).toBeFocused()
  const customOrder = [
    'Keller aufräumen',
    'Müll rausbringen',
    'Reifen wechseln',
  ]
  await expect(shownTaskNames(page)).toHaveText(customOrder)
  await settleWrites(page)
  await page.reload()
  await openFolders(page)
  await openFolder(page, 'Familie')
  await openList(page, 'Haushalt')
  await expect(shownTaskNames(page)).toHaveText(customOrder)
})
