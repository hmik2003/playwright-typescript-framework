import { ADDRESS, PRODUCTS } from '../support/customer.ts'
import { expect, test } from '../support/fixtures.ts'

test('an order is saved with its items, and the amounts add up', async ({ customer, database }) => {
  await customer.hasInCart(PRODUCTS.karak.id, 3)
  await customer.hasInCart(PRODUCTS.cups.id, 1)
  const { id } = await customer.order()

  const order = database.one<{ subtotal: number; discount: number; delivery: number; total: number; city: string }>('SELECT * FROM orders WHERE id = ?', id)
  const { sum } = database.one<{ sum: number }>('SELECT SUM(quantity * price) AS sum FROM order_items WHERE order_id = ?', id)
  expect(order).toMatchObject({ subtotal: 2850, delivery: 250, total: 3100, city: 'Islamabad' })
  expect(sum).toBe(order.subtotal)
})

test('an order lowers the stock by the ordered quantity', async ({ customer, database }) => {
  const tea = database.addHiddenProduct({ stock: 5 })
  await customer.hasInCart(tea.id, 2)
  await customer.order()
  expect(database.stockOf(tea.id)).toBe(3)
})

test('two customers cannot buy the same last item', async ({ customer, otherCustomer, database }) => {
  const lastOne = database.addHiddenProduct({ stock: 1 })
  await customer.hasInCart(lastOne.id)
  await otherCustomer.hasInCart(lastOne.id)

  const answers = await Promise.all([customer, otherCustomer].map((c) => c.send('POST', '/orders', ADDRESS)))

  expect(answers.map((a) => a.status()).sort()).toEqual([201, 409])
  expect(database.stockOf(lastOne.id)).toBe(0)
  expect(database.all('SELECT * FROM order_items WHERE product_id = ?', lastOne.id)).toHaveLength(1)
})

test('a refused order leaves nothing behind', async ({ customer, otherCustomer, database }) => {
  const lastOne = database.addHiddenProduct({ stock: 1 })
  await customer.hasInCart(PRODUCTS.karak.id)
  await customer.hasInCart(lastOne.id)
  await otherCustomer.hasInCart(lastOne.id)
  await otherCustomer.order()

  expect((await customer.send('POST', '/orders', ADDRESS)).status()).toBe(409)
  const saved = database.one<{ n: number }>('SELECT COUNT(*) AS n FROM orders o JOIN users u ON u.id = o.user_id WHERE u.email = ?', customer.email)
  expect(saved.n).toBe(0)
  expect((await (await customer.send('GET', '/cart')).json()).items).toHaveLength(2)
})

test('passwords are never saved as plain text', async ({ customer, database }) => {
  const user = database.one<Record<string, unknown>>('SELECT * FROM users WHERE email = ?', customer.email)
  expect(JSON.stringify(user)).not.toContain(customer.password)
  expect(user.password_hash).toMatch(/^[0-9a-f]{64}$/)
})
