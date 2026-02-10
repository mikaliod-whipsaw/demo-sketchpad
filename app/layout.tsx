import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sketch Pad",
  description: "A tactile sketch pad for quick drawings."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="grain" />
        {children}
      </body>
    </html>
  );
}
