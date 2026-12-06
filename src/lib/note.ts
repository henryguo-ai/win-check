// Text a visitor can type: a call note, and the reason for their own call on a
// test. Both reach the model, so angle brackets are swapped for look-alikes:
// typed text cannot close a tag in the prompt and pose as instructions or as
// another document.

export const NOTE_ID = "added-note";
export const NOTE_MAX = 1500;

/** The reason a strategist gives for their own call on a test. */
export const REASON_MAX = 400;

/** Swaps angle brackets for look-alikes and cuts to length. */
export function cleanText(text: string, max: number): string {
  return text.replace(/</g, "‹").replace(/>/g, "›").slice(0, max).trim();
}

export function cleanNote(text: string): string {
  return cleanText(text, NOTE_MAX);
}
