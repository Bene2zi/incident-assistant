import cds from '@sap/cds'
import { embedIncident } from './lib/embeddings.js'
import { suggestResolution } from './lib/suggestion.js'

export default class AdminService extends cds.ApplicationService {
  init() {
    // Generates the missing embeddings and returns the current status
    this.on('embedMissing', async req => {
      if (cds.db.kind !== 'hana') return req.reject(501, 'Embeddings require SAP HANA. Use the hybrid profile.')

      const { Incidents } = cds.entities('bene2zi.kb')
      const missing = await SELECT.from(Incidents).columns('ID').where('embedding is null')
      for (const { ID } of missing) await embedIncident(ID)

      const [{ total }] = await SELECT.from(Incidents).columns('count(*) as total')
      const [{ open }] = await SELECT.from(Incidents).columns('count(*) as open').where('embedding is null')
      return { updated: missing.length, withEmbedding: total - open, total }
    })

    // Generates a suggestion for the given text without saving it
    this.on('previewSuggestion', async req => {
      if (cds.db.kind !== 'hana') return req.reject(501, 'Suggestions require SAP HANA. Use the hybrid profile.')
      return suggestResolution(req.data)
    })

    return super.init()
  }
}
