import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Algo Visualizer & Games",
  description: "A collection of algorithm visualizers and mini-games built with React and TypeScript.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        {children}
      </body>
    </html>
  );
}
