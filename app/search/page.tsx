import { SourceCard } from "@/components/source-card";
import { searchDocuments } from "@/src/lib/content-store";

export default async function SearchPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string; kind?: "newsletter" | "podcast"; topic?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const results = await searchDocuments(query, {
    kind: params.kind,
    topic: params.topic
  });

  return (
    <div className="page-stack">
      <section className="section-intro">
        <p className="eyebrow">Search the corpus</p>
        <h1>Find sources, compare motions, and surface reusable GTM evidence.</h1>
        <form action="/search" className="search-form">
          <input defaultValue={query} name="q" placeholder="Try founder-led sales, PLG, or positioning" />
          <select defaultValue={params.kind ?? ""} name="kind">
            <option value="">All formats</option>
            <option value="newsletter">Newsletters</option>
            <option value="podcast">Podcasts</option>
          </select>
          <button className="primary-button" type="submit">
            Search
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Results</p>
            <h2>{query ? `${results.length} sources matched` : "Enter a query to begin"}</h2>
          </div>
        </div>
        <div className="stack-list">
          {results.map((result) => (
            <div className="search-result" key={result.document.id}>
              <SourceCard compact document={result.document} />
              <div className="search-badges">
                {result.matchedTopics.map((topic) => (
                  <span className="metric-chip" key={topic}>
                    topic: {topic}
                  </span>
                ))}
                {result.matchedTerms.slice(0, 5).map((term) => (
                  <span className="metric-chip" key={term}>
                    term: {term}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
