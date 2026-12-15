import "server-only"

import { revalidateTag } from "next/cache"

export type CollectionName =
  "services" | "plans" | "testimonials" | "faqs" | "steps" | "bands"

// The cache tag catalogue (docs/brief.md §5.6). Queries tag what they read;
// services invalidate what they write.
export const tags = {
  setting: (key: string) => `settings:${key}`,
  page: (id: string) => `page:${id}`,
  routes: "routes",
  articles: "articles",
  article: (id: string) => `article:${id}`,
  categories: "categories",
  authors: "authors",
  collection: (name: CollectionName) => `collection:${name}`,
  media: "media",
  redirects: "redirects",
} as const

// What every redirect write expires: the redirect rows and the route table
// the resolver builds from them.
export const REDIRECT_TAGS = [tags.redirects, tags.routes] as const

// "Nothing here" is cached briefly: content seeded or published after the
// first visit must appear without a restart (and publishing invalidates the
// tags these entries carry anyway).
export const MISS_LIFE = { stale: 30, revalidate: 30, expire: 60 } as const

// How long found content is trusted. Each server process keeps its own
// in-memory cache, and revalidateTag only clears the process that took the
// write. With more than one replica (or an old and a new instance side by
// side during a deploy) the others would keep serving the old copy for the
// whole "max" window. A short window bounds that: an instance asks the
// database again at most every 30 s (served stale meanwhile) and never serves
// anything older than 5 min. On the instance that took the write, the tag
// still expires the entry at once.
export const LIVE_LIFE = { stale: 30, revalidate: 30, expire: 300 } as const

// Route Handlers cannot use updateTag; { expire: 0 } means the next request
// re-renders instead of being served stale content.
export function invalidate(list: readonly string[]) {
  for (const tag of new Set(list)) revalidateTag(tag, { expire: 0 })
}
