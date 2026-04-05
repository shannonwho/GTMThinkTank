import fs from "node:fs/promises";
import path from "node:path";

import config from "@/src/content/config.json";
import {
  clamp,
  formatTimestamp,
  slugify,
  timestampToSeconds,
  tokenize,
  unique
} from "@/src/lib/utils";
import type {
  Corpus,
  DocumentKind,
  DocumentTopic,
  LearningPath,
  PodcastBrief,
  PodcastChapter,
  PodcastHighlight,
  PodcastHighlightType,
  PodcastSegment,
  SourceDocument,
  SourceSection,
  TopicDefinition
} from "@/src/lib/types";

const DATASET_ROOT = path.join(
  process.cwd(),
  "lennys-newsletterpodcastdata-all"
);

const INDEX_PATH = path.join(DATASET_ROOT, "01-start-here", "index.json");

type IndexItem = {
  title: string;
  filename: string;
  tags?: string[];
  word_count?: number;
  date: string;
  description?: string;
  guest?: string;
  type?: string;
};

type FrontMatter = Record<string, string | string[] | number | undefined>;

type RawDocument = Omit<SourceDocument, "relatedSourceIds">;

function parseScalar(raw: string): string | string[] | number {
  const trimmed = raw.trim();

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((item) => item.trim().replace(/^"|"$/g, ""))
      .filter(Boolean);
  }

  if (trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
    return trimmed.slice(1, -1);
  }

  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }

  return trimmed;
}

function parseFrontMatter(fileContents: string) {
  if (!fileContents.startsWith("---\n")) {
    return {
      frontMatter: {} as FrontMatter,
      body: fileContents.trim()
    };
  }

  const endMarker = fileContents.indexOf("\n---\n", 4);
  if (endMarker === -1) {
    return {
      frontMatter: {} as FrontMatter,
      body: fileContents.trim()
    };
  }

  const rawFrontMatter = fileContents.slice(4, endMarker);
  const body = fileContents.slice(endMarker + 5).trim();
  const frontMatter: FrontMatter = {};

  for (const line of rawFrontMatter.split("\n")) {
    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const rawValue = line.slice(separatorIndex + 1);
    frontMatter[key] = parseScalar(rawValue);
  }

  return { frontMatter, body };
}

function splitIntoSections(body: string): SourceSection[] {
  const lines = body.split("\n");
  const sections: SourceSection[] = [];
  let currentHeading = "Overview";
  let currentLevel = 2;
  let buffer: string[] = [];

  const flush = () => {
    const content = buffer.join("\n").trim();
    if (!content) {
      return;
    }

    sections.push({
      id: slugify(`${currentHeading}-${sections.length + 1}`),
      heading: currentHeading,
      level: currentLevel,
      content
    });
  };

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      flush();
      currentLevel = headingMatch[1].length;
      currentHeading = headingMatch[2].trim();
      buffer = [];
      continue;
    }

    buffer.push(line);
  }

  flush();

  return sections.length > 0
    ? sections
    : [
        {
          id: "overview-1",
          heading: "Overview",
          level: 2,
          content: body
        }
      ];
}

function truncate(value: string, maxLength: number) {
  const normalized = value.trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength - 1).trim()}…`;
}

function stripMarkdown(value: string) {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/[*_#>-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractPodcastSegments(body: string) {
  const pattern =
    /\*\*(.+?)\*\*\s+\((\d{2}:\d{2}:\d{2})\):\s*([\s\S]*?)(?=\n\*\*.+?\*\*\s+\(\d{2}:\d{2}:\d{2}\):|$)/g;
  const matches = Array.from(body.matchAll(pattern));

  return matches.map((match, index) => {
    const speaker = match[1].trim();
    const timestamp = match[2];
    const content = match[3].trim();
    const seconds = timestampToSeconds(timestamp);

    return {
      id: `segment-${index + 1}`,
      speaker,
      timestamp,
      seconds,
      content
    } satisfies PodcastSegment;
  });
}

function inferPodcastChapterTitle(
  chapterText: string,
  chapterTopics: string[],
  topicDefinitions: TopicDefinition[]
) {
  if (chapterTopics.length > 0) {
    const topicNames = chapterTopics
      .slice(0, 2)
      .map(
        (slug) =>
          topicDefinitions.find((topic) => topic.slug === slug)?.name ?? slug.replace(/-/g, " ")
      );

    return `On ${topicNames.join(" and ")}`;
  }

  const sentences = stripMarkdown(chapterText)
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => sentence.length > 20);

  if (sentences[0]) {
    return truncate(sentences[0], 72);
  }

  return "Key discussion";
}

function buildPodcastChapters(
  body: string,
  topicDefinitions: TopicDefinition[],
  documentTopics: DocumentTopic[]
) {
  const segments = extractPodcastSegments(body);

  if (segments.length === 0) {
    return {
      segments,
      chapters: [] as PodcastChapter[]
    };
  }

  const chapterBuckets: PodcastSegment[][] = [];
  let currentBucket: PodcastSegment[] = [];

  for (const segment of segments) {
    const previous = currentBucket[currentBucket.length - 1];
    const currentWordCount = currentBucket.reduce(
      (total, item) => total + stripMarkdown(item.content).split(/\s+/).length,
      0
    );
    const elapsed = previous ? segment.seconds - currentBucket[0].seconds : 0;

    if (
      currentBucket.length > 0 &&
      (currentWordCount > 1200 || elapsed > 8 * 60 || currentBucket.length >= 10)
    ) {
      chapterBuckets.push(currentBucket);
      currentBucket = [];
    }

    currentBucket.push(segment);
  }

  if (currentBucket.length > 0) {
    chapterBuckets.push(currentBucket);
  }

  const documentTopicSlugs = documentTopics.map((topic) => topic.topicSlug);

  const chapters = chapterBuckets.map((bucket, index) => {
    const chapterText = bucket
      .map((segment) => `${segment.speaker}: ${segment.content}`)
      .join("\n\n");
    const normalizedChapterText = chapterText.toLowerCase();
    const chapterTopics = documentTopicSlugs.filter((topicSlug) => {
      const topic = topicDefinitions.find((entry) => entry.slug === topicSlug);
      return (
        topic?.aliases.some((alias) => normalizedChapterText.includes(alias.toLowerCase())) ?? false
      );
    });
    const title = inferPodcastChapterTitle(chapterText, chapterTopics, topicDefinitions);
    const summary = truncate(
      stripMarkdown(chapterText)
        .split(/(?<=[.!?])\s+/)
        .slice(0, 2)
        .join(" "),
      220
    );

    return {
      id: `chapter-${index + 1}`,
      title,
      startTimestamp: bucket[0].timestamp,
      startSeconds: bucket[0].seconds,
      endTimestamp: bucket[bucket.length - 1]?.timestamp,
      endSeconds: bucket[bucket.length - 1]?.seconds,
      summary,
      content: bucket
        .map((segment) => `**${segment.speaker}** (${segment.timestamp}):\n${segment.content}`)
        .join("\n\n"),
      topics: unique(chapterTopics).slice(0, 3)
    } satisfies PodcastChapter;
  });

  return {
    segments,
    chapters
  };
}

function classifyHighlightType(content: string): PodcastHighlightType {
  const normalized = content.toLowerCase();

  if (
    normalized.includes("framework") ||
    normalized.includes("step") ||
    normalized.includes("playbook")
  ) {
    return "framework";
  }

  if (
    normalized.includes("mistake") ||
    normalized.includes("wrong") ||
    normalized.includes("don’t") ||
    normalized.includes("dont")
  ) {
    return "mistake";
  }

  if (
    normalized.includes("key") ||
    normalized.includes("important") ||
    normalized.includes("the trick") ||
    normalized.includes("the idea")
  ) {
    return "heuristic";
  }

  if (
    normalized.includes("should") ||
    normalized.includes("need to") ||
    normalized.includes("I would")
  ) {
    return "action";
  }

  return "quote";
}

function buildPodcastHighlights(
  segments: PodcastSegment[],
  chapters: PodcastChapter[]
) {
  const candidates = segments
    .map((segment) => {
      const normalized = segment.content.toLowerCase();
      const heuristicSignals = [
        "framework",
        "important",
        "key",
        "mistake",
        "should",
        "need to",
        "the trick",
        "step",
        "advice",
        "learn"
      ];
      const signalScore = heuristicSignals.filter((signal) => normalized.includes(signal)).length;
      const lengthScore = Math.min(stripMarkdown(segment.content).length / 180, 1.5);

      return {
        segment,
        score: signalScore * 3 + lengthScore
      };
    })
    .filter((candidate) => candidate.score >= 3)
    .sort((left, right) => right.score - left.score)
    .slice(0, 5);

  return candidates.map((candidate, index) => {
    const chapter = chapters.find((entry) => {
      const end = entry.endSeconds ?? entry.startSeconds;
      return candidate.segment.seconds >= entry.startSeconds && candidate.segment.seconds <= end;
    });
    const cleanContent = truncate(stripMarkdown(candidate.segment.content), 280);
    const type = classifyHighlightType(candidate.segment.content);
    const titleMap: Record<PodcastHighlightType, string> = {
      framework: "Framework worth reusing",
      heuristic: "Operating heuristic",
      quote: "Strong quote",
      mistake: "Mistake to avoid",
      action: "Actionable advice"
    };

    return {
      id: `highlight-${index + 1}`,
      type,
      title: titleMap[type],
      content: cleanContent,
      timestamp: candidate.segment.timestamp,
      seconds: candidate.segment.seconds,
      chapterId: chapter?.id
    } satisfies PodcastHighlight;
  });
}

function inferWhoItsFor(title: string, topics: DocumentTopic[], tags: string[]) {
  const normalized = `${title} ${tags.join(" ")}`.toLowerCase();
  const topicSlugs = topics.map((topic) => topic.topicSlug);

  if (topicSlugs.includes("founder-led-growth")) {
    return "Founders shaping early demand, sales, and market learning themselves.";
  }

  if (topicSlugs.includes("b2b-sales") || topicSlugs.includes("sales-led-growth")) {
    return "B2B operators designing sales motion, positioning, and expansion strategy.";
  }

  if (topicSlugs.includes("product-led-growth") || normalized.includes("plg")) {
    return "Growth, product, and GTM leaders trying to scale self-serve or hybrid motions.";
  }

  if (topicSlugs.includes("positioning") || topicSlugs.includes("product-marketing")) {
    return "Founders, PMMs, and product leaders tightening narrative and customer pull.";
  }

  return "Operators who want practical GTM lessons from experienced builders and leaders.";
}

function buildPodcastBrief(
  summary: string,
  keyTakeaways: string[],
  topics: DocumentTopic[],
  topicDefinitions: TopicDefinition[],
  title: string,
  tags: string[]
) {
  const coreTopics = topics
    .slice(0, 4)
    .map(
      (topic) =>
        topicDefinitions.find((definition) => definition.slug === topic.topicSlug)?.name ??
        topic.topicSlug.replace(/-/g, " ")
    );

  return {
    summary,
    keyTakeaways: keyTakeaways.slice(0, 5),
    whoItsFor: inferWhoItsFor(title, topics, tags),
    whyItMattersForGTM: buildWhyItMatters(topics, topicDefinitions),
    coreTopics
  } satisfies PodcastBrief;
}

function pickSummary(description: string | undefined, body: string) {
  if (description?.trim()) {
    return description.trim();
  }

  const paragraphs = body
    .split(/\n{2,}/)
    .map((paragraph) => stripMarkdown(paragraph))
    .filter((paragraph) => paragraph.length > 80);

  return paragraphs[0] ?? "A source in the Lenny archive relevant to GTM study.";
}

function pickTakeaways(body: string, sections: SourceSection[]) {
  const bulletLines = body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^(\d+\.|-|\*)\s+/.test(line))
    .map((line) => line.replace(/^(\d+\.|-|\*)\s+/, ""))
    .map((line) => stripMarkdown(line))
    .filter((line) => line.length > 20);

  if (bulletLines.length >= 3) {
    return bulletLines.slice(0, 4);
  }

  const headings = sections
    .map((section) => section.heading)
    .filter((heading) => heading !== "Overview" && heading.length > 4)
    .slice(0, 4);

  if (headings.length >= 2) {
    return headings;
  }

  return sections
    .slice(0, 3)
    .map((section) => stripMarkdown(section.content).slice(0, 120).trim())
    .filter(Boolean);
}

function pickPrimaryIntent(title: string, body: string) {
  const normalized = `${title} ${body}`.toLowerCase();

  if (
    normalized.includes(" vs ") ||
    normalized.includes("compare") ||
    normalized.includes("motion")
  ) {
    return "compare motions" as const;
  }

  if (
    normalized.includes("guide") ||
    normalized.includes("framework") ||
    normalized.includes("playbook") ||
    normalized.includes("how to")
  ) {
    return "apply framework" as const;
  }

  if (
    normalized.includes("case study") ||
    normalized.includes("builds product") ||
    normalized.includes("inside story") ||
    normalized.includes("story of")
  ) {
    return "see case study" as const;
  }

  return "learn concept" as const;
}

function findEvidenceSnippet(
  sections: SourceSection[],
  aliases: string[],
  fallback: string
) {
  const normalizedAliases = aliases.map((alias) => alias.toLowerCase());

  for (const section of sections) {
    const sentences = stripMarkdown(section.content).split(/(?<=[.!?])\s+/);
    const match = sentences.find((sentence) =>
      normalizedAliases.some((alias) => sentence.toLowerCase().includes(alias))
    );

    if (match) {
      return match.trim();
    }
  }

  return fallback;
}

function classifyTopics(
  title: string,
  tags: string[],
  body: string,
  sections: SourceSection[],
  topicDefinitions: TopicDefinition[]
) {
  const searchableText = `${title}\n${tags.join(" ")}\n${body}`.toLowerCase();
  const normalizedTags = tags.map((tag) => tag.toLowerCase());

  const matches: DocumentTopic[] = topicDefinitions
    .map((topic) => {
      const aliasHits = topic.aliases.filter((alias) =>
        searchableText.includes(alias.toLowerCase())
      ).length;

      const titleHit = topic.aliases.some((alias) =>
        title.toLowerCase().includes(alias.toLowerCase())
      )
        ? 0.35
        : 0;

      const tagHit =
        normalizedTags.some(
          (tag) =>
            tag === topic.slug ||
            topic.aliases.some((alias) => tag.includes(alias.toLowerCase()))
        )
          ? 0.35
          : 0;

      const confidence = clamp(aliasHits * 0.16 + titleHit + tagHit, 0, 1);

      if (confidence < 0.3) {
        return null;
      }

      return {
        topicSlug: topic.slug,
        confidence,
        evidenceSnippet: findEvidenceSnippet(
          sections,
          topic.aliases,
          stripMarkdown(body).slice(0, 180)
        )
      };
    })
    .filter(Boolean) as DocumentTopic[];

  return matches.sort((left, right) => right.confidence - left.confidence);
}

function buildWhyItMatters(topics: DocumentTopic[], topicDefinitions: TopicDefinition[]) {
  const reasons = topics
    .slice(0, 2)
    .map((topic) =>
      topicDefinitions.find((definition) => definition.slug === topic.topicSlug)
    )
    .filter(Boolean)
    .map((topic) => topic!.whyItMatters);

  return reasons.join(" ") || "This source strengthens GTM judgment with practical operating detail.";
}

function normalizeDescription(value: string | string[] | number | undefined) {
  if (Array.isArray(value)) {
    return value.join(", ");
  }

  if (typeof value === "number") {
    return String(value);
  }

  return value ?? "";
}

async function readRawDocument(item: IndexItem, kind: DocumentKind, topics: TopicDefinition[]) {
  const filePath = path.join(DATASET_ROOT, item.filename);
  const fileContents = await fs.readFile(filePath, "utf8");
  const { frontMatter, body } = parseFrontMatter(fileContents);
  const sections = splitIntoSections(body);
  const title = normalizeDescription(frontMatter.title) || item.title;
  const tags = unique(
    [
      ...((frontMatter.tags as string[] | undefined) ?? []),
      ...(item.tags ?? [])
    ].map((tag) => tag.trim())
  );
  const description =
    normalizeDescription(frontMatter.description) || item.description || "";
  const sourceSlug = `${kind}--${slugify(path.basename(item.filename, ".md"))}`;
  const documentTopics = classifyTopics(title, tags, body, sections, topics);
  const summary = pickSummary(description, body);
  const keyTakeaways = pickTakeaways(body, sections);
  const youtubeUrl = normalizeDescription(frontMatter.youtube_url) || undefined;
  const podcastData =
    kind === "podcast"
      ? buildPodcastChapters(body, topics, documentTopics)
      : {
          segments: undefined,
          chapters: undefined
        };
  const podcastHighlights =
    kind === "podcast" && podcastData.segments && podcastData.chapters
      ? buildPodcastHighlights(podcastData.segments, podcastData.chapters)
      : undefined;
  const podcastBrief =
    kind === "podcast"
      ? buildPodcastBrief(summary, keyTakeaways, documentTopics, topics, title, tags)
      : undefined;

  return {
    id: sourceSlug,
    slug: sourceSlug,
    title,
    kind,
    date: item.date,
    description,
    guest: item.guest ?? (normalizeDescription(frontMatter.guest) || undefined),
    tags,
    sourcePath: item.filename,
    wordCount:
      Number(frontMatter.word_count) ||
      Number(item.word_count) ||
      stripMarkdown(body).split(/\s+/).length,
    primaryIntent: pickPrimaryIntent(title, body),
    summary,
    keyTakeaways,
    whyItMatters: buildWhyItMatters(documentTopics, topics),
    body,
    sections,
    topics: documentTopics,
    youtubeUrl,
    podcastBrief,
    podcastSegments: podcastData.segments,
    podcastChapters: podcastData.chapters,
    podcastHighlights
  } satisfies RawDocument;
}

function hydrateRelatedSources(documents: RawDocument[]) {
  return documents.map((document) => {
    const documentTopicSlugs = new Set(document.topics.map((topic) => topic.topicSlug));
    const baseTerms = tokenize(`${document.title} ${document.summary} ${document.tags.join(" ")}`);

    const related = documents
      .filter((candidate) => candidate.id !== document.id)
      .map((candidate) => {
        const sharedTopics = candidate.topics.filter((topic) =>
          documentTopicSlugs.has(topic.topicSlug)
        ).length;
        const sharedTerms = tokenize(
          `${candidate.title} ${candidate.summary} ${candidate.tags.join(" ")}`
        ).filter((term) => baseTerms.includes(term)).length;

        return {
          id: candidate.id,
          score: sharedTopics * 4 + sharedTerms
        };
      })
      .filter((candidate) => candidate.score > 4)
      .sort((left, right) => right.score - left.score)
      .slice(0, 4)
      .map((candidate) => candidate.id);

    return {
      ...document,
      relatedSourceIds: related
    } satisfies SourceDocument;
  });
}

export async function buildCorpus(): Promise<Corpus> {
  const index = JSON.parse(await fs.readFile(INDEX_PATH, "utf8")) as {
    newsletters: IndexItem[];
    podcasts: IndexItem[];
  };

  const topics = config.topics as TopicDefinition[];
  const learningPaths = config.learningPaths as LearningPath[];

  const rawDocuments = await Promise.all([
    ...index.newsletters.map((item) => readRawDocument(item, "newsletter", topics)),
    ...index.podcasts.map((item) => readRawDocument(item, "podcast", topics))
  ]);

  const documents = hydrateRelatedSources(rawDocuments).sort((left, right) =>
    right.date.localeCompare(left.date)
  );

  return {
    documents,
    topics,
    learningPaths
  };
}
