import Link from "next/link";

import { SavedInsightsPanel } from "@/components/saved-insights-panel";
import { SourceCard } from "@/components/source-card";
import { TopicPill } from "@/components/topic-pill";
import {
  getAllLearningPaths,
  getDocumentCounts,
  getRecentDocuments,
  getTopicDocuments,
  getTopicsByGroup
} from "@/src/lib/content-store";

export default async function HomePage() {
  const [counts, recentDocuments, paths, groupedTopics, motionDocs] = await Promise.all([
    getDocumentCounts(),
    getRecentDocuments(6),
    getAllLearningPaths(),
    getTopicsByGroup(),
    getTopicDocuments("product-led-growth")
  ]);

  const savedPanelSources = recentDocuments.map((document) => ({
    id: document.id,
    title: document.title,
    href: `/sources/${document.slug}`,
    summary: document.summary
  }));

  return (
    <div className="page-stack">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Private GTM operating library</p>
          <h1>Learn the GTM patterns behind B2B sales, founder-led growth, and modern expansion.</h1>
          <p className="hero-summary">
            GTM Think Tank turns the Lenny archive into guided learning paths, topic-driven research,
            and source-backed GTM judgment you can reuse in the real world.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" href="/paths/gtm-foundations">
              Start with foundations
            </Link>
            <Link className="secondary-button" href="/search?q=founder-led+sales">
              Explore founder-led sales
            </Link>
          </div>
        </div>
        <div className="hero-stats">
          <div className="stat-card">
            <span>Newsletters</span>
            <strong>{counts.newsletters}</strong>
          </div>
          <div className="stat-card">
            <span>Podcast transcripts</span>
            <strong>{counts.podcasts}</strong>
          </div>
          <div className="stat-card">
            <span>Learning paths</span>
            <strong>{paths.length}</strong>
          </div>
          <div className="stat-card">
            <span>Core GTM topics</span>
            <strong>
              {groupedTopics.foundations.length +
                groupedTopics.motions.length +
                groupedTopics.functions.length}
            </strong>
          </div>
        </div>
      </section>

      <section className="panel-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Start learning GTM</p>
              <h2>Guided tracks</h2>
            </div>
            <Link href="/paths">See all paths</Link>
          </div>
          <div className="path-grid">
            {paths.map((path) => (
              <Link className="path-card" href={`/paths/${path.slug}`} key={path.slug}>
                <span className="metric-chip">{path.level}</span>
                <strong>{path.title}</strong>
                <p>{path.goal}</p>
              </Link>
            ))}
          </div>
        </section>

        <SavedInsightsPanel sources={savedPanelSources} />
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Explore motions</p>
            <h2>Topics worth studying next</h2>
          </div>
          <Link href="/topics">Open the topic map</Link>
        </div>
        <div className="topic-group-grid">
          {Object.entries(groupedTopics).map(([group, topics]) => (
            <div className="topic-group-card" key={group}>
              <h3>{group}</h3>
              <div className="topic-pill-row">
                {topics.map((topic) => (
                  <TopicPill key={topic.slug} topic={topic} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Recent source additions</p>
            <h2>Fresh material to synthesize</h2>
          </div>
          <Link href="/search">Search the corpus</Link>
        </div>
        <div className="stack-list">
          {recentDocuments.map((document) => (
            <SourceCard compact document={document} key={document.id} />
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Suggested motion study</p>
            <h2>Product-led growth</h2>
          </div>
          <Link href="/compare/product-led-growth/sales-led-growth">
            Compare to sales-led growth
          </Link>
        </div>
        <div className="stack-list">
          {motionDocs.slice(0, 3).map((document) => (
            <SourceCard compact document={document} key={document.id} />
          ))}
        </div>
      </section>
    </div>
  );
}
