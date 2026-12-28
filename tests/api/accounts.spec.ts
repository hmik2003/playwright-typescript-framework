import { randomUUID } from 'node:crypto'
import { expect, test } from '../support/fixtures.ts'

const newEmail = () => `${randomUUID()}@example.com`

test.describe('Create account', () => {
  test('a new customer gets an account and is signed in', async ({ request }) => {
    const email = newEmail()
    const res = await request.post('/api/users', { data: { name: 'Bilal', email, password: '12345678' } })
    expect(res.status()).toBe(201)
    expect(await res.json()).toEqual({ name: 'Bilal', email, token: expect.stringMatching(/^[0-9a-f]{48}$/) })
  })

  const rejected = [
    { why: 'no name', data: { name: ' ' }, error: 'Name is required' },
    { why: 'no email', data: { email: '' }, error: 'Email address is not valid' },
    { why: 'an email without a domain', data: { email: 'bilal@' }, error: 'Email address is not valid' },
    { why: 'a password of 7 characters', data: { password: '1234567' }, error: 'Password must have at least 8 characters' },
  ]
  for (const { why, data, error } of rejected) {
    test(`is refused with ${why}`, async ({ request }) => {
      const res = await request.post('/api/users', { data: { name: 'Bilal', email: newEmail(), password: '12345678', ...data } })
      expect(res.status()).toBe(422)
      expect(await res.json()).toEqual({ error })
    })
  }

  test('the same email cannot be used twice, also in capital letters', async ({ request, customer }) => {
    const res = await request.post('/api/users', { data: { name: 'Copy', email: customer.email.toUpperCase(), password: '12345678' } })
    expect(res.status()).toBe(409)
  })
})

test.describe('Sign in', () => {
  test('works with the right password', async ({ request, customer }) => {
    const res = await request.post('/api/login', { data: { email: customer.email, password: customer.password } })
    expect(res.status()).toBe(200)
    expect(await res.json()).toMatchObject({ email: customer.email })
  })

  test('a wrong password and an unknown email give the same answer', async ({ request, customer }) => {
    const wrongPassword = await request.post('/api/login', { data: { email: customer.email, password: 'wrong-password' } })
    const unknownEmail = await request.post('/api/login', { data: { email: newEmail(), password: 'wrong-password' } })
    expect(wrongPassword.status()).toBe(401)
    expect(unknownEmail.status()).toBe(401)
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json())
  })

  test('a token stops working after signing out', async ({ customer }) => {
    expect((await customer.send('GET', '/cart')).status()).toBe(200)
    expect((await customer.send('POST', '/logout')).status()).toBe(204)
    expect((await customer.send('GET', '/cart')).status()).toBe(401)
  })
})

test.describe('Without signing in', () => {
  for (const [method, path] of [['GET', '/cart'], ['PUT', '/cart/1'], ['DELETE', '/cart/1'], ['GET', '/orders'], ['POST', '/orders'], ['GET', '/orders/1']]) {
    test(`${method} ${path} is refused`, async ({ request }) => {
      const res = await request.fetch(`/api${path}`, { method })
      expect(res.status()).toBe(401)
      expect(await res.json()).toEqual({ error: 'Please sign in' })
    })
  }
})
