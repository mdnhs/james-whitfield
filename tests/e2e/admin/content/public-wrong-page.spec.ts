import { expect, test, type Page } from "@playwright/test"

import { createPublishedPage } from "../../support/api"
import { STORAGE } from "../../support/storage"

// Regression: the client segment cache must never serve one service's page
// for another service's URL. Next keys a dynamic segment by the params the
// server saw read, so the route has to read `params` before `io()` (a dynamic
// boundary). Read the other way round, every /services/<slug> shared one
// cache entry and a click showed whichever service was prefetched last, under
// the clicked service's own URL and tab title.
test.use({ storageState: STORAGE.editor })

const card = (page: Page, title: string) =>
  page.getByRole("link", { name: new RegExp(`about ${title}$`) })

test("a service card opens its own page after the other cards were prefetched", async ({
  page,
  request,
}) => {
  const stamp = Date.now()
  const titles = [`Alpha${stamp}`, `Bravo${stamp}`, `Charlie${stamp}`]
  for (const title of titles) {
    await createPublishedPage(request, `${title} subtitle.`, { title })
  }

  await page.goto("/services")
  // Links are prefetched once they scroll into view: bring every card there.
  for (const title of titles) await card(page, title).scrollIntoViewIfNeeded()
  await page.waitForLoadState("networkidle")

  // Each card, in an order that never ends on the one clicked first, with a
  // return to the list in between: the way a reader browses.
  for (const title of [titles[0]!, titles[2]!, titles[1]!, titles[0]!]) {
    await card(page, title).click()
    await expect(
      page.getByRole("heading", { level: 1, name: title })
    ).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/services/.+`))
    await page.goBack()
    await expect(page).toHaveURL(/\/services$/)
  }
})
