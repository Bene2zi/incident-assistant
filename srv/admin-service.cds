// Technical operations, for administrators only
@requires: 'admin'
service AdminService {
  type EmbeddingStatus {
    updated       : Integer;
    withEmbedding : Integer;
    total         : Integer;
  }

  // Generates the embeddings that are still missing
  action embedMissing() returns EmbeddingStatus;

  // Generates a suggestion without saving anything. Used by the quality tests
  action previewSuggestion(title : String, description : String) returns LargeString;
}
