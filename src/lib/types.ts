export type DocumentKind = "newsletter" | "podcast";
export type TopicGroup = "foundations" | "motions" | "functions";
export type PrimaryIntent =
  | "learn concept"
  | "see case study"
  | "apply framework"
  | "compare motions";

export type SourceSection = {
  id: string;
  heading: string;
  level: number;
  content: string;
};

export type PodcastSegment = {
  id: string;
  speaker: string;
  timestamp: string;
  seconds: number;
  content: string;
};

export type PodcastBrief = {
  summary: string;
  keyTakeaways: string[];
  whoItsFor: string;
  whyItMattersForGTM: string;
  coreTopics: string[];
};

export type PodcastChapter = {
  id: string;
  title: string;
  startTimestamp: string;
  startSeconds: number;
  endTimestamp?: string;
  endSeconds?: number;
  summary: string;
  content: string;
  topics: string[];
};

export type PodcastHighlightType =
  | "framework"
  | "heuristic"
  | "quote"
  | "mistake"
  | "action";

export type PodcastHighlight = {
  id: string;
  type: PodcastHighlightType;
  title: string;
  content: string;
  timestamp: string;
  seconds: number;
  chapterId?: string;
};

export type TopicDefinition = {
  slug: string;
  name: string;
  group: TopicGroup;
  description: string;
  aliases: string[];
  whyItMatters: string;
};

export type DocumentTopic = {
  topicSlug: string;
  confidence: number;
  evidenceSnippet: string;
};

export type SourceDocument = {
  id: string;
  slug: string;
  title: string;
  kind: DocumentKind;
  date: string;
  description: string;
  guest?: string;
  tags: string[];
  sourcePath: string;
  wordCount: number;
  primaryIntent: PrimaryIntent;
  summary: string;
  keyTakeaways: string[];
  whyItMatters: string;
  body: string;
  sections: SourceSection[];
  topics: DocumentTopic[];
  relatedSourceIds: string[];
  youtubeUrl?: string;
  podcastBrief?: PodcastBrief;
  podcastSegments?: PodcastSegment[];
  podcastChapters?: PodcastChapter[];
  podcastHighlights?: PodcastHighlight[];
};

export type LearningModule = {
  slug: string;
  title: string;
  objective: string;
  topicSlugs: string[];
  sourceSlugs: string[];
};

export type LearningPath = {
  slug: string;
  title: string;
  audience: string;
  level: string;
  goal: string;
  modules: LearningModule[];
};

export type EnrichedLearningModule = LearningModule & {
  sources: SourceDocument[];
};

export type EnrichedLearningPath = Omit<LearningPath, "modules"> & {
  modules: EnrichedLearningModule[];
};

export type Corpus = {
  documents: SourceDocument[];
  topics: TopicDefinition[];
  learningPaths: LearningPath[];
};

export type SearchFilters = {
  kind?: DocumentKind;
  topic?: string;
};

export type SearchResult = {
  score: number;
  document: SourceDocument;
  matchedTopics: string[];
  matchedTerms: string[];
};

export type TopicSynthesis = {
  topic: TopicDefinition;
  podcasts: SourceDocument[];
  newsletters: SourceDocument[];
};
