import { test, expect } from '@playwright/test'

test.describe('Homepage', () => {
  test('loads correctly', async ({ page }) => {
    await page.goto('/')
    
    // Check that the page loads
    await expect(page.locator('body')).toBeVisible()
    
    // You can add more specific checks based on your actual homepage content
    // await expect(page).toHaveTitle(/App Store/)
  })

  test('has navigation', async ({ page }) => {
    await page.goto('/')
    
    // Example navigation check - adjust based on your actual navigation
    // await expect(page.locator('nav')).toBeVisible()
  })
})
