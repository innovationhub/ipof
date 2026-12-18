"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import {
  BookOpenIcon,
  FileTextIcon,
  HelpCircleIcon,
  HomeIcon,
  InfoIcon,
  LockKeyholeIcon,
  MenuIcon,
  MessageSquareIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from "lucide-react"

import { ResetProgressDialog } from "@/components/reset-progress-dialog"
import { AnalyticsConsentBanner, AnalyticsPreferencesButton } from "@/components/analytics-preferences"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { topicModules } from "@/content/course"
import { useCourseProgress } from "@/hooks/use-course-progress"
import { withToolkitBasePath } from "@/lib/base-path"
import { cn } from "@/lib/utils"
import { modulePercent } from "@/lib/progress"
import React from "react"

const navItems = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/#topics", label: "Topics", icon: BookOpenIcon, activePrefix: "/modules" },
  { href: "/glossary", label: "Glossary", icon: BookOpenIcon },
  { href: "/resources", label: "Resources", icon: FileTextIcon },
  { href: "/quiz", label: "Quiz", icon: HelpCircleIcon },
  { href: "/accessibility", label: "Accessibility", icon: InfoIcon },
  { href: "/about", label: "About", icon: InfoIcon },
  { href: "/feedback", label: "Feedback", icon: MessageSquareIcon },
]

function SidebarContent({
  onNavigate,
  onCollapse,
}: {
  onNavigate?: () => void
  onCollapse?: () => void
}) {
  const pathname = usePathname()
  const { progress } = useCourseProgress()
  const [hash, setHash] = useState("")

  useEffect(() => {
    const sync = () => setHash(window.location.hash)
    sync()
    window.addEventListener("hashchange", sync)
    return () => window.removeEventListener("hashchange", sync)
  }, [])

  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => setHash(window.location.hash))
    return () => window.cancelAnimationFrame(frame)
  }, [pathname])

  const onTopicsAnchor = pathname === "/" && hash === "#topics"

  return (
    <div className="flex min-h-full shrink-0 flex-col gap-6 bg-sidebar-blue px-4 py-5 text-sidebar-foreground">
            <div className="relative flex flex-col items-center gap-3 text-center">
        {onCollapse ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-expanded={true}
            aria-controls="primary-navigation"
            onClick={onCollapse}
            className="absolute top-0 right-0 hidden text-sidebar-foreground hover:bg-sidebar-accent lg:inline-flex"
          >
            <PanelLeftCloseIcon />
            <span className="sr-only">Hide navigation</span>
          </Button>
        ) : null}
          <Image
            src={withToolkitBasePath("/course-assets/ipof-log-2.svg")}
            alt="iPOF"
            width={500}
            height={300}
            className="h-auto w-40 shrink-0"
            unoptimized
          />

        <div>
          <p className="text-lg font-semibold leading-6">Moderator Toolkit</p>
        </div>
      </div>

      <nav aria-label="Main navigation" className="flex flex-col gap-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const active =
            item.href === "/"
              ? pathname === "/" && !onTopicsAnchor
              : item.activePrefix
                ? pathname.startsWith(item.activePrefix) || onTopicsAnchor
                : pathname.startsWith(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                setHash(item.href.includes("#") ? item.href.slice(item.href.indexOf("#")) : "")
                onNavigate?.()
              }}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground transition hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/60",
                active && "bg-sidebar-accent ring-1 ring-sidebar-border"
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <Separator className="bg-sidebar-border" />

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-sidebar-foreground">Your topics</p>
        <div className="flex flex-col gap-2">
          {topicModules.map((module) => {
            const percent = modulePercent(module, progress)
            const active = pathname.startsWith(`/modules/${module.slug}`)
            return (
              <Link
                href={`/modules/${module.slug}`}
                key={module.slug}
                onClick={onNavigate}
                className={cn(
                  "group rounded-lg px-2 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/60",
                  active && "bg-sidebar-accent ring-1 ring-sidebar-border"
                )}
                aria-current={active ? "page" : undefined}
              >
                <span className="line-clamp-1">{module.title.replace(/^Topic \d+:\s*/, "")}</span>
                <span className="mt-1 block h-1 rounded-full bg-sidebar-accent">
                  <span
                    className="block h-1 rounded-full bg-sidebar-foreground"
                    style={{ width: `${percent}%` }}
                  />
                </span>
              </Link>
            )
          })}
        </div>
      </div>

      <div className="mt-auto border-t border-sidebar-border pt-4">
        <div className="mb-4 flex gap-2.5 px-2 text-xs leading-5 text-sidebar-foreground">
          <LockKeyholeIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>Progress and reflections stay on this device.</p>
        </div>
        <ResetProgressDialog sidebar />
        <AnalyticsPreferencesButton />
      </div>
    </div>
  )
}

function focusSkipTarget(target: string) {
  const candidates = document.querySelectorAll<HTMLElement>(`[data-skip-target="${target}"]`)
  const visible = Array.from(candidates).find((element) => element.getClientRects().length > 0)
  if (!visible) return false
  visible.focus()
  return true
}

function SkipLink({
  href,
  target,
  children,
}: {
  href: string
  target?: string
  children: React.ReactNode
}) {
  return (
    <a
      href={href}
      onClick={(event) => {
        if (target && focusSkipTarget(target)) event.preventDefault()
      }}
      className="fixed top-3 left-3 z-50 -translate-y-24 rounded-lg bg-foreground px-4 py-3 font-semibold text-background shadow-lg focus-visible:translate-y-0 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      {children}
    </a>
  )
}

// Next.js announces document.title on every route change, which repeats the
// "| Moderator Training" suffix after each heading. The shell announces the page H1
// instead, so the built-in announcer is muted.
function muteNextRouteAnnouncer() {
  const announcer = document
    .querySelector("next-route-announcer")
    ?.shadowRoot?.getElementById("__next-route-announcer__")
  if (!announcer) return
  announcer.setAttribute("aria-live", "off")
  announcer.removeAttribute("role")
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { isLoaded, progress, storageMessage, storageStatus, setUiPreference } = useCourseProgress()
  const sidebarCollapsed = isLoaded && (progress.ui?.sidebarCollapsed ?? false)
  const [navigationOpen, setNavigationOpen] = useState(false)
  const onTopicPage = pathname.startsWith("/modules/")
  const routeStartRef = React.useRef<HTMLDivElement>(null)
  const previousPathnameRef = React.useRef(pathname)
  const [routeAnnouncement, setRouteAnnouncement] = useState("")

  useEffect(() => {
    const frame = window.requestAnimationFrame(muteNextRouteAnnouncer)
    return () => window.cancelAnimationFrame(frame)
  }, [])

  // Client-side navigation keeps the browser's Tab position where the user clicked.
  // Reset it to the top so the next Tab reaches the skip links, unless the new page
  // has already moved focus somewhere deliberate (marked with data-route-focus).
  useEffect(() => {
    if (previousPathnameRef.current === pathname) return
    previousPathnameRef.current = pathname
    muteNextRouteAnnouncer()
    const active = document.activeElement
    // A focused heading is read out by the screen reader, so it needs no announcement.
    const headingFocused =
      active instanceof HTMLElement && active.dataset.routeFocus !== undefined
    if (!headingFocused) routeStartRef.current?.focus({ preventScroll: true })
    window.requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>("#main-content h1")
      setRouteAnnouncement(headingFocused ? "" : (heading?.innerText.trim() ?? ""))
    })
  }, [pathname])

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div ref={routeStartRef} tabIndex={-1} className="outline-none" />
      <div aria-live="polite" aria-atomic="true" data-testid="route-announcer" className="sr-only">
        {routeAnnouncement}
      </div>
      {onTopicPage ? (
        <>
          <SkipLink href="#main-content" target="topic-content">
            Skip to topic content
          </SkipLink>
          <SkipLink href="#main-content" target="topic-steps">
            Skip to topic steps
          </SkipLink>
        </>
      ) : (
        <SkipLink href="#main-content">Skip to main content</SkipLink>
      )}
      <aside
        id="primary-navigation"
        aria-label="Primary navigation"
        className={cn(
          "app-primary-sidebar fixed inset-y-0 left-0 hidden overflow-y-auto lg:block",
          sidebarCollapsed ? "w-12" : "w-[280px]"
        )}
      >
        {sidebarCollapsed ? (
          <div className="flex h-full flex-col items-center bg-sidebar-blue py-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-expanded={false}
              aria-controls="primary-navigation"
              onClick={() => setUiPreference({ sidebarCollapsed: false })}
              className="text-sidebar-foreground hover:bg-sidebar-accent"
            >
              <PanelLeftOpenIcon />
              <span className="sr-only">Show navigation</span>
            </Button>
          </div>
        ) : (
          <SidebarContent onCollapse={() => setUiPreference({ sidebarCollapsed: true })} />
        )}
      </aside>



      <header className="app-mobile-header sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-card/95 px-4 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
          <Image
            src={withToolkitBasePath("/illustrations/ipof-logo-2.png")}
            alt=""
            width={500}
            height={500}
            className="size-10 shrink-0 object-contain"
            unoptimized
          />
          <span>Moderator Training</span>
        </Link>
        <Sheet open={navigationOpen} onOpenChange={setNavigationOpen}>
          <SheetTrigger render={<Button variant="outline" size="icon" />}>
            <MenuIcon />
            <span className="sr-only">Open navigation</span>
          </SheetTrigger>
          <SheetContent side="left" className="w-[20rem] max-w-[85vw] bg-sidebar-blue p-0" showCloseButton>
            <SheetHeader className="sr-only">
              <SheetTitle>Navigation</SheetTitle>
              <SheetDescription>Open module, glossary, resource, and progress links.</SheetDescription>
            </SheetHeader>
            <SidebarContent onNavigate={() => setNavigationOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className={cn("min-w-0 outline-none", sidebarCollapsed ? "lg:pl-12" : "lg:pl-[280px]")}
      >
        <AnalyticsConsentBanner />
        {isLoaded && storageMessage ? (
          <div
            role="status"
            className={cn(
              "border-b px-5 py-3 text-sm lg:px-10",
              storageStatus === "unavailable"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "bg-muted text-foreground"
            )}
          >
            {storageMessage}
          </div>
        ) : null}
        {children}
      </main>
      <footer
        className={cn(
          "border-t px-5 py-4 text-sm print:hidden lg:px-10",
          sidebarCollapsed ? "lg:ml-12" : "lg:ml-[280px]"
        )}
      >
        <Link
          href="/reuse"
          className="text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          Use this toolkit for your organisation
        </Link>
      </footer>
    </div>
  )
}
