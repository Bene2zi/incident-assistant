const SERVICE = `${process.env.BASE_URL ?? 'http://localhost:4004'}/odata/v4/incident`

// alice is a mock user that exists only in development
const AUTH = { Authorization: `Basic ${btoa('alice:')}` }

// Sends a request to the running CAP server and returns the JSON body
async function call(path, options) {
  const response = await fetch(`${SERVICE}/${path}`, { ...options, headers: { ...AUTH, ...options?.headers } })
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`)
  return response.json()
}

// Asks for a suggestion for each open incident. Each one can call the LLM once
const { value: open } = await call("Incidents?$filter=status eq 'Open'&$select=ID,title&$orderby=ID")
for (const { ID, title } of open) {
  const { suggestedResolution } = await call(
    `Incidents(ID=${ID},IsActiveEntity=true)/IncidentService.suggestResolution`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  console.log(`=== ${title}\n${suggestedResolution}\n`)
}
