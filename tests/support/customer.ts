import { randomUUID } from 'node:crypto'
import { expect, type APIRequestContext } from '@playwright/test'

export const PRODUCTS = {
  karak: { id: 1, name: 'Karak Chai', price: 450 },
  pinkTea: { id: 2, name: 'Kashmiri Pink Tea', price: 950 },
  kahwa: { id: 3, name: 'Peshawari Kahwa', price: 600 },
  doodhPatti: { id: 4, name: 'Doodh Patti', price: 400 },
  masala: { id: 5, name: 'Masala Chai', price: 500 },
  cups: { id: 6, name: 'Clay Cup Set', price: 1500 },
  kettle: { id: 7, name: 'Steel Kettle', price: 2400 }, // only 3 in stock
  saffron: { id: 8, name: 'Saffron Kahwa', price: 1800 }, // sold out
} as const

export const DELIVERY_FEE = 250

export const ADDRESS = { fullName: 'Ayesha Khan', phone: '+92 300 0000000', address: '12 Margalla Road', city: 'Islamabad' }

export type Order = { id: number; subtotal: number; discount: number; delivery: number; total: number; items: { name: string; quantity: number; price: number }[] }

/** A new shopper with their own account, so tests can run side by side without sharing anything. */
export class Customer {
  readonly name = 'Ayesha Khan'
  readonly email = `ayesha.${randomUUID()}@example.com`
  readonly password = 'chai-and-samosa'
  token = ''

  constructor(private request: APIRequestContext) {}

  async register() {
    const res = await this.request.post('/api/users', { data: { name: this.name, email: this.email, password: this.password } })
    expect(res.status(), await res.text()).toBe(201)
    this.token = (await res.json()).token
    return this
  }

  send(method: string, path: string, data?: unknown) {
    return this.request.fetch(`/api${path}`, { method, data, headers: { authorization: `Bearer ${this.token}` } })
  }

  async hasInCart(productId: number, quantity = 1) {
    const res = await this.send('PUT', `/cart/${productId}`, { quantity })
    expect(res.status(), await res.text()).toBe(200)
  }

  async order(extra: object = {}): Promise<Order> {
    const res = await this.send('POST', '/orders', { ...ADDRESS, ...extra })
    expect(res.status(), await res.text()).toBe(201)
    return res.json()
  }
}
