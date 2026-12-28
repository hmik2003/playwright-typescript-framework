import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

/** Reads and prepares data straight in the shop's database, to check what the API really saved. */
export class ShopDatabase {
  private db = new DatabaseSync(`shop/data/shop-${process.env.PORT || 4300}.db`)

  constructor() {
    this.db.exec('PRAGMA busy_timeout = 5000')
  }

  one<T>(sql: string, ...values: (string | number)[]) {
    return this.db.prepare(sql).get(...values) as T
  }

  all<T>(sql: string, ...values: (string | number)[]) {
    return this.db.prepare(sql).all(...values) as T[]
  }

  /** A product that is not listed in the shop, so its stock belongs to one test only. */
  addHiddenProduct({ price = 700, stock = 5 } = {}) {
    const name = `Test tea ${randomUUID()}`
    const { lastInsertRowid } = this.db.prepare("INSERT INTO products (name, price, stock, colour, listed) VALUES (?, ?, ?, '#888', 0)").run(name, price, stock)
    return { id: Number(lastInsertRowid), name, price, stock }
  }

  stockOf(productId: number) {
    return this.one<{ stock: number }>('SELECT stock FROM products WHERE id = ?', productId).stock
  }

  close() {
    this.db.close()
  }
}
