import { ADDRESS, PRODUCTS } from '../support/customer.ts'
import { expect, test } from '../support/fixtures.ts'

test('an order copies the cart and then empties it', async ({ customer }) => {
  await customer.hasInCart(PRODUCTS.karak.id, 2)
  const order = await customer.order({ coupon: 'CHAI10' })
  expect(order).toMatchObject({ subtotal: 900, discount: 90, delivery: 250, total: 1060, items: [{ name: 'Karak Chai', quantity: 2, price: 450 }] })
  expect(await (await customer.send('GET', '/cart')).json()).toMatchObject({ items: [] })
})

test('an empty cart cannot be ordered', async ({ customer }) => {
  const res = await customer.send('POST', '/orders', ADDRESS)
  expect(res.status()).toBe(422)
  expect(await res.json()).toEqual({ error: 'Your cart is empty' })
})

test.describe('Delivery details', () => {
  const missing = [['fullName', 'Full name'], ['phone', 'Phone'], ['address', 'Address'], ['city', 'City']]
  for (const [field, label] of missing) {
    test(`${label} is required`, async ({ customer }) => {
      await customer.hasInCart(PRODUCTS.karak.id)
      const res = await customer.send('POST', '/orders', { ...ADDRESS, [field]: '  ' })
      expect(res.status()).toBe(422)
      expect(await res.json()).toEqual({ error: `${label} is required` })
    })
  }

  test('a phone number with letters is refused', async ({ customer }) => {
    await customer.hasInCart(PRODUCTS.karak.id)
    const res = await customer.send('POST', '/orders', { ...ADDRESS, phone: '0300-CALL-ME' })
    expect(await res.json()).toEqual({ error: 'Phone number is not valid' })
  })
})

test("a customer cannot open someone else's order", async ({ customer, otherCustomer }) => {
  await customer.hasInCart(PRODUCTS.karak.id)
  const { id } = await customer.order()
  expect((await customer.send('GET', `/orders/${id}`)).status()).toBe(200)
  expect((await otherCustomer.send('GET', `/orders/${id}`)).status()).toBe(404)
  expect(await (await otherCustomer.send('GET', '/orders')).json()).toEqual([])
})

test('broken JSON gives a clear error, not a crash', async ({ request, customer }) => {
  const res = await request.post('/api/orders', { data: Buffer.from('{"fullName": '), headers: { authorization: `Bearer ${customer.token}`, 'content-type': 'application/json' } })
  expect(res.status()).toBe(400)
  expect(await res.json()).toEqual({ error: 'The request body is not valid JSON' })
})
