"use client"

import Link from "next/link"
import { useEffect } from "react"

import { Container } from "@/components/layout/container"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// A render or hydration error anywhere under the site layout lands here
// instead of leaving a broken page that only a manual reload clears. The
// header and footer (SiteFrame) stay in place; `retry` re-fetches and
// re-renders the segment, and a hard reload covers a stale build (a chunk
// from before a deploy).
export default function SiteError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main data-page-root className="bg-white">
      <Container
        role="alert"
        className="flex min-h-svh flex-col items-start justify-center gap-5 pt-32 pb-16"
      >
        <h1 className="max-w-160 font-display text-[36px] leading-10 font-bold text-pine sm:text-[56px] sm:leading-[1.05]">
          Something went wrong on this page.
        </h1>
        <p className="max-w-140 text-[15px] leading-5.75 text-[#686561] sm:text-lg sm:leading-[1.6]">
          It didn&apos;t load properly. Please try again; if it keeps happening,
          reload the page.
          {error.digest ? (
            <>
              {" "}
              Reference <code className="font-mono">{error.digest}</code>.
            </>
          ) : null}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => retry()}
            className="h-12 rounded-full px-6 text-[15px] font-semibold"
          >
            Try again
          </Button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-12 rounded-full px-6 text-[15px] font-semibold"
            )}
          >
            Reload page
          </button>
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-12 rounded-full px-6 text-[15px] font-semibold"
            )}
          >
            Back to home
          </Link>
        </div>
      </Container>
    </main>
  )
}
