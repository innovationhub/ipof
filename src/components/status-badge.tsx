import { CheckCircle2Icon, CircleDashedIcon, Clock3Icon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { ModuleProgressStatus } from "@/lib/progress"

const labels: Record<ModuleProgressStatus, string> = {
  "not-started": "Not started",
  "in-progress": "In progress",
  complete: "Complete",
}

const classes: Record<ModuleProgressStatus, string> = {
  "not-started": "border-slate-200 bg-slate-100 text-slate-700",
  "in-progress": "border-blue-200 bg-blue-50 text-blue-700",
  complete: "border-green-200 bg-green-50 text-green-800",
}

const icons = {
  "not-started": CircleDashedIcon,
  "in-progress": Clock3Icon,
  complete: CheckCircle2Icon,
}

export function StatusBadge({ status }: { status: ModuleProgressStatus }) {
  const Icon = icons[status]

  return (
    <Badge variant="outline" className={classes[status]}>
      <Icon data-icon="inline-start" />
      {labels[status]}
    </Badge>
  )
}

