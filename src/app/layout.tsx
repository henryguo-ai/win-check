import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";

const TITLE = "Win Check: find the real wins, plan the next round";
const DESCRIPTION =
  "Prototype for creative strategists. Reads last round's results, briefs and call notes, checks which wins hold up, and drafts what to make next. Sample data.";

export const metadata: Metadata = {
  metadataBase: new URL("https://win-check.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: "Win Check", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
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
