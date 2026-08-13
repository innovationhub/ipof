"use client"

import * as React from "react"
import { RotateCcwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useCourseProgress } from "@/hooks/use-course-progress"
import { cn } from "@/lib/utils"

export function ResetProgressDialog({
  className,
  sidebar = false,
}: {
  className?: string
  sidebar?: boolean
}) {
  const { resetProgress } = useCourseProgress()
  const [open, setOpen] = React.useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant={sidebar ? "ghost" : "outline"}
            className={cn(
              sidebar &&
                "w-full min-w-0 justify-start whitespace-normal text-left text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground",
              className
            )}
          />
        }
      >
        <RotateCcwIcon data-icon="inline-start" />
        Reset course progress
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset course progress?</DialogTitle>
          <DialogDescription>
            This clears completed topics, your last location and your quiz result. Your
            private reflection text will be kept.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:flex-row-reverse">
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              resetProgress()
              window.setTimeout(() => setOpen(false), 0)
            }}
          >
            Reset course progress
          </Button>
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancel
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
