import { TopicPill } from "@/components/topic-pill";
import { getTopicsByGroup } from "@/src/lib/content-store";

export default async function TopicsPage() {
  const groupedTopics = await getTopicsByGroup();

  return (
    <div className="page-stack">
      <section className="section-intro">
        <p className="eyebrow">Topic explorer</p>
        <h1>Browse the GTM map by fundamentals, motions, and operating functions.</h1>
        <p>
          The taxonomy is seeded manually for GTM judgment and reinforced by archive metadata,
          titles, and source text.
        </p>
      </section>

      {Object.entries(groupedTopics).map(([group, topics]) => (
        <section className="panel" key={group}>
          <div className="panel-header">
            <div>
              <p className="eyebrow">Topic group</p>
              <h2>{group}</h2>
            </div>
          </div>
          <div className="topic-pill-row spacious">
            {topics.map((topic) => (
              <TopicPill key={topic.slug} topic={topic} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
