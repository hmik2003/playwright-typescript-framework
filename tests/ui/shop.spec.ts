import { expect, test } from '../support/fixtures.ts'

test.beforeEach(({ shop }) => shop.open())

test('the shop lists all products with a price', async ({ shop }) => {
  await expect(shop.count).toHaveText('8 products')
  await expect(shop.product('Karak Chai')).toContainText('Rs 450')
  await expect(shop.product('Clay Cup Set')).toContainText('Rs 1,500')
})

test('search narrows the list while typing', async ({ shop }) => {
  await shop.search.fill('kahwa')
  await expect(shop.productNames).toHaveText(['Peshawari Kahwa', 'Saffron Kahwa'])
  await expect(shop.count).toHaveText('2 products')
  await shop.search.fill('')
  await expect(shop.count).toHaveText('8 products')
})

test('a search without results says so', async ({ shop }) => {
  await shop.search.fill('espresso')
  await expect(shop.count).toHaveText('No products match your search')
  await expect(shop.productNames).toHaveCount(0)
})

test('search and sort work together', async ({ shop }) => {
  await shop.sort.selectOption('Price, high to low')
  await expect(shop.productNames.first()).toHaveText('Steel Kettle')
  await shop.search.fill('chai')
  await expect(shop.productNames).toHaveText(['Masala Chai', 'Karak Chai'])
})

test('low stock and sold out products are marked', async ({ shop }) => {
  await expect(shop.product('Steel Kettle')).toContainText('Only 3 left')
  await expect(shop.product('Saffron Kahwa')).toContainText('Sold out')
  await expect(shop.addButton('Saffron Kahwa')).toBeDisabled()
})

test('a visitor who adds a product is asked to sign in first', async ({ page, shop }) => {
  await shop.addButton('Karak Chai').click()
  await expect(page.getByText('Sign in to add items to your cart')).toBeVisible()
})
