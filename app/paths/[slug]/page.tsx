import { notFound } from "next/navigation";

import { SourceCard } from "@/components/source-card";
import { TopicPill } from "@/components/topic-pill";
import { getLearningPath, getTopic } from "@/src/lib/content-store";

export default async function LearningPathDetailPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const path = await getLearningPath(slug);

  if (!path) {
    notFound();
  }

  const topicLookups = await Promise.all(
    Array.from(new Set(path.modules.flatMap((module) => module.topicSlugs))).map((topicSlug) =>
      getTopic(topicSlug)
    )
  );

  return (
    <div className="page-stack">
      <section className="section-intro">
        <p className="eyebrow">Learning path</p>
        <h1>{path.title}</h1>
        <p>{path.goal}</p>
        <div className="topic-pill-row">
          {topicLookups.filter(Boolean).map((topic) => (
            <TopicPill key={topic!.slug} topic={topic!} />
          ))}
        </div>
      </section>

      <section className="module-stack">
        {path.modules.map((module, index) => (
          <section className="panel module-card" key={module.slug}>
            <div className="panel-header">
              <div>
                <p className="eyebrow">Module {index + 1}</p>
                <h2>{module.title}</h2>
              </div>
              <span className="metric-chip">{module.sources.length} sources</span>
            </div>
            <p>{module.objective}</p>
            <div className="topic-pill-row">
              {module.topicSlugs.map((topicSlug) => (
                <span className="topic-pill static" key={topicSlug}>
                  {topicSlug.replace(/-/g, " ")}
                </span>
              ))}
            </div>
            <div className="stack-list">
              {module.sources.map((document) => (
                <SourceCard compact document={document} key={document.id} />
              ))}
            </div>
          </section>
        ))}
      </section>
    </div>
  );
}
