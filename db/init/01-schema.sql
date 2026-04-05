CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('newsletter', 'podcast')),
  title TEXT NOT NULL,
  source_path TEXT NOT NULL,
  published_at DATE NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  guest TEXT,
  word_count INTEGER NOT NULL DEFAULT 0,
  primary_intent TEXT NOT NULL,
  summary TEXT NOT NULL,
  why_it_matters TEXT NOT NULL,
  body_markdown TEXT NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_source_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  heading TEXT NOT NULL,
  level INTEGER NOT NULL,
  content TEXT NOT NULL,
  token_count INTEGER NOT NULL DEFAULT 0,
  embedding vector(1536)
);

CREATE TABLE IF NOT EXISTS topics (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  topic_group TEXT NOT NULL,
  description TEXT NOT NULL,
  why_it_matters TEXT NOT NULL,
  aliases JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS document_topics (
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  topic_slug TEXT NOT NULL REFERENCES topics(slug) ON DELETE CASCADE,
  confidence NUMERIC(4, 3) NOT NULL,
  evidence_snippet TEXT NOT NULL,
  PRIMARY KEY (document_id, topic_slug)
);

CREATE TABLE IF NOT EXISTS learning_paths (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  audience TEXT NOT NULL,
  level TEXT NOT NULL,
  goal TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS learning_modules (
  path_slug TEXT NOT NULL REFERENCES learning_paths(slug) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  objective TEXT NOT NULL,
  topic_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL,
  PRIMARY KEY (path_slug, slug)
);

CREATE TABLE IF NOT EXISTS insights (
  id BIGSERIAL PRIMARY KEY,
  topic_slug TEXT NOT NULL REFERENCES topics(slug) ON DELETE CASCADE,
  claim TEXT NOT NULL,
  supporting_document_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  counterpoints JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_kind_published_at
  ON documents (kind, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_document_topics_topic_slug
  ON document_topics (topic_slug);
