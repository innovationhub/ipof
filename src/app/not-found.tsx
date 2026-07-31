import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-dvh max-w-3xl place-items-center px-5 py-10 text-center">
      <div>
        <h1 className="text-4xl font-bold leading-tight">We could not find that page</h1>
        <p className="mt-3 text-muted-foreground">
          Check the address, or return home to choose a training topic.
        </p>
        <Link className={buttonVariants({ className: "mt-6" })} href="/">
          Return home
        </Link>
      </div>
    </div>
  )
}
