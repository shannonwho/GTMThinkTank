import Link from "next/link";

import { getAllLearningPaths } from "@/src/lib/content-store";

export default async function LearningPathsPage() {
  const paths = await getAllLearningPaths();

  return (
    <div className="page-stack">
      <section className="section-intro">
        <p className="eyebrow">Learning paths</p>
        <h1>Choose a GTM track based on the skill you want to strengthen next.</h1>
        <p>
          Each path combines curated source picks with a point of view on sequence so you can build
          judgment instead of just skimming content.
        </p>
      </section>
      <section className="path-grid">
        {paths.map((path) => (
          <Link className="path-card elevated" href={`/paths/${path.slug}`} key={path.slug}>
            <div className="path-card-head">
              <span className="metric-chip">{path.audience}</span>
              <span className="metric-chip">{path.level}</span>
            </div>
            <strong>{path.title}</strong>
            <p>{path.goal}</p>
            <span className="muted">{path.modules.length} modules</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
