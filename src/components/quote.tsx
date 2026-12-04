"use client";

import { FileText, Phone } from "lucide-react";
import type { Client, SourceRef } from "@/lib/types";
import { cn } from "@/lib/cn";

export type OpenSource = (ref: SourceRef) => void;

export function shortDate(iso: string): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [, m, d] = iso.split("-").map(Number);
  return `${months[m - 1]} ${d}`;
}

/** A quoted line from a brief or call note. Pressing it opens the document at that line. */
export function Quote({
  client,
  source,
  onOpen,
  className,
}: {
  client: Client;
  source: SourceRef;
  onOpen: OpenSource;
  className?: string;
}) {
  const doc = client.docs.find((d) => d.id === source.docId);
  const Icon = doc?.kind === "call_note" ? Phone : FileText;
  return (
    <button
      type="button"
      onClick={() => onOpen(source)}
      className={cn(
        "group block w-full rounded-sm border-l-2 border-border-strong bg-surface-muted px-2 py-1.5 text-left text-small text-text-secondary hover:bg-border",
        className,
      )}
    >
      <span className="block">{source.quote}</span>
      <span className="mt-0.5 flex items-center gap-1 text-label text-text-muted">
        <Icon size={12} aria-hidden="true" />
        {doc ? `${doc.title}, ${shortDate(doc.date)}` : "Unknown document"}
        <span className="text-accent group-hover:underline">Open</span>
      </span>
    </button>
  );
}
