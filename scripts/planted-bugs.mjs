/**
 * Checks the tests themselves. Each round starts the shop with one known bug and runs the tests.
 * The round is good when at least one test fails, because then the tests found the bug.
 *
 *   npm run test:bugs             all bugs
 *   npm run test:bugs -- coupon   one bug
 */
import { spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync, rmSync } from 'node:fs'

const BUGS = {
  delivery: 'Free delivery starts one rupee too late',
  quantity: 'The subtotal ignores the quantity',
  coupon: 'Expired coupons still work',
  oversell: 'The last item can be sold twice',
  privacy: "A customer can read someone else's order",
  session: 'Signing out does not end the session',
  search: 'Search depends on capital letters',
  'double-order': 'A double click sends the order twice',
  html: 'HTML in a product name runs on the page',
  label: 'The email field has no label',
}

const wanted = process.argv.slice(2)
const unknown = wanted.filter((id) => !BUGS[id])
if (unknown.length) throw new Error(`Unknown bug: ${unknown.join(', ')}. Choose from ${Object.keys(BUGS).join(', ')}`)

const RESULTS = 'test-results/planted-bug.json'
const titles = (suite) => [...(suite.suites ?? []).flatMap(titles), ...suite.specs.filter((s) => !s.ok).map((s) => s.title)]

let missed = 0
const rows = []
for (const id of wanted.length ? wanted : Object.keys(BUGS)) {
  rmSync(RESULTS, { force: true })
  const args = ['playwright', 'test', '--project=api', '--project=chromium', '--reporter=json', '--trace=off', ...(process.env.PW_ARGS?.split(' ') ?? [])]
  spawnSync('npx', args, { shell: true, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, SHOP_BUG: id, PLAYWRIGHT_JSON_OUTPUT_NAME: RESULTS } })

  const report = JSON.parse(readFileSync(RESULTS, 'utf8'))
  if (report.stats.expected === 0) throw new Error(`The tests did not run: ${report.errors.map((e) => e.message).join('\n')}`)
  const found = [...new Set(report.suites.flatMap(titles))]
  if (found.length === 0) missed += 1
  rows.push([BUGS[id], found])
  console.log(`${found.length ? 'FOUND ' : 'MISSED'}  ${BUGS[id]}`)
  found.forEach((title) => console.log(`          by "${title}"`))
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const lines = rows.map(([bug, found]) => `| ${bug} | ${found.length ? found.join('<br>') : '**Not found**'} |`)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, ['| Planted bug | Found by |', '| --- | --- |', ...lines, ''].join('\n'))
}
process.exit(missed ? 1 : 0)
