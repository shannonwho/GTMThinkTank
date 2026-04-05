import { notFound } from "next/navigation";

import { SourceCard } from "@/components/source-card";
import { compareTopics } from "@/src/lib/content-store";

export default async function CompareTopicsPage({
  params
}: {
  params: Promise<{ topicA: string; topicB: string }>;
}) {
  const { topicA, topicB } = await params;
  const comparison = await compareTopics(topicA, topicB);

  if (!comparison.firstTopic || !comparison.secondTopic) {
    notFound();
  }

  return (
    <div className="page-stack">
      <section className="section-intro">
        <p className="eyebrow">Compare motions</p>
        <h1>
          {comparison.firstTopic.name} vs {comparison.secondTopic.name}
        </h1>
        <p>
          Use overlap to see where the archive connects these concepts, then study the differences to
          understand where each motion changes execution.
        </p>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Overlap</p>
              <h2>{comparison.overlap.length} shared sources</h2>
            </div>
          </div>
          <div className="stack-list">
            {comparison.overlap.slice(0, 8).map((document) => (
              <SourceCard compact document={document} key={document.id} />
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">{comparison.firstTopic.name}</p>
              <h2>Unique emphasis</h2>
            </div>
          </div>
          <div className="stack-list">
            {comparison.onlyA.slice(0, 6).map((document) => (
              <SourceCard compact document={document} key={document.id} />
            ))}
          </div>
        </section>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">{comparison.secondTopic.name}</p>
            <h2>Unique emphasis</h2>
          </div>
        </div>
        <div className="stack-list">
          {comparison.onlyB.slice(0, 6).map((document) => (
            <SourceCard compact document={document} key={document.id} />
          ))}
        </div>
      </section>
    </div>
  );
}
