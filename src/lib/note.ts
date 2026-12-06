// The one piece of text a visitor can type. It goes to the model inside a
// <document> tag, so angle brackets are swapped for look-alikes: a note cannot
// close its own tag and pose as the system's instructions or another document.

export const NOTE_ID = "added-note";
export const NOTE_MAX = 1500;

export function cleanNote(text: string): string {
  return text.replace(/</g, "‹").replace(/>/g, "›").slice(0, NOTE_MAX).trim();
}
