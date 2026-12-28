import { readFile } from 'node:fs/promises'

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4004'
const NOT_FOUND = 'No similar incident found.'
const cases = JSON.parse(await readFile(new URL('../test/suggestions.json', import.meta.url), 'utf8'))

// Asks the running CAP server for a suggestion. Nothing is saved
async function preview({ title, description }) {
  const response = await fetch(`${BASE_URL}/odata/v4/admin/previewSuggestion`, {
    method: 'POST',
    // alice is a mock user that exists only in development
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${btoa('alice:')}` },
    body: JSON.stringify({ title, description })
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`)
  return (await response.json()).value
}

const passed = { positive: 0, negative: 0 }
const total = { positive: 0, negative: 0 }
for (const testCase of cases) {
  const kind = testCase.expected.length ? 'positive' : 'negative'
  const suggestion = await preview(testCase)
  // Positive: cites an expected incident. Negative: gives no suggestion
  const ok = kind === 'positive'
    ? testCase.expected.some(ID => suggestion.includes(ID))
    : suggestion === NOT_FOUND
  total[kind]++
  if (ok) passed[kind]++
  console.log(`${ok ? 'OK   ' : 'FAIL '} ${kind}  ${testCase.title}`)
  if (!ok) console.log(`${suggestion.replace(/^/gm, '          ')}\n`)
}
console.log(`\nCorrect suggestions: ${passed.positive} of ${total.positive}`)
console.log(`Correct refusals:    ${passed.negative} of ${total.negative}`)
