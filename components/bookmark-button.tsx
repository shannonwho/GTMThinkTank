"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "gtm-think-tank.bookmarks";

function readBookmarks() {
  if (typeof window === "undefined") {
    return [] as string[];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeBookmarks(bookmarks: string[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
  window.dispatchEvent(new CustomEvent("gtm-think-tank:bookmarks-updated"));
}

export function BookmarkButton({
  sourceId,
  label = "Save to study later"
}: {
  sourceId: string;
  label?: string;
}) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(readBookmarks().includes(sourceId));
    sync();
    window.addEventListener("gtm-think-tank:bookmarks-updated", sync);
    return () => {
      window.removeEventListener("gtm-think-tank:bookmarks-updated", sync);
    };
  }, [sourceId]);

  return (
    <button
      className={`bookmark-button ${saved ? "is-saved" : ""}`}
      onClick={() => {
        const bookmarks = readBookmarks();
        if (bookmarks.includes(sourceId)) {
          writeBookmarks(bookmarks.filter((bookmark) => bookmark !== sourceId));
          return;
        }

        writeBookmarks([sourceId, ...bookmarks]);
      }}
      type="button"
    >
      <span>{saved ? "Saved" : label}</span>
    </button>
  );
}
