import { notFound } from "next/navigation";

import { SourceCard } from "@/components/source-card";
import { getTopic, getTopicDocuments } from "@/src/lib/content-store";

export default async function TopicDetailPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const topic = await getTopic(slug);
  const documents = await getTopicDocuments(slug);

  if (!topic) {
    notFound();
  }

  return (
    <div className="page-stack">
      <section className="section-intro">
        <p className="eyebrow">{topic.group}</p>
        <h1>{topic.name}</h1>
        <p>{topic.description}</p>
        <div className="fact-strip">
          <span className="metric-chip">{documents.length} linked sources</span>
          <span className="metric-chip">{topic.whyItMatters}</span>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Featured evidence</p>
            <h2>What the archive says</h2>
          </div>
        </div>
        <div className="stack-list">
          {documents.slice(0, 16).map((document) => {
            const match = document.topics.find((entry) => entry.topicSlug === topic.slug);
            return (
              <div className="topic-evidence-card" key={document.id}>
                <SourceCard compact document={document} />
                <blockquote>{match?.evidenceSnippet}</blockquote>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
