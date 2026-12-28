import { readFile } from 'node:fs/promises'

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4004'
// alice is a mock user that exists only in development
const headers = { Authorization: `Basic ${btoa('alice:')}` }
const questions = JSON.parse(await readFile(new URL('../test/questions.json', import.meta.url), 'utf8'))

// Calls the semantic search of the running CAP server
async function findSimilar(text) {
  const literal = encodeURIComponent(`'${text.replaceAll("'", "''")}'`)
  const response = await fetch(`${BASE_URL}/odata/v4/incident/findSimilar(text=@t,top=3)?@t=${literal}`, { headers })
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`)
  return (await response.json()).value
}

let hits = 0
for (const { question, expected } of questions) {
  const found = await findSimilar(question)
  const position = found.findIndex(({ ID }) => expected.includes(ID)) + 1
  if (position) hits++
  console.log(`${position ? `OK  #${position}` : 'MISS  '}  ${question}`)
  for (const { score, title } of found) console.log(`          ${score.toFixed(3)}  ${title}`)
}
console.log(`\nExpected incident in the top 3: ${hits} of ${questions.length}`)

// No resolved incident is related to this text: its score helps to define MIN_SCORE
const [unrelated] = await findSimilar('Label printer prints blank pages and the self-test is also blank')
console.log(`Best score for an unrelated text: ${unrelated.score.toFixed(3)}  ${unrelated.title}`)
