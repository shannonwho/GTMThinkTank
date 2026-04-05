import Link from "next/link";

import type { TopicDefinition } from "@/src/lib/types";

export function TopicPill({ topic }: { topic: TopicDefinition }) {
  return (
    <Link className={`topic-pill topic-group-${topic.group}`} href={`/topics/${topic.slug}`}>
      {topic.name}
    </Link>
  );
}
