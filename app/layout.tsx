import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FaceSet — Private image workspace",
  description: "A local-first workspace for organizing a consented facial image collection.",
  applicationName: "FaceSet",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}