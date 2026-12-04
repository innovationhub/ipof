"use client"

import { useState } from "react"

import { useAnalytics } from "@/components/analytics-provider"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import type { AnalyticsConsent } from "@/lib/analytics"

function ConsentChoices({ onChoose }: { onChoose: (consent: AnalyticsConsent) => void }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" onClick={() => onChoose("granted")}>Allow analytics</Button>
      <Button variant="outline" onClick={() => onChoose("denied")}>Reject analytics</Button>
    </div>
  )
}

export function AnalyticsConsentBanner() {
  const analytics = useAnalytics()
  if (!analytics.enabled || analytics.consentOwner !== "toolkit" || !analytics.consentReady || analytics.hasConsentChoice) return null

  return (
    <section aria-label="Analytics cookies" className="border-b bg-muted px-5 py-4 lg:px-10">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl space-y-1">
          <h2 className="font-semibold">Analytics cookies</h2>
          <p className="text-sm leading-6">We use optional Google Analytics and browser performance diagnostics to improve the toolkit. Your reflection text and quiz answers are never included. You can change your choice in Analytics preferences.</p>
        </div>
        <ConsentChoices onChoose={(value) => { void analytics.setConsent(value) }} />
      </div>
    </section>
  )
}

export function AnalyticsPreferencesButton() {
  const analytics = useAnalytics()
  const [open, setOpen] = useState(false)
  if (!analytics.enabled || analytics.consentOwner !== "toolkit") return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" className="mt-3 w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent" />}>
        Analytics preferences
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Analytics cookies</DialogTitle>
          <DialogDescription>Google Analytics measures use of training topics and resources. Sentry provides optional browser performance diagnostics. Reflection text, quiz answers and learner identity are excluded. Your choice is saved in this browser.</DialogDescription>
        </DialogHeader>
        <p className="text-sm">Analytics are currently {analytics.consent === "granted" ? "allowed" : "not allowed"}.</p>
        <p className="text-sm">Technical error reporting remains active to help us detect faults. It does not include your reflection text or quiz answers.</p>
        <ConsentChoices onChoose={(value) => {
          void analytics.setConsent(value)
          setOpen(false)
        }} />
      </DialogContent>
    </Dialog>
  )
}
