import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  title: "Win Check: which of last round's wins are real",
  description:
    "Prototype. Reads a client's last test round, briefs and call notes, and separates what is proven from what only looks proven before the next brief is written.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        {/* The same blue rule that tops the one-page write-up. */}
        <div aria-hidden="true" className="h-1.5 bg-accent" />
        {children}
      </body>
    </html>
  );
}
