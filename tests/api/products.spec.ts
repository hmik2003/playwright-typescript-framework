import { PRODUCTS } from '../support/customer.ts'
import { expect, test } from '../support/fixtures.ts'

type Product = { id: number; name: string; price: number; stock: number; colour: string }

test('every product has the fields the shop needs', async ({ request }) => {
  const products: Product[] = await (await request.get('/api/products')).json()
  expect(products).toHaveLength(8)
  for (const product of products) {
    expect.soft(product).toEqual({
      id: expect.any(Number),
      name: expect.stringMatching(/\S/),
      price: expect.any(Number),
      stock: expect.any(Number),
      colour: expect.stringMatching(/^#[0-9a-f]{6}$/),
    })
    expect.soft(product.price).toBeGreaterThan(0)
  }
})

test.describe('Search', () => {
  const searches = [
    { text: 'chai', finds: ['Karak Chai', 'Masala Chai'] },
    { text: 'KAHWA', finds: ['Peshawari Kahwa', 'Saffron Kahwa'] },
    { text: '  kettle ', finds: ['Steel Kettle'] },
    { text: 'coffee', finds: [] },
    { text: "' OR 1=1 --", finds: [] },
    { text: '%', finds: [] },
  ]
  for (const { text, finds } of searches) {
    test(`"${text}" finds ${finds.length} products`, async ({ request }) => {
      const res = await request.get('/api/products', { params: { search: text } })
      expect(res.status()).toBe(200)
      expect((await res.json()).map((p: Product) => p.name)).toEqual(finds)
    })
  }
})

test('products can be sorted by price in both directions', async ({ request }) => {
  const prices = async (sort: string) => ((await (await request.get('/api/products', { params: { sort } })).json()) as Product[]).map((p) => p.price)
  const lowToHigh = await prices('price-low')
  expect(lowToHigh).toEqual([...lowToHigh].sort((a, b) => a - b))
  expect(await prices('price-high')).toEqual([...lowToHigh].reverse())
})

test('an unknown sort order is refused', async ({ request }) => {
  expect((await request.get('/api/products?sort=random')).status()).toBe(400)
})

test('one product can be read by its number', async ({ request }) => {
  const res = await request.get(`/api/products/${PRODUCTS.karak.id}`)
  expect(await res.json()).toMatchObject({ name: 'Karak Chai', price: 450 })
})

test('a product that does not exist gives 404', async ({ request }) => {
  const res = await request.get('/api/products/999999')
  expect(res.status()).toBe(404)
  expect(await res.json()).toEqual({ error: 'Product not found' })
})
