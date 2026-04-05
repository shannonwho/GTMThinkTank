import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

import { BookmarkButton } from "@/components/bookmark-button";
import { NotePad } from "@/components/note-pad";
import { SourceCard } from "@/components/source-card";
import {
  getDocumentBySlug,
  getRelatedDocuments,
  getTopicSynthesisForDocument
} from "@/src/lib/content-store";
import { formatLongDate } from "@/src/lib/utils";

function buildYoutubeTimestampUrl(youtubeUrl: string, seconds: number) {
  try {
    const url = new URL(youtubeUrl);
    url.searchParams.set("t", `${seconds}s`);
    return url.toString();
  } catch {
    return youtubeUrl;
  }
}

export default async function SourceDetailPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const document = await getDocumentBySlug(slug);

  if (!document) {
    notFound();
  }

  const [related, topicSynthesis] = await Promise.all([
    getRelatedDocuments(document),
    getTopicSynthesisForDocument(document)
  ]);
  const isPodcast = document.kind === "podcast";

  return (
    <div className="page-stack">
      <section className="source-hero">
        <div className="source-hero-copy">
          <p className="eyebrow">{document.kind}</p>
          <h1>{document.title}</h1>
          <p>{document.summary}</p>
          <div className="meta-row">
            <span className={`kind-pill ${document.kind}`}>{document.kind}</span>
            <span>{formatLongDate(document.date)}</span>
            <span>{document.wordCount.toLocaleString()} words</span>
            {document.guest ? <span>Guest: {document.guest}</span> : null}
          </div>
        </div>
        <div className="source-hero-actions">
          <BookmarkButton sourceId={document.id} />
          {isPodcast && document.youtubeUrl ? (
            <a
              className="primary-button"
              href={document.youtubeUrl}
              rel="noreferrer"
              target="_blank"
            >
              Watch on YouTube
            </a>
          ) : null}
          <Link className="secondary-button" href={`/search?q=${encodeURIComponent(document.title)}`}>
            Find related queries
          </Link>
        </div>
      </section>

      {isPodcast && document.podcastBrief ? (
        <section className="panel podcast-brief-panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Episode brief</p>
              <h2>Start here before the transcript</h2>
            </div>
            <span className="metric-chip">{document.podcastChapters?.length ?? 0} chapters</span>
          </div>
          <div className="podcast-brief-grid">
            <div className="podcast-brief-main">
              <p className="podcast-brief-summary">{document.podcastBrief.summary}</p>
              <div className="topic-pill-row">
                {document.podcastBrief.coreTopics.map((topic) => (
                  <span className="topic-pill static" key={topic}>
                    {topic}
                  </span>
                ))}
              </div>
            </div>
            <div className="podcast-brief-side">
              <section className="podcast-mini-card">
                <p className="eyebrow">Who it’s for</p>
                <p>{document.podcastBrief.whoItsFor}</p>
              </section>
              <section className="podcast-mini-card">
                <p className="eyebrow">Why it matters for GTM</p>
                <p>{document.podcastBrief.whyItMattersForGTM}</p>
              </section>
            </div>
          </div>
        </section>
      ) : null}

      <section className="source-layout">
        <aside className="source-sidebar">
          <section className="panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">{isPodcast ? "Episode takeaways" : "Key takeaways"}</p>
                <h3>{isPodcast ? "Best way to skim this conversation" : "What to remember"}</h3>
              </div>
            </div>
            <ul className="takeaway-list">
              {document.keyTakeaways.map((takeaway) => (
                <li key={takeaway}>{takeaway}</li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Why it matters for GTM</p>
                <h3>Applied lens</h3>
              </div>
            </div>
            <p>{document.whyItMatters}</p>
            <div className="topic-pill-row">
              {document.topics.map((topic) => (
                <Link className="topic-pill" href={`/topics/${topic.topicSlug}`} key={topic.topicSlug}>
                  {topic.topicSlug.replace(/-/g, " ")}
                </Link>
              ))}
            </div>
          </section>

          {isPodcast && document.podcastChapters && document.podcastChapters.length > 0 ? (
            <section className="panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Chapter navigation</p>
                  <h3>Jump by topic</h3>
                </div>
              </div>
              <div className="chapter-nav-list">
                {document.podcastChapters.map((chapter) => (
                  <a className="chapter-nav-card" href={`#${chapter.id}`} key={chapter.id}>
                    <strong>{chapter.title}</strong>
                    <span>
                      {chapter.startTimestamp}
                      {chapter.endTimestamp ? ` - ${chapter.endTimestamp}` : ""}
                    </span>
                    <p>{chapter.summary}</p>
                  </a>
                ))}
              </div>
            </section>
          ) : null}

          <NotePad sourceId={document.id} title="Capture your own synthesis" />
        </aside>

        <article className="source-reader panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">{isPodcast ? "Podcast reader" : "Source reader"}</p>
              <h2>{isPodcast ? "Chapterized transcript" : "Archive text"}</h2>
            </div>
          </div>
          {isPodcast && document.podcastHighlights && document.podcastHighlights.length > 0 ? (
            <section className="highlight-grid">
              {document.podcastHighlights.map((highlight) => (
                <article className="highlight-card" key={highlight.id}>
                  <div className="highlight-card-head">
                    <span className="metric-chip">{highlight.type}</span>
                    {document.youtubeUrl ? (
                      <a
                        className="timestamp-link"
                        href={buildYoutubeTimestampUrl(document.youtubeUrl, highlight.seconds)}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {highlight.timestamp}
                      </a>
                    ) : (
                      <a className="timestamp-link" href={`#${highlight.chapterId ?? ""}`}>
                        {highlight.timestamp}
                      </a>
                    )}
                  </div>
                  <strong>{highlight.title}</strong>
                  <p>{highlight.content}</p>
                </article>
              ))}
            </section>
          ) : null}

          {isPodcast && document.podcastChapters && document.podcastChapters.length > 0 ? (
            <div className="chapter-stack">
              {document.podcastChapters.map((chapter) => (
                <section className="chapter-section" id={chapter.id} key={chapter.id}>
                  <div className="chapter-head">
                    <div>
                      <p className="eyebrow">Chapter</p>
                      <h3>{chapter.title}</h3>
                    </div>
                    <div className="chapter-actions">
                      <span className="metric-chip">
                        {chapter.startTimestamp}
                        {chapter.endTimestamp ? ` - ${chapter.endTimestamp}` : ""}
                      </span>
                      {document.youtubeUrl ? (
                        <a
                          className="secondary-button"
                          href={buildYoutubeTimestampUrl(document.youtubeUrl, chapter.startSeconds)}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Jump to moment
                        </a>
                      ) : null}
                    </div>
                  </div>
                  <p className="chapter-summary">{chapter.summary}</p>
                  <div className="topic-pill-row">
                    {chapter.topics.map((topic) => (
                      <Link className="topic-pill" href={`/topics/${topic}`} key={topic}>
                        {topic.replace(/-/g, " ")}
                      </Link>
                    ))}
                  </div>
                  <div className="markdown-body chapter-body">
                    <ReactMarkdown>{chapter.content}</ReactMarkdown>
                  </div>
                </section>
              ))}

              <details className="raw-transcript-details">
                <summary>Open the full raw transcript</summary>
                <div className="markdown-body">
                  <ReactMarkdown>{document.body}</ReactMarkdown>
                </div>
              </details>
            </div>
          ) : (
            <div className="markdown-body">
              <ReactMarkdown>{document.body}</ReactMarkdown>
            </div>
          )}
        </article>
      </section>

      {isPodcast && topicSynthesis.length > 0 ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Cross-episode synthesis</p>
              <h2>What other guests say about this</h2>
            </div>
          </div>
          <div className="topic-synthesis-stack">
            {topicSynthesis.map((group) => (
              <section className="topic-synthesis-card" key={group.topic.slug}>
                <div className="panel-header">
                  <div>
                    <p className="eyebrow">{group.topic.group}</p>
                    <h3>{group.topic.name}</h3>
                  </div>
                </div>
                <p>{group.topic.description}</p>
                {group.podcasts.length > 0 ? (
                  <div className="stack-list">
                    {group.podcasts.map((entry) => (
                      <SourceCard compact document={entry} key={entry.id} />
                    ))}
                  </div>
                ) : null}
                {group.newsletters.length > 0 ? (
                  <div className="stack-list">
                    {group.newsletters.map((entry) => (
                      <SourceCard compact document={entry} key={entry.id} />
                    ))}
                  </div>
                ) : null}
              </section>
            ))}
          </div>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Related sources</p>
            <h2>Keep the thread going</h2>
          </div>
        </div>
        <div className="stack-list">
          {related.map((entry) => (
            <SourceCard compact document={entry} key={entry.id} />
          ))}
        </div>
      </section>
    </div>
  );
}
