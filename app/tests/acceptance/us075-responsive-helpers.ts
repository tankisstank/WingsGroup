import { expect, test } from '@playwright/test'
import type { Us075Fixture } from '../../scripts/us075-acceptance-fixtures'
import { openProduct, selectTab } from './us075-browser-helpers'

export function registerUs075ResponsiveTests(getFixture: () => Us075Fixture) {
  for (const width of [390, 768, 1440]) {
    test(`gallery and departure controls remain usable at ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 })
      await openProduct(page, getFixture(), 'go-authoring', 'goEditor')
      await selectTab(page, 'Tổng quan')
      const gallery = page.getByLabel('Ảnh gallery đã chọn', { exact: true })
      await expect(gallery.getByRole('img')).toBeVisible({ timeout: 20000 })
      await expect(gallery.getByRole('button', { name: /^Gỡ ảnh / })).toBeVisible()
      const image = gallery.getByRole('img')
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true)
      const dimensions = await page.evaluate(() => ({
        width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      }))
      expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width + 1)
      await page.screenshot({ path: testInfo.outputPath(`gallery-${width}.png`), fullPage: true })
      await selectTab(page, 'Lịch bay & xuất bản')
      const departures = page.getByRole('region', { name: 'Quản lý ngày khởi hành', exact: true })
      await departures.getByRole('button', { name: 'Thêm lịch', exact: true }).click()
      const form = departures.getByRole('group', { name: 'Form lịch khởi hành' })
      await expect(form.getByLabel('Ngày khởi hành', { exact: true })).toBeVisible()
      await expect(form.getByRole('button', { name: 'Lưu & hoàn tất', exact: true })).toBeVisible()
      await form.getByRole('button', { name: 'Hủy', exact: true }).click()
      await page.screenshot({ path: testInfo.outputPath(`departures-${width}.png`), fullPage: true })
    })
  }
}
