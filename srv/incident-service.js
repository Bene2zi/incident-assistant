import cds from '@sap/cds'
import { embedIncident } from './lib/embeddings.js'
import { findSimilarIncidents } from './lib/search.js'
import { suggestResolution } from './lib/suggestion.js'

const LOG = cds.log('suggestion')

export default class IncidentService extends cds.ApplicationService {
  init() {
    const { Incidents } = this.entities

    // Refresh the embedding when an active incident is created or changed
    this.after(['CREATE', 'UPDATE'], Incidents, async (result, req) => {
      // VECTOR_EMBEDDING exists only in SAP HANA, not in the local SQLite
      if (cds.db.kind !== 'hana') return
      const ID = result?.ID ?? req.data.ID
      if (ID) await embedIncident(ID)
    })

    // Semantic search in the resolved incidents
    this.on('findSimilar', async req => {
      const { text, top } = req.data
      if (!text?.trim()) return req.reject(400, 'Enter a text to search for.')
      if (cds.db.kind !== 'hana') return req.reject(501, 'Semantic search requires SAP HANA. Use the hybrid profile.')
      const found = await findSimilarIncidents(text, top)
      return found.map(({ ID, title, resolution, score }) => ({ ID, title, resolution, score }))
    })

    // Generates and saves the suggestion of an active incident
    this.on('suggestResolution', Incidents, async req => {
      const { ID } = req.params.at(-1)
      if (cds.db.kind !== 'hana') return req.reject(501, 'Suggestions require SAP HANA. Use the hybrid profile.')

      const { Incidents: DbIncidents } = cds.entities('bene2zi.kb')
      const incident = await SELECT.one.from(DbIncidents).columns('ID', 'title', 'description').where({ ID })
      if (!incident) return req.reject(404, 'Incident not found.')

      let suggestion
      try {
        suggestion = await suggestResolution(incident)
      } catch (error) {
        // Details go to the log only, the user gets a clear message
        LOG.error('Suggestion failed:', error.message, error.cause?.message ?? '')
        return req.reject(502, 'The suggestion could not be generated. Try again later.')
      }

      await UPDATE(DbIncidents).set({ suggestedResolution: suggestion }).where({ ID })
      return this.run(SELECT.one.from(Incidents, { ID, IsActiveEntity: true }))
    })

    // Drafts have no saved text yet, so there is nothing to search with
    this.on('suggestResolution', Incidents.drafts, req =>
      req.reject(409, 'Save the incident before you ask for a suggestion.'))

    return super.init()
  }
}
