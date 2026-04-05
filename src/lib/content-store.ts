import fs from "node:fs/promises";
import path from "node:path";

import { cache } from "react";

import { buildCorpus } from "@/src/lib/ingest";
import { tokenize } from "@/src/lib/utils";
import type {
  Corpus,
  EnrichedLearningPath,
  SearchFilters,
  SearchResult,
  SourceDocument,
  TopicSynthesis,
  TopicDefinition
} from "@/src/lib/types";

const PROCESSED_PATH = path.join(process.cwd(), "data", "processed", "corpus.json");
const DATASET_INDEX_PATH = path.join(
  process.cwd(),
  "lennys-newsletterpodcastdata-all",
  "01-start-here",
  "index.json"
);

async function loadProcessedCorpus() {
  try {
    const fileContents = await fs.readFile(PROCESSED_PATH, "utf8");
    return JSON.parse(fileContents) as Corpus;
  } catch {
    return null;
  }
}

const getCorpusCached = cache(async () => {
  const processed = await loadProcessedCorpus();
  if (processed) {
    return processed;
  }
  try {
    return await buildCorpus();
  } catch (cause) {
    const code = cause && typeof cause === "object" && "code" in cause ? (cause as NodeJS.ErrnoException).code : undefined;
    const detail =
      code === "ENOENT"
        ? `Expected either ${PROCESSED_PATH} (run "pnpm ingest") or the Lenny export at ${DATASET_INDEX_PATH}. ` +
          "Note: data/processed/*.json is gitignored, so a fresh clone needs ingest or a copied corpus file."
        : cause instanceof Error
          ? cause.message
          : String(cause);
    const error = new Error(`GTM Think Tank could not load content: ${detail}`);
    if (cause instanceof Error) {
      error.cause = cause;
    }
    throw error;
  }
});

export async function getCorpus() {
  return getCorpusCached();
}

export async function getDocumentCounts() {
  const corpus = await getCorpus();
  return {
    newsletters: corpus.documents.filter((document) => document.kind === "newsletter").length,
    podcasts: corpus.documents.filter((document) => document.kind === "podcast").length
  };
}

export async function getRecentDocuments(limit = 8) {
  const corpus = await getCorpus();
  return corpus.documents.slice(0, limit);
}

export async function getTopicsByGroup() {
  const corpus = await getCorpus();
  return corpus.topics.reduce<Record<string, TopicDefinition[]>>((accumulator, topic) => {
    accumulator[topic.group] ??= [];
    accumulator[topic.group].push(topic);
    return accumulator;
  }, {});
}

export async function getTopic(slug: string) {
  const corpus = await getCorpus();
  return corpus.topics.find((topic) => topic.slug === slug) ?? null;
}

export async function getTopicDocuments(slug: string) {
  const corpus = await getCorpus();
  return corpus.documents
    .filter((document) => document.topics.some((topic) => topic.topicSlug === slug))
    .sort((left, right) => {
      const leftConfidence =
        left.topics.find((topic) => topic.topicSlug === slug)?.confidence ?? 0;
      const rightConfidence =
        right.topics.find((topic) => topic.topicSlug === slug)?.confidence ?? 0;

      return rightConfidence - leftConfidence || right.date.localeCompare(left.date);
    });
}

export async function getAllLearningPaths(): Promise<EnrichedLearningPath[]> {
  const corpus = await getCorpus();
  const documentMap = new Map(corpus.documents.map((document) => [document.slug, document]));

  return corpus.learningPaths.map((path) => ({
    ...path,
    modules: path.modules.map((module) => ({
      ...module,
      sources: module.sourceSlugs
        .map((slug) => documentMap.get(slug))
        .filter(Boolean) as SourceDocument[]
    }))
  }));
}

export async function getLearningPath(slug: string) {
  const paths = await getAllLearningPaths();
  return paths.find((path) => path.slug === slug) ?? null;
}

export async function getDocumentBySlug(slug: string) {
  const corpus = await getCorpus();
  return corpus.documents.find((document) => document.slug === slug) ?? null;
}

export async function getRelatedDocuments(document: SourceDocument) {
  const corpus = await getCorpus();
  const documentMap = new Map(corpus.documents.map((entry) => [entry.id, entry]));
  return document.relatedSourceIds
    .map((id) => documentMap.get(id))
    .filter(Boolean) as SourceDocument[];
}

export async function getTopicSynthesisForDocument(document: SourceDocument) {
  const corpus = await getCorpus();
  const primaryTopics = document.topics
    .slice(0, 3)
    .map((topic) => corpus.topics.find((entry) => entry.slug === topic.topicSlug))
    .filter(Boolean) as TopicDefinition[];

  return primaryTopics.map((topic) => {
    const related = corpus.documents
      .filter((entry) => entry.id !== document.id)
      .filter((entry) => entry.topics.some((candidate) => candidate.topicSlug === topic.slug))
      .sort((left, right) => {
        const leftConfidence =
          left.topics.find((candidate) => candidate.topicSlug === topic.slug)?.confidence ?? 0;
        const rightConfidence =
          right.topics.find((candidate) => candidate.topicSlug === topic.slug)?.confidence ?? 0;
        return rightConfidence - leftConfidence || right.date.localeCompare(left.date);
      });

    return {
      topic,
      podcasts: related.filter((entry) => entry.kind === "podcast").slice(0, 3),
      newsletters: related.filter((entry) => entry.kind === "newsletter").slice(0, 3)
    } satisfies TopicSynthesis;
  });
}

function expandQuery(query: string, topics: TopicDefinition[]) {
  const lowerQuery = query.toLowerCase();
  const matchingTopics = topics.filter(
    (topic) =>
      lowerQuery.includes(topic.name.toLowerCase()) ||
      topic.aliases.some((alias) => lowerQuery.includes(alias.toLowerCase()))
  );

  return {
    terms: tokenize(query),
    topics: matchingTopics
  };
}

export async function searchDocuments(query: string, filters: SearchFilters = {}) {
  const corpus = await getCorpus();
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [] as SearchResult[];
  }

  const { terms, topics: matchedTopics } = expandQuery(normalizedQuery, corpus.topics);

  return corpus.documents
    .filter((document) => !filters.kind || document.kind === filters.kind)
    .filter(
      (document) =>
        !filters.topic ||
        document.topics.some((topic) => topic.topicSlug === filters.topic)
    )
    .map((document) => {
      const searchable = `${document.title} ${document.summary} ${document.tags.join(" ")} ${document.body}`.toLowerCase();
      const topicMatches = document.topics
        .map((topic) => topic.topicSlug)
        .filter((topicSlug) => matchedTopics.some((topic) => topic.slug === topicSlug));
      const matchedTerms = terms.filter((term) => searchable.includes(term));
      const titleScore = terms.filter((term) =>
        document.title.toLowerCase().includes(term)
      ).length;
      const tagScore = terms.filter((term) =>
        document.tags.some((tag) => tag.toLowerCase().includes(term))
      ).length;
      const topicScore = topicMatches.length * 5;
      const intentScore =
        searchable.includes("product-led") && normalizedQuery.toLowerCase().includes("sales-led")
          ? 2
          : 0;
      const score =
        matchedTerms.length * 2 + titleScore * 4 + tagScore * 3 + topicScore + intentScore;

      return {
        score,
        document,
        matchedTopics: topicMatches,
        matchedTerms
      } satisfies SearchResult;
    })
    .filter((result) => result.score > 0)
    .sort((left, right) => right.score - left.score || right.document.date.localeCompare(left.document.date));
}

export async function compareTopics(topicA: string, topicB: string) {
  const [documentsA, documentsB, firstTopic, secondTopic] = await Promise.all([
    getTopicDocuments(topicA),
    getTopicDocuments(topicB),
    getTopic(topicA),
    getTopic(topicB)
  ]);

  const setA = new Set(documentsA.map((document) => document.id));
  const overlap = documentsB.filter((document) => setA.has(document.id));
  const onlyA = documentsA.filter((document) => !overlap.some((entry) => entry.id === document.id));
  const overlapIds = new Set(overlap.map((document) => document.id));
  const onlyB = documentsB.filter((document) => !overlapIds.has(document.id));

  return {
    firstTopic,
    secondTopic,
    overlap,
    onlyA,
    onlyB
  };
}
