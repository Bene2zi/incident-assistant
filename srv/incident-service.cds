using { bene2zi.kb as kb } from '../db/schema';

// Exposes incidents without the technical vector column.
// Only consultants have access, because suggestions generate costs
@requires: 'consultant'
service IncidentService {
  @odata.draft.enabled
  entity Incidents as projection on kb.Incidents excluding { embedding }
    actions {
      // Suggests a resolution based on similar resolved incidents
      action suggestResolution() returns Incidents;
    };

  type SimilarIncident {
    ID         : UUID;
    title      : String;
    resolution : LargeString;
    score      : Double;
  }

  // Semantic search in the resolved incidents
  function findSimilar(text : String, top : Integer) returns array of SimilarIncident;
}
