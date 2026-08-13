import type { Metadata, Viewport } from "next"

import { AnalyticsProvider } from "@/components/analytics-provider"
import { AppShell } from "@/components/app-shell"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CourseProgressProvider } from "@/hooks/use-course-progress"

import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Moderator Training",
    template: "%s | Moderator Training",
  },
  description:
    "Mental Health Forum Moderator Training.",
  applicationName: "Moderator Training",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
}

export const viewport: Viewport = {
  themeColor: "#00afcf",
  colorScheme: "light",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth" data-scroll-behavior="smooth">
      <body className="min-h-full bg-background text-foreground antialiased">
        <div id="ipof-toolkit" className="min-h-full">
          <TooltipProvider>
            <AnalyticsProvider>
              <CourseProgressProvider>
                <AppShell>{children}</AppShell>
              </CourseProgressProvider>
            </AnalyticsProvider>
          </TooltipProvider>
        </div>
      </body>
    </html>
  )
}
