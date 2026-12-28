import { expect, type Page } from '@playwright/test'

type Totals = { subtotal: string; discount?: string; delivery: string; total: string }

export class CartPage {
  readonly coupon
  readonly applyCoupon
  readonly checkoutLink
  readonly alert

  constructor(private page: Page) {
    this.coupon = page.getByLabel('Coupon')
    this.applyCoupon = page.getByRole('button', { name: 'Apply' })
    this.checkoutLink = page.getByRole('link', { name: 'Go to checkout' })
    this.alert = page.getByRole('alert')
  }

  open() {
    return this.page.goto('/cart')
  }

  quantityOf(name: string) {
    return this.page.getByLabel(`Quantity of ${name}`)
  }

  async setQuantity(name: string, quantity: number) {
    await this.quantityOf(name).fill(String(quantity))
    await this.quantityOf(name).press('Tab')
  }

  removeButton(name: string) {
    return this.page.getByRole('button', { name: `Remove ${name}` })
  }

  async expectTotals({ subtotal, discount, delivery, total }: Totals) {
    await expect.soft(this.page.getByTestId('subtotal')).toHaveText(subtotal)
    if (discount) await expect.soft(this.page.getByTestId('discount')).toHaveText(discount)
    else await expect.soft(this.page.getByTestId('discount')).toHaveCount(0)
    await expect.soft(this.page.getByTestId('delivery')).toHaveText(delivery)
    await expect(this.page.getByTestId('total')).toHaveText(total)
  }
}
