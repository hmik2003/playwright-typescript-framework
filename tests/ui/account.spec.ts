import { randomUUID } from 'node:crypto'
import { expect, test } from '../support/fixtures.ts'

test('a customer signs in and sees their own menu', async ({ customer, login, shop }) => {
  await login.open()
  await login.signIn(customer.email, customer.password)
  await expect(shop.nav.getByRole('link')).toHaveText(['Shop', 'Cart (0)', 'My orders'])
})

test('a wrong password shows a clear message and keeps the email', async ({ customer, login }) => {
  await login.open()
  await login.signIn(customer.email, 'not-my-password')
  await expect(login.alert).toHaveText('Email or password is wrong')
  await expect(login.email).toHaveValue(customer.email)
  await expect(login.submit).toBeEnabled()
})

test('a visitor creates an account and can shop straight away', async ({ page, shop }) => {
  await page.goto('/register')
  await page.getByLabel('Name').fill('Bilal Ahmed')
  await page.getByLabel('Email').fill(`${randomUUID()}@example.com`)
  await page.getByLabel('Password').fill('kahwa-2027')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(shop.cartLink(0)).toBeVisible()
})

test('a short password is explained on the form', async ({ page }) => {
  await page.goto('/register')
  await page.getByLabel('Name').fill('Bilal Ahmed')
  await page.getByLabel('Email').fill(`${randomUUID()}@example.com`)
  await page.getByLabel('Password').fill('short')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('alert')).toHaveText('Password must have at least 8 characters')
})

test('after signing out, the Back button does not show the cart again', async ({ signedIn, page, shop, cart }) => {
  await signedIn.hasInCart(1)
  await cart.open()
  await expect(cart.quantityOf('Karak Chai')).toHaveValue('1')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(shop.nav.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})

for (const path of ['/cart', '/checkout', '/orders', '/orders/1']) {
  test(`${path} asks a visitor to sign in`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL('/login')
  })
}
