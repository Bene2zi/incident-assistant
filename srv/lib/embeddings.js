import cds from '@sap/cds'

// Must match the dimension of Vector(768) in db/schema.cds
const EMBEDDING_MODEL = 'SAP_GXY.20250407'
const MAX_TEXT_LENGTH = 4000

const UPDATE_EMBEDDING = `
  UPDATE BENE2ZI_KB_INCIDENTS
     SET EMBEDDING = VECTOR_EMBEDDING(TO_NVARCHAR(?), 'DOCUMENT', '${EMBEDDING_MODEL}')
   WHERE ID = ?`

// Builds the text that represents the meaning of an incident
function buildText({ title, description }) {
  return `Title: ${title ?? ''}\nDescription: ${description ?? ''}`.slice(0, MAX_TEXT_LENGTH)
}

// Generates and stores the embedding of one incident
async function embedIncident(ID) {
  const { Incidents } = cds.entities('bene2zi.kb')
  const incident = await SELECT.one.from(Incidents).columns('title', 'description').where({ ID })
  if (!incident) return false
  // User text is always a bound parameter, never part of the SQL string
  await cds.run(UPDATE_EMBEDDING, [buildText(incident), ID])
  return true
}

export { buildText, embedIncident, EMBEDDING_MODEL }
