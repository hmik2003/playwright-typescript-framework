import AxeBuilder from '@axe-core/playwright'
import { PRODUCTS } from '../support/customer.ts'
import { expect, test } from '../support/fixtures.ts'

const pages = [
  { path: '/', heading: 'Teas and teaware' },
  { path: '/login', heading: 'Sign in' },
  { path: '/register', heading: 'Create account' },
  { path: '/cart', heading: 'Your cart' },
  { path: '/checkout', heading: 'Checkout' },
  { path: '/orders', heading: 'My orders' },
]

for (const { path, heading } of pages) {
  test(`${path} has no WCAG 2.2 A or AA problems`, async ({ signedIn, page }) => {
    await signedIn.hasInCart(PRODUCTS.karak.id)
    await page.goto(path)
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible()
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  })
}

test('a customer can sign in with only the keyboard', async ({ customer, page, login, shop }) => {
  await login.open()
  await login.email.focus()
  await page.keyboard.type(customer.email)
  await page.keyboard.press('Tab')
  await page.keyboard.type(customer.password)
  await page.keyboard.press('Enter')
  await expect(shop.cartLink(0)).toBeVisible()
})

test('an error on a form is announced to screen readers', async ({ login }) => {
  await login.open()
  await login.signIn('nobody@example.com', 'wrong-password')
  await expect(login.alert).toHaveRole('alert')
  await expect(login.alert).toBeVisible()
})
