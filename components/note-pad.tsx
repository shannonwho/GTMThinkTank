"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "gtm-think-tank.notes";

function readNotes() {
  if (typeof window === "undefined") {
    return {} as Record<string, string>;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeNotes(notes: Record<string, string>) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  window.dispatchEvent(new CustomEvent("gtm-think-tank:notes-updated"));
}

export function NotePad({
  sourceId,
  title
}: {
  sourceId: string;
  title: string;
}) {
  const [value, setValue] = useState("");

  useEffect(() => {
    setValue(readNotes()[sourceId] ?? "");
  }, [sourceId]);

  return (
    <section className="panel note-panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Private notes</p>
          <h3>{title}</h3>
        </div>
      </div>
      <textarea
        className="note-textarea"
        onChange={(event) => setValue(event.target.value)}
        placeholder="Capture what changed your thinking, what to revisit, and what to apply."
        value={value}
      />
      <div className="note-actions">
        <button
          className="secondary-button"
          onClick={() => {
            const notes = readNotes();
            if (!value.trim()) {
              delete notes[sourceId];
              writeNotes(notes);
              return;
            }

            writeNotes({
              ...notes,
              [sourceId]: value.trim()
            });
          }}
          type="button"
        >
          Save note
        </button>
      </div>
    </section>
  );
}
