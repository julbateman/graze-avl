import { expect, test, type Page } from '@playwright/test'
import { TRUCKS, VENUES } from './support/fixtures.mjs'
import { stubNetwork } from './support/stub-network'

/**
 * The core customer flow on a phone: open the map, see what's out today,
 * narrow to what's live, and open a truck.
 *
 * Data comes from e2e/support/fixtures.mjs. Besides the happy path, it holds a
 * session that is still marked live after its end time and a live session for
 * a hidden truck. Neither may ever reach the map: that is the trust rule the
 * product is built on.
 */

const truckPin = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name} - (live|scheduled)$`) })

const venuePin = (page: Page, name: string, count: number) =>
  page.getByRole('button', { name: `${name} — ${count} trucks` })

let unexpected: string[] = []

test.beforeEach(async ({ page }) => {
  ;({ unexpected } = await stubNetwork(page))
  await page.goto('/')

  // First visit: dismiss the welcome modal for this visit only.
  await page.getByRole('button', { name: 'Explore the Map' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome to Graze AVL' })).toBeHidden()
})

test.afterEach(() => {
  expect(unexpected, 'requests that left the test environment').toEqual([])
})

test("shows today's trucks, and never a stale or hidden one", async ({ page }) => {
  await expect(truckPin(page, TRUCKS.taco.name)).toBeVisible()
  await expect(truckPin(page, TRUCKS.sandwich.name)).toBeVisible()

  // Two trucks at one brewery share one pin.
  await expect(venuePin(page, VENUES.burial.name, 2)).toBeVisible()

  // Still marked live in the database, but past its end time.
  await expect(truckPin(page, TRUCKS.stale.name)).toHaveCount(0)
  // Live, but hidden by an admin.
  await expect(truckPin(page, TRUCKS.hidden.name)).toHaveCount(0)

  // The strip counts the same sessions as the pins: Taco + Pho, not the
  // stale or hidden "live" sessions, and not the scheduled ones.
  await expect(page.getByRole('status').filter({ hasText: 'live now' })).toHaveText('2 trucks live now')
})

test('"Live now" leaves only trucks that are actually out', async ({ page }) => {
  await page.getByRole('button', { name: 'Live now' }).click()

  await expect(truckPin(page, TRUCKS.taco.name)).toBeVisible()
  // With the scheduled truck filtered out, the brewery drops to a single pin.
  await expect(page.getByRole('button', { name: `${TRUCKS.pho.name} - live` })).toBeVisible()
  await expect(venuePin(page, VENUES.burial.name, 2)).toHaveCount(0)
  await expect(truckPin(page, TRUCKS.sandwich.name)).toHaveCount(0)

  await page.getByRole('button', { name: 'All today' }).click()
  await expect(truckPin(page, TRUCKS.sandwich.name)).toBeVisible()
})

test("tapping a pin opens the truck's details", async ({ page }) => {
  await truckPin(page, TRUCKS.taco.name).click()

  const drawer = page.getByRole('heading', { name: TRUCKS.taco.name })
  await expect(drawer).toBeInViewport()
  await expect(page.getByText(`at ${VENUES.hiWire.name}`)).toBeInViewport()
  await expect(page.getByText('Get Directions')).toBeInViewport()
})

test('a venue pin lists every truck there, live first', async ({ page }) => {
  await venuePin(page, VENUES.burial.name, 2).click()

  await expect(page.getByRole('heading', { name: VENUES.burial.name })).toBeInViewport()
  await expect(page.getByText('1 live · 1 opening later')).toBeInViewport()

  const trucks = page.getByRole('button').filter({ hasText: new RegExp(`${TRUCKS.pho.name}|${TRUCKS.biscuit.name}`) })
  await expect(trucks).toHaveCount(2)
  await expect(trucks.first()).toContainText(TRUCKS.pho.name)

  // Choosing a truck swaps the venue drawer for that truck's details.
  await trucks.first().click()
  await expect(page.getByRole('heading', { name: TRUCKS.pho.name })).toBeInViewport()
})

test('list view shows the same trucks as the map', async ({ page }) => {
  await page.getByRole('button', { name: 'List' }).click()

  for (const truck of [TRUCKS.taco, TRUCKS.pho, TRUCKS.biscuit, TRUCKS.sandwich]) {
    await expect(page.getByText(truck.name, { exact: true })).toBeVisible()
  }
  await expect(page.getByText(TRUCKS.stale.name)).toHaveCount(0)
  await expect(page.getByText(TRUCKS.hidden.name)).toHaveCount(0)
})

test('brand fonts load from the app itself', async ({ page }) => {
  // Guards the self-hosted fonts: no Google Fonts request is allowed (see
  // afterEach), so these only pass if the bundled files are served.
  const wanted = [
    ['DM Sans', '300'],
    ['DM Sans', '600'],
    ['Fuzzy Bubbles', '700'],
    ['Big Shoulders Display', '900'],
  ] as const

  const loaded = await page.evaluate(async (wanted) => {
    // document.fonts.check() is true when no @font-face matches at all, so
    // look for an actual loaded face of each family and weight instead.
    await Promise.all(wanted.map(([family, weight]) => document.fonts.load(`${weight} 16px "${family}"`)))
    const faces = [...document.fonts]
    return wanted.map(([family, weight]) => ({
      font: `${family} ${weight}`,
      loaded: faces.some(
        (f) => f.family.replace(/["']/g, '') === family && f.weight === weight && f.status === 'loaded'
      ),
    }))
  }, wanted)

  expect(loaded.filter((f) => !f.loaded).map((f) => f.font)).toEqual([])
})

test('"Don\'t show this again" keeps the welcome modal away after a reload', async ({ page }) => {
  // beforeEach closed it for this visit only, so it comes back on reload.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Welcome to Graze AVL' })).toBeVisible()

  await page.getByLabel(/Don't show this again/).check()
  await page.getByRole('button', { name: 'Explore the Map' }).click()

  await page.reload()
  await expect(truckPin(page, TRUCKS.taco.name)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Welcome to Graze AVL' })).toHaveCount(0)
})
