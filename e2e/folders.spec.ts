import { expect, test, type Page } from '@playwright/test'
import { prepareEmulators, settleWrites } from './emulatorHousehold.ts'
import { pressButton } from './keyboard.ts'
import {
  createFolder,
  createList,
  createTask,
  exactButton,
  folderButton,
  heading,
  openFolder,
  openFolders,
  openList,
  signInAndOpenFolders,
} from './organizer.ts'

test.beforeEach(async () => {
  await prepareEmulators()
})

async function editFolder(page: Page, name: string) {
  await openFolder(page, name)
  await pressButton(page, 'Ordner bearbeiten')
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
}

test('keeps a created folder after a reload', async ({ page }) => {
  await signInAndOpenFolders(page)

  await createFolder(page, 'Familie')
  await settleWrites(page)
  await page.reload()
  await openFolders(page)

  await expect(exactButton(page, 'Familie')).toBeVisible()
})

test('shows a folder created on another device without reloading', async ({
  browser,
}) => {
  const contextA = await browser.newContext()
  const contextB = await browser.newContext()
  const deviceA = await contextA.newPage()
  const deviceB = await contextB.newPage()
  await signInAndOpenFolders(deviceA)
  await signInAndOpenFolders(deviceB)

  await createFolder(deviceA, 'Familie')

  await expect(exactButton(deviceB, 'Familie')).toBeVisible()
  await contextA.close()
  await contextB.close()
})

test('renames a folder', async ({ page }) => {
  await signInAndOpenFolders(page)
  await createFolder(page, 'Familie')

  await editFolder(page, 'Familie')
  await page.keyboard.press('Control+A')
  await page.keyboard.type('Haushalt')
  await pressButton(page, 'Speichern')

  await expect(heading(page, 'Haushalt')).toBeFocused()
  await pressButton(page, 'Zurück')
  await expect(exactButton(page, 'Haushalt')).toBeVisible()
})

test('deletes a folder after confirming', async ({ page }) => {
  await signInAndOpenFolders(page)
  await createFolder(page, 'Familie')

  await editFolder(page, 'Familie')
  await pressButton(page, 'Löschen')
  await expect(heading(page, 'Ordner Familie löschen?')).toBeFocused()
  await pressButton(page, 'Löschen')

  await expect(heading(page, 'Ordner')).toBeFocused()
  await expect(page.getByText('Noch keine Ordner.')).toBeVisible()
})

async function completeListWithTask(
  page: Page,
  listName: string,
  taskName: string,
) {
  await createList(page, listName)
  await openList(page, listName)
  await createTask(page, taskName)
  await pressButton(page, `${taskName} erledigen`)
  await expect(heading(page, `${taskName} erledigen?`)).toBeFocused()
  await pressButton(page, 'Erledigen')
  await expect(page.getByText('Keine offenen Aufgaben.')).toBeVisible()
  await pressButton(page, 'Zurück')
  await expect(heading(page, 'Garten')).toBeVisible()
}

test('reopens all completed lists of a folder at once', async ({ page }) => {
  await signInAndOpenFolders(page)
  await createFolder(page, 'Garten')
  await openFolder(page, 'Garten')
  await completeListWithTask(page, 'Beete', 'Rosen schneiden')
  await completeListWithTask(page, 'Teich', 'Laub fischen')
  await expect(exactButton(page, 'erledigt (2)')).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await pressButton(page, 'Alle Listen wieder öffnen')
  await expect(heading(page, '2 Listen in Garten wieder öffnen?')).toBeFocused()
  await pressButton(page, 'Wieder öffnen')

  await expect(heading(page, 'Garten')).toBeFocused()
  await expect(exactButton(page, 'offen (2)')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(folderButton(page, 'Beete')).toBeVisible()
  await expect(folderButton(page, 'Teich')).toBeVisible()

  await settleWrites(page)
  await page.reload()
  await openFolders(page)
  await openFolder(page, 'Garten')
  await expect(exactButton(page, 'offen (2)')).toBeVisible()
})
