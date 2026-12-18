import { test, expect } from '@playwright/test'

// Runs against `next dev` with PLANNER_DATA=fake (sample data, sign-in bypassed locally).
// The sample data sits in December 2026, so the strip is opened on 18 Dec 2026.

test('timeline shows the day with stacked cards', async ({ page }) => {
  await page.goto('/?date=2026-12-18')
  const day = page.getByTestId('day-2026-12-18')
  await expect(day.getByRole('link')).toHaveCount(3)
  await expect(page.getByText('December 2026').first()).toBeVisible()
})

test('month view shows 31 columns for December', async ({ page }) => {
  await page.goto('/?date=2026-12-18')
  await page.getByRole('link', { name: 'Month' }).click()
  await page.waitForURL(/view=month/)
  await page.goto('/?view=month&date=2026-12-01')
  await expect(page.getByTestId(/^mday-/)).toHaveCount(31)
})

test('line toggle filters cards', async ({ page }) => {
  await page.goto('/?date=2026-12-18')
  await expect(page.getByText('Lookbook carousel')).toBeVisible()
  await page.getByRole('link', { name: 'INS', exact: true }).click()
  await page.waitForURL(/lines=INS/)
  await expect(page.getByText('Lookbook carousel')).toHaveCount(0)
  await expect(page.getByTestId('day-2026-12-17').getByText('INS last 02 — EU41 fit check')).toBeVisible()
})

test('Season images shows products, not content', async ({ page }) => {
  await page.goto('/?date=2026-12-18')
  await page.getByRole('link', { name: 'Season images' }).click()
  await page.waitForURL(/season-images/)
  await expect(page.getByRole('heading', { name: 'SS27' })).toBeVisible()
  await expect(page.getByText('SS27 Drop 01', { exact: true }).last()).toBeVisible()
  await expect(page.locator('main').getByText('SS27 teaser reel')).toHaveCount(0)
})

test('create a commission, see it on its due date, then delete it', async ({ page }) => {
  await page.goto('/?date=2026-12-18')
  await page.getByRole('link', { name: '+ New item' }).click()
  await page.waitForURL(/items\/new/)
  await page.getByLabel('Title').fill('E2E commission')
  await page.getByText('Commission / Collab', { exact: true }).click()
  await page.getByLabel('Start date').fill('2026-12-10')
  await page.getByLabel('Due date').fill('2026-12-24')
  await page.getByText('Revisions', { exact: true }).click()
  await page.getByRole('button', { name: 'Save item' }).click()
  await page.waitForURL(/date=2026-12-24/)
  const card = page.getByTestId('day-2026-12-24').getByRole('link', { name: /E2E commission/ })
  await expect(card).toBeVisible()
  await expect(card.getByText('50%')).toBeVisible()

  await card.click()
  await page.waitForURL(/items\//)
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.waitForURL((u) => u.pathname === '/')
  await page.goto('/?date=2026-12-24')
  await expect(page.getByText('E2E commission')).toHaveCount(0)
})
