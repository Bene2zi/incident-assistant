import cds from '@sap/cds'
import { embedIncident } from './lib/embeddings.js'
import { findSimilarIncidents } from './lib/search.js'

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
      return findSimilarIncidents(text, top)
    })

    return super.init()
  }
}
