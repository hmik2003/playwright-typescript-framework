import { PRODUCTS } from '../support/customer.ts'
import { expect, test } from '../support/fixtures.ts'

test('adding a product twice raises its quantity', async ({ signedIn: _, shop, cart }) => {
  await shop.open()
  await shop.addButton('Karak Chai').click()
  await expect(shop.cartLink(1)).toBeVisible()
  await shop.addButton('Karak Chai').click()
  await expect(shop.cartLink(2)).toBeVisible()
  await cart.open()
  await expect(cart.quantityOf('Karak Chai')).toHaveValue('2')
})

test('changing the quantity updates every amount', async ({ signedIn, cart }) => {
  await signedIn.hasInCart(PRODUCTS.cups.id)
  await cart.open()
  await cart.expectTotals({ subtotal: 'Rs 1,500', delivery: 'Rs 250', total: 'Rs 1,750' })
  await cart.setQuantity('Clay Cup Set', 2)
  await cart.expectTotals({ subtotal: 'Rs 3,000', delivery: 'Free', total: 'Rs 3,000' })
})

test('a quantity over the limit is refused and put back', async ({ signedIn, cart }) => {
  await signedIn.hasInCart(PRODUCTS.masala.id, 2)
  await cart.open()
  await cart.setQuantity('Masala Chai', 11)
  await expect(cart.alert).toHaveText('Quantity must be between 1 and 10')
  await expect(cart.quantityOf('Masala Chai')).toHaveValue('2')
})

test('removing the last product empties the cart', async ({ signedIn, page, cart }) => {
  await signedIn.hasInCart(PRODUCTS.kahwa.id)
  await cart.open()
  await cart.removeButton('Peshawari Kahwa').click()
  await expect(page.getByText('Your cart is empty.')).toBeVisible()
})

test('a valid coupon shows the discount', async ({ signedIn, cart }) => {
  await signedIn.hasInCart(PRODUCTS.masala.id, 2)
  await cart.open()
  await cart.coupon.fill('CHAI10')
  await cart.applyCoupon.click()
  await cart.expectTotals({ subtotal: 'Rs 1,000', discount: '-Rs 100', delivery: 'Rs 250', total: 'Rs 1,150' })
})

test('an expired coupon changes nothing', async ({ signedIn, cart }) => {
  await signedIn.hasInCart(PRODUCTS.masala.id, 2)
  await cart.open()
  await cart.coupon.fill('WINTER25')
  await cart.applyCoupon.click()
  await expect(cart.alert).toHaveText('This coupon has expired')
  await cart.expectTotals({ subtotal: 'Rs 1,000', delivery: 'Rs 250', total: 'Rs 1,250' })
})

test('the cart is still there after a reload', async ({ signedIn, page, cart }) => {
  await signedIn.hasInCart(PRODUCTS.pinkTea.id, 3)
  await cart.open()
  await page.reload()
  await expect(cart.quantityOf('Kashmiri Pink Tea')).toHaveValue('3')
})
