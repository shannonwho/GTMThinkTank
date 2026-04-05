# GTM Think Tank

Private learning-first GTM intelligence app built on the local Lenny archive in [`lennys-newsletterpodcastdata-all`](/Users/shannonhu/Documents/Empire/AIML%20-%20CoIntelligence/GTMThinkTank/lennys-newsletterpodcastdata-all).

## What is implemented

- Next.js app routes for:
  - `/`
  - `/paths`
  - `/paths/[slug]`
  - `/topics`
  - `/topics/[slug]`
  - `/sources/[slug]`
  - `/compare/[topicA]/[topicB]`
  - `/search`
- Local ingestion pipeline that:
  - reads `01-start-here/index.json`
  - parses front matter and markdown bodies
  - splits documents into sections
  - classifies sources into seeded GTM topics
  - derives summaries, takeaways, and related-source links
- Human-curated GTM taxonomy and learning paths in [`src/content/config.json`](/Users/shannonhu/Documents/Empire/AIML%20-%20CoIntelligence/GTMThinkTank/src/content/config.json)
- Private localStorage-backed study queue and notes on source pages
- Verification script covering corpus counts and key search expectations
- Postgres + pgvector schema scaffold in [`db/init/01-schema.sql`](/Users/shannonhu/Documents/Empire/AIML%20-%20CoIntelligence/GTMThinkTank/db/init/01-schema.sql)

## Commands

```bash
pnpm install
pnpm ingest
pnpm verify:data
pnpm dev
pnpm build
```

## Current storage model

The running app uses a processed JSON corpus in `data/processed/corpus.json` for the fastest local workflow.

The Postgres/pgvector schema is included so the content store can be migrated to the planned database-backed model without redesigning the entities.

## Optional Postgres bootstrap

```bash
docker compose up -d
```

This provisions a local pgvector-enabled Postgres instance and loads the schema scaffold from `db/init`.
