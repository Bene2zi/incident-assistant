using { bene2zi.kb as kb } from '../db/schema';

// Exposes incidents without the technical vector column
service IncidentService {
  @odata.draft.enabled
  entity Incidents as projection on kb.Incidents excluding { embedding };

  type SimilarIncident {
    ID         : UUID;
    title      : String;
    resolution : LargeString;
    score      : Double;
  }

  // Semantic search in the resolved incidents
  function findSimilar(text : String, top : Integer) returns array of SimilarIncident;
}
