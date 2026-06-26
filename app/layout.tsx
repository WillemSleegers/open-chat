import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Open Chat",
  description:
    "A browser-local AI chat that shows you the raw input and output tokens.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}
