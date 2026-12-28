import { PRODUCTS } from '../support/customer.ts'
import { expect, test } from '../support/fixtures.ts'

test('from the shop to a finished order', async ({ signedIn: _, page, shop, cart, checkout }) => {
  await test.step('put two products in the cart', async () => {
    await shop.open()
    await shop.addButton('Karak Chai').click()
    await expect(shop.cartLink(1)).toBeVisible()
    await shop.addButton('Clay Cup Set').click()
    await shop.cartLink(2).click()
  })
  await test.step('check the amounts and go to checkout', async () => {
    await cart.expectTotals({ subtotal: 'Rs 1,950', delivery: 'Rs 250', total: 'Rs 2,200' })
    await cart.checkoutLink.click()
  })
  await test.step('fill in the address and order', async () => {
    await checkout.fill()
    await checkout.placeOrder.click()
    await expect(checkout.confirmation).toHaveText('Thank you, Ayesha Khan. We will deliver to Islamabad.')
  })
  await test.step('the order is in the list and the cart is empty', async () => {
    await expect(shop.cartLink(0)).toBeVisible()
    await page.getByRole('link', { name: 'My orders' }).click()
    await expect(page.getByRole('row').filter({ hasText: 'Rs 2,200' })).toHaveCount(1)
  })
})

test('the coupon from the cart is used in the order', async ({ signedIn, page, cart, checkout }) => {
  await signedIn.hasInCart(PRODUCTS.masala.id, 2)
  await cart.open()
  await cart.coupon.fill('CHAI10')
  await cart.applyCoupon.click()
  await expect(page.getByTestId('total')).toHaveText('Rs 1,150')
  await cart.checkoutLink.click()
  await checkout.fill()
  await checkout.placeOrder.click()
  await expect(checkout.confirmation).toBeVisible()
  await cart.expectTotals({ subtotal: 'Rs 1,000', discount: '-Rs 100', delivery: 'Rs 250', total: 'Rs 1,150' })
})

test('a wrong phone number is explained and nothing typed is lost', async ({ signedIn, page, checkout }) => {
  await signedIn.hasInCart(PRODUCTS.karak.id)
  await checkout.open()
  await checkout.fill({ phone: 'call me' })
  await checkout.placeOrder.click()
  await expect(checkout.alert).toHaveText('Phone number is not valid')
  await expect(page.getByLabel('Address')).toHaveValue('12 Margalla Road')
})

test('a double click places one order', async ({ signedIn, page, checkout }) => {
  await signedIn.hasInCart(PRODUCTS.karak.id)
  let sent = 0
  await page.route('**/api/orders', async (route) => {
    sent += 1
    // Keep the first request open for a moment, as on a slow connection
    await new Promise((done) => setTimeout(done, 300))
    await route.continue()
  })
  await checkout.open()
  await checkout.fill()
  await checkout.placeOrder.dblclick()
  await expect(checkout.confirmation).toBeVisible()
  expect(sent).toBe(1)
})
