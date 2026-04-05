import Link from "next/link";

import { formatLongDate } from "@/src/lib/utils";
import type { SourceDocument } from "@/src/lib/types";

export function SourceCard({
  document,
  compact = false
}: {
  document: SourceDocument;
  compact?: boolean;
}) {
  return (
    <article className={`source-card ${compact ? "compact" : ""}`}>
      <div className="source-card-meta">
        <span className={`kind-pill ${document.kind}`}>{document.kind}</span>
        <span>{formatLongDate(document.date)}</span>
        <span>{document.primaryIntent}</span>
      </div>
      <div className="source-card-body">
        <div>
          <h3>
            <Link href={`/sources/${document.slug}`}>{document.title}</Link>
          </h3>
          <p>{document.summary}</p>
        </div>
        <div className="topic-pill-row">
          {document.topics.slice(0, 4).map((topic) => (
            <Link className="topic-pill" href={`/topics/${topic.topicSlug}`} key={topic.topicSlug}>
              {topic.topicSlug.replace(/-/g, " ")}
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
}
