import type { Page } from '@playwright/test'
import { ADDRESS } from '../customer.ts'

export class CheckoutPage {
  readonly placeOrder
  readonly alert
  readonly confirmation

  constructor(private page: Page) {
    this.placeOrder = page.getByRole('button', { name: 'Place order' })
    this.alert = page.getByRole('alert')
    this.confirmation = page.getByRole('status')
  }

  open() {
    return this.page.goto('/checkout')
  }

  async fill(details: Partial<typeof ADDRESS> = {}) {
    const { fullName, phone, address, city } = { ...ADDRESS, ...details }
    await this.page.getByLabel('Full name').fill(fullName)
    await this.page.getByLabel('Phone').fill(phone)
    await this.page.getByLabel('Address').fill(address)
    await this.page.getByLabel('City').fill(city)
  }
}
