import cds from '@sap/cds'
import { EMBEDDING_MODEL } from './embeddings.js'

const DEFAULT_TOP = 3
const MAX_TOP = 10
const MAX_TEXT_LENGTH = 4000

// Finds the resolved incidents closest in meaning to the given text
async function findSimilarIncidents(text, top, excludeID = '') {
  // TOP is validated as an integer from 1 to 10 before it enters the SQL
  const limit = Math.min(Math.max(Number.parseInt(top, 10) || DEFAULT_TOP, 1), MAX_TOP)

  // The embedding of the search text is calculated once, in the subquery Q
  const sql = `
    SELECT TOP ${limit}
           I.ID         AS "ID",
           I.TITLE      AS "title",
           TO_NVARCHAR(I.DESCRIPTION) AS "description",
           I.RESOLUTION AS "resolution",
           COSINE_SIMILARITY(I.EMBEDDING, Q.VEC) AS "score"
      FROM BENE2ZI_KB_INCIDENTS AS I
     CROSS JOIN (
           SELECT VECTOR_EMBEDDING(TO_NVARCHAR(?), 'QUERY', '${EMBEDDING_MODEL}') AS VEC
             FROM DUMMY ) AS Q
     WHERE I.STATUS = 'Resolved'
       AND I.EMBEDDING IS NOT NULL
       AND I.ID <> ?
     ORDER BY "score" DESC`

  return cds.run(sql, [text.slice(0, MAX_TEXT_LENGTH), excludeID])
}

export { findSimilarIncidents }
