import { DELIVERY_FEE, PRODUCTS } from '../support/customer.ts'
import { expect, test } from '../support/fixtures.ts'

test('a new cart is empty and costs nothing', async ({ customer }) => {
  const res = await customer.send('GET', '/cart')
  expect(await res.json()).toEqual({ items: [], subtotal: 0, discount: 0, delivery: 0, total: 0 })
})

test('the subtotal is price times quantity, added up', async ({ customer }) => {
  await customer.hasInCart(PRODUCTS.karak.id, 2)
  await customer.hasInCart(PRODUCTS.kahwa.id, 1)
  const cart = await (await customer.send('GET', '/cart')).json()
  expect(cart).toMatchObject({ subtotal: 2 * 450 + 600, delivery: DELIVERY_FEE, total: 1750 })
})

test.describe('Quantity limits', () => {
  for (const quantity of [1, 10]) {
    test(`${quantity} is accepted`, async ({ customer }) => {
      expect((await customer.send('PUT', `/cart/${PRODUCTS.masala.id}`, { quantity })).status()).toBe(200)
    })
  }
  for (const quantity of [0, 11, -1, 1.5, '2', null]) {
    test(`${JSON.stringify(quantity)} is refused`, async ({ customer }) => {
      const res = await customer.send('PUT', `/cart/${PRODUCTS.masala.id}`, { quantity })
      expect(res.status()).toBe(422)
      expect(await res.json()).toEqual({ error: 'Quantity must be between 1 and 10' })
    })
  }
})

test.describe('Free delivery from Rs 3,000', () => {
  const carts = [
    { subtotal: 2950, items: [PRODUCTS.pinkTea, PRODUCTS.cups, PRODUCTS.masala], delivery: DELIVERY_FEE },
    { subtotal: 3000, items: [PRODUCTS.kettle, PRODUCTS.kahwa], delivery: 0 },
    { subtotal: 3350, items: [PRODUCTS.kettle, PRODUCTS.pinkTea], delivery: 0 },
  ]
  for (const { subtotal, items, delivery } of carts) {
    test(`a cart of Rs ${subtotal} pays Rs ${delivery}`, async ({ customer }) => {
      for (const item of items) await customer.hasInCart(item.id)
      expect(await (await customer.send('GET', '/cart')).json()).toMatchObject({ subtotal, delivery, total: subtotal + delivery })
    })
  }
})

test.describe('Coupons', () => {
  test('CHAI10 takes 10% off, in small or capital letters', async ({ customer }) => {
    await customer.hasInCart(PRODUCTS.masala.id, 2)
    for (const code of ['CHAI10', 'chai10']) {
      const cart = await (await customer.send('GET', `/cart?coupon=${code}`)).json()
      expect(cart).toMatchObject({ subtotal: 1000, discount: 100, delivery: DELIVERY_FEE, total: 1150 })
    }
  })

  test('an expired coupon is refused', async ({ customer }) => {
    const res = await customer.send('GET', '/cart?coupon=WINTER25')
    expect(res.status()).toBe(422)
    expect(await res.json()).toEqual({ error: 'This coupon has expired' })
  })

  test('an unknown coupon is refused', async ({ customer }) => {
    expect(await (await customer.send('GET', '/cart?coupon=FREE100')).json()).toEqual({ error: 'This coupon does not exist' })
  })
})

test('a sold out product cannot be added', async ({ customer }) => {
  const res = await customer.send('PUT', `/cart/${PRODUCTS.saffron.id}`, { quantity: 1 })
  expect(res.status()).toBe(409)
  expect(await res.json()).toEqual({ error: 'Sold out' })
})

test('nobody can add more than there is in stock', async ({ customer }) => {
  const res = await customer.send('PUT', `/cart/${PRODUCTS.kettle.id}`, { quantity: 4 })
  expect(res.status()).toBe(409)
  expect(await res.json()).toEqual({ error: 'Only 3 left' })
})

test('two customers do not share a cart', async ({ customer, otherCustomer }) => {
  await customer.hasInCart(PRODUCTS.karak.id)
  expect(await (await otherCustomer.send('GET', '/cart')).json()).toMatchObject({ items: [] })
})
