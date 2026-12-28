import type { Page } from '@playwright/test'

export class ShopPage {
  readonly search
  readonly sort
  readonly count
  readonly productNames
  readonly nav

  constructor(private page: Page) {
    this.search = page.getByLabel('Search')
    this.sort = page.getByLabel('Sort by')
    this.count = page.getByRole('status')
    this.productNames = page.getByRole('listitem').getByRole('heading')
    this.nav = page.getByRole('navigation', { name: 'Main' })
  }

  open() {
    return this.page.goto('/')
  }

  product(name: string) {
    return this.page.getByRole('listitem').filter({ has: this.page.getByRole('heading', { name, exact: true }) })
  }

  addButton(name: string) {
    return this.product(name).getByRole('button')
  }

  cartLink(count: number) {
    return this.nav.getByRole('link', { name: `Cart (${count})` })
  }
}
