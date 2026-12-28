import { test as base } from '@playwright/test'
import { Customer } from './customer.ts'
import { ShopDatabase } from './database.ts'
import { CartPage } from './pages/cart-page.ts'
import { CheckoutPage } from './pages/checkout-page.ts'
import { LoginPage } from './pages/login-page.ts'
import { ShopPage } from './pages/shop-page.ts'

type Fixtures = {
  customer: Customer
  otherCustomer: Customer
  database: ShopDatabase
  /** Opens the site as a signed-in customer. The login form has its own tests, so other tests skip it. */
  signedIn: Customer
  shop: ShopPage
  cart: CartPage
  checkout: CheckoutPage
  login: LoginPage
}

export const test = base.extend<Fixtures>({
  customer: async ({ request }, use) => use(await new Customer(request).register()),
  otherCustomer: async ({ request }, use) => use(await new Customer(request).register()),
  database: async ({}, use) => {
    const database = new ShopDatabase()
    await use(database)
    database.close()
  },
  signedIn: async ({ page, customer }, use) => {
    await page.addInitScript((token) => {
      // Only at the start, so that signing out in a test really signs out
      if (sessionStorage.getItem('prepared')) return
      sessionStorage.setItem('prepared', 'yes')
      localStorage.setItem('token', token)
    }, customer.token)
    await use(customer)
  },
  shop: async ({ page }, use) => use(new ShopPage(page)),
  cart: async ({ page }, use) => use(new CartPage(page)),
  checkout: async ({ page }, use) => use(new CheckoutPage(page)),
  login: async ({ page }, use) => use(new LoginPage(page)),
})

export { expect } from '@playwright/test'
