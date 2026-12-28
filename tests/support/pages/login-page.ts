import type { Page } from '@playwright/test'

export class LoginPage {
  readonly email
  readonly password
  readonly submit
  readonly alert

  constructor(private page: Page) {
    this.email = page.getByLabel('Email')
    this.password = page.getByLabel('Password')
    this.submit = page.getByRole('button', { name: 'Sign in' })
    this.alert = page.getByRole('alert')
  }

  open() {
    return this.page.goto('/login')
  }

  async signIn(email: string, password: string) {
    await this.email.fill(email)
    await this.password.fill(password)
    await this.submit.click()
  }
}
