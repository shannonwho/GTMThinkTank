"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type SavedInsight = {
  id: string;
  title: string;
  href: string;
  summary: string;
};

const BOOKMARK_KEY = "gtm-think-tank.bookmarks";
const NOTE_KEY = "gtm-think-tank.notes";

export function SavedInsightsPanel({ sources }: { sources: SavedInsight[] }) {
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    const sync = () => {
      const rawBookmarks = window.localStorage.getItem(BOOKMARK_KEY);
      const rawNotes = window.localStorage.getItem(NOTE_KEY);
      setBookmarks(rawBookmarks ? (JSON.parse(rawBookmarks) as string[]) : []);
      setNotes(rawNotes ? (JSON.parse(rawNotes) as Record<string, string>) : {});
    };

    sync();
    window.addEventListener("gtm-think-tank:bookmarks-updated", sync);
    window.addEventListener("gtm-think-tank:notes-updated", sync);

    return () => {
      window.removeEventListener("gtm-think-tank:bookmarks-updated", sync);
      window.removeEventListener("gtm-think-tank:notes-updated", sync);
    };
  }, []);

  const bookmarkedSources = bookmarks
    .map((id) => sources.find((source) => source.id === id))
    .filter(Boolean) as SavedInsight[];

  return (
    <section className="panel saved-panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Saved insights</p>
          <h3>Study later queue</h3>
        </div>
        <span className="metric-chip">{bookmarkedSources.length} saved</span>
      </div>
      {bookmarkedSources.length === 0 ? (
        <p className="muted">
          Save sources from any reading page to build a private review queue here.
        </p>
      ) : (
        <div className="saved-list">
          {bookmarkedSources.map((source) => (
            <Link className="saved-card" href={source.href} key={source.id}>
              <strong>{source.title}</strong>
              <p>{notes[source.id] || source.summary}</p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
