import { PRODUCTS } from '../support/customer.ts'
import { expect, test } from '../support/fixtures.ts'

test('when the product list fails, the visitor can try again', async ({ page, shop }) => {
  let broken = true
  await page.route('**/api/products?*', (route) => (broken ? route.fulfill({ status: 503, json: {} }) : route.continue()))
  await shop.open()
  await expect(page.getByRole('alert')).toHaveText('Something went wrong on our side. Please try again.')
  broken = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(shop.count).toHaveText('8 products')
})

test('losing the connection at checkout keeps the form and allows a retry', async ({ signedIn, page, checkout }) => {
  await signedIn.hasInCart(PRODUCTS.karak.id)
  await checkout.open()
  await checkout.fill()
  await page.route('**/api/orders', (route) => route.abort('internetdisconnected'))
  await checkout.placeOrder.click()
  await expect(checkout.alert).toContainText('We could not reach the shop')
  await page.unroute('**/api/orders')
  await checkout.placeOrder.click()
  await expect(checkout.confirmation).toBeVisible()
})

test('a session that ended on the server sends the customer to sign in', async ({ signedIn, page, cart }) => {
  await signedIn.send('POST', '/logout')
  await cart.open()
  await expect(page).toHaveURL('/login')
})

test('a product name with HTML in it is shown as plain text', async ({ page, shop }) => {
  const name = '<img src=x onerror="document.title=\'hacked\'">'
  await page.route('**/api/products?*', (route) => route.fulfill({ json: [{ id: 1, name, price: 100, stock: 9, colour: '#333333' }] }))
  await shop.open()
  await expect(shop.productNames).toHaveText([name])
  await expect(page).toHaveTitle('Teas and teaware | Chai Stop')
})
