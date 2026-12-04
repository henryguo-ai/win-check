"use client";

import { FileText, Phone, X } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import type { Client, SourceRef } from "@/lib/types";
import { shortDate } from "./quote";

/** Finds the quote in the document, tolerant of line breaks and curly quotes. */
function locate(text: string, quote: string): { start: number; end: number } | null {
  const trimmed = quote.trim();
  if (!trimmed) return null;
  const pattern = trimmed
    .split(/\s+/)
    .map((word) =>
      word
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/['‘’]/g, "['‘’]")
        .replace(/["“”]/g, '["“”]'),
    )
    .join("\\s+");
  const match = new RegExp(pattern).exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : null;
}

export function SourceDrawer({
  client,
  source,
  onClose,
}: {
  client: Client;
  source: SourceRef | null;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const markRef = useRef<HTMLElement>(null);
  const doc = source ? client.docs.find((d) => d.id === source.docId) : undefined;
  const span = useMemo(() => (doc && source ? locate(doc.text, source.quote) : null), [doc, source]);

  useEffect(() => {
    if (!source) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    markRef.current?.scrollIntoView({ block: "center" });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [source, onClose]);

  if (!source) return null;
  const Icon = doc?.kind === "call_note" ? Phone : FileText;

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-text/30" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={doc ? doc.title : "Source document"}
        className="absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col border-l border-border bg-surface"
      >
        <header className="flex items-start justify-between gap-3 border-b border-border p-4">
          <div>
            <p className="flex items-center gap-1 text-label text-text-muted">
              <Icon size={12} aria-hidden="true" />
              {doc?.kind === "call_note" ? "Call note" : "Brief"}
              {doc ? ` · ${shortDate(doc.date)}` : ""}
            </p>
            <h2 className="text-title font-semibold">{doc ? doc.title : "Document not found"}</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-small text-text-secondary hover:bg-surface-muted"
          >
            <X size={14} aria-hidden="true" />
            Close
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          {doc && !span && source.quote && (
            <p className="mb-3 rounded-md bg-critical-soft p-2 text-small text-critical">
              This quote was not found word for word in the document. Treat the claim it supports as unverified.
            </p>
          )}
          {doc ? (
            <p className="text-body whitespace-pre-wrap text-text">
              {span ? (
                <>
                  {doc.text.slice(0, span.start)}
                  <mark ref={markRef} className="src">
                    {doc.text.slice(span.start, span.end)}
                  </mark>
                  {doc.text.slice(span.end)}
                </>
              ) : (
                doc.text
              )}
            </p>
          ) : (
            <p className="text-body text-text-secondary">The reading points at a document that is not in this client&apos;s files.</p>
          )}
        </div>

        <footer className="border-t border-border px-4 py-2 text-label text-text-muted">
          Sample document. The brand, the people and the numbers are made up.
        </footer>
      </aside>
    </div>
  );
}
