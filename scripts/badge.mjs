/** Turns the merged test results into the "tests" badge of the README, so the number is always the real one. */
import { readFileSync, writeFileSync } from 'node:fs'

const [results, out] = process.argv.slice(2)
const { expected, unexpected, flaky } = JSON.parse(readFileSync(results, 'utf8')).stats
const total = expected + unexpected + flaky
writeFileSync(out, JSON.stringify({ schemaVersion: 1, label: 'tests', message: `${expected} of ${total} passed`, color: unexpected ? 'red' : flaky ? 'yellow' : 'brightgreen' }))
console.log(readFileSync(out, 'utf8'))
