import assert from "node:assert/strict";

import { buildCorpus } from "@/src/lib/ingest";
import { searchDocuments } from "@/src/lib/content-store";

async function main() {
  const corpus = await buildCorpus();

  const newsletters = corpus.documents.filter((document) => document.kind === "newsletter");
  const podcasts = corpus.documents.filter((document) => document.kind === "podcast");

  assert.equal(newsletters.length, 349, "Expected 349 newsletters");
  assert.equal(podcasts.length, 289, "Expected 289 podcasts");

  const founderLed = await searchDocuments("founder-led sales");
  assert(
    founderLed.some((result) => result.document.slug === "newsletter--hiring-your-early-team"),
    "Expected founder-led search to surface hiring-your-early-team"
  );

  const motions = await searchDocuments("product-led vs sales-led");
  assert(
    motions.some(
      (result) => result.document.slug === "newsletter--gtm-motions-of-30-b2b-saas-companies"
    ),
    "Expected motions search to surface GTM motions of 30 B2B SaaS companies"
  );

  const lulu = corpus.documents.find(
    (document) => document.slug === "podcast--lulu-cheng-meservey"
  );
  assert(lulu, "Expected Lulu Cheng Meservey episode to exist");
  assert.equal(lulu.kind, "podcast");
  assert(
    lulu.youtubeUrl?.includes("youtube.com/watch"),
    "Expected Lulu episode to carry a YouTube URL"
  );
  assert(
    (lulu.podcastChapters?.length ?? 0) > 0,
    "Expected Lulu episode to generate podcast chapters"
  );
  assert(
    (lulu.podcastHighlights?.length ?? 0) > 0,
    "Expected Lulu episode to generate podcast highlights"
  );
  assert(
    lulu.podcastBrief?.whoItsFor,
    "Expected Lulu episode to generate an episode brief"
  );

  const april = corpus.documents.find((document) => document.slug === "podcast--april-dunford");
  assert(april, "Expected April Dunford episode to exist");
  assert.equal(april.kind, "podcast");
  assert.equal(april.youtubeUrl, undefined, "Expected April episode to have no YouTube URL");
  assert(
    (april.podcastChapters?.length ?? 0) > 0,
    "Expected April episode to generate podcast chapters"
  );

  console.log("Data verification passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
