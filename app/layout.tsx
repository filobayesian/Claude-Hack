import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nonprofit in a Box",
  description:
    "AI-powered platform to help you start your nonprofit — from mission to website.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
