import type { Metadata } from "next"
import { io } from "next/cache"
import { notFound } from "next/navigation"

import { collectMediaIds, resolveMedia } from "@/blocks/media-refs"
import { JourneyRail } from "@/components/journey-rail"
import { PageMotion } from "@/components/page-motion"
import { StackCard } from "@/components/stack-card"
import {
  ArticleBody,
  ArticleHero,
  NewsletterBand,
  toNewsletterView,
  RelatedArticles,
} from "@/features/insights"
import { contactHref } from "@/lib/contact-href"
import { ARTICLE_SHELL_SLUG } from "@/lib/content/article-slug"
import { JsonLd } from "@/components/json-ld"
import { blogPostingNode, breadcrumbNode, graph, url } from "@/lib/seo/json-ld"
import { buildMetadata } from "@/lib/seo/metadata"
import { getSiteOrigin } from "@/server/modules/seo/site-origin"
import {
  getArticle,
  getMedia,
  getRelatedArticles,
  getSetting,
} from "@/server/modules/content/queries"

import { seoDefaults } from "../../_cms/seo-defaults"

// Articles render on request from cached data. Cache Components needs at least
// one param to build the route's shell; a sentinel slug gives it one without
// reading the database. ArticleSlug cannot produce it, so it never names an
// article and renders not-found. Unknown slugs render not-found inside the
// streamed shell: 200 + noindex. That is the fail-open fallback: proxy answers
// a real 404 for unknown slugs from its cached route table.
export function generateStaticParams() {
  return [{ slug: ARTICLE_SHELL_SLUG }]
}

export async function generateMetadata({
  params,
}: PageProps<"/insights/[slug]">): Promise<Metadata> {
  // Read `params` first: Next keys the client segment cache by the params the
  // server saw read, and io() is a dynamic boundary that ends the render, so a
  // param read after it never reaches the key and every article shared one entry.
  const { slug } = await params
  await io()
  const article = await getArticle(slug)
  if (!article) notFound()
  const ogId = article.seo.ogImage?.mediaId
  const [defaults, assets] = await Promise.all([
    seoDefaults(),
    ogId ? getMedia([ogId]) : Promise.resolve(new Map()),
  ])
  return buildMetadata(
    {
      path: `/insights/${article.slug}`,
      home: false,
      kind: "article",
      title: article.title,
      summary: article.excerpt,
      eyebrow: article.category.name,
      seo: article.seo,
      ogImage: ogId ? (assets.get(ogId) ?? null) : null,
      article: {
        publishedTime: article.date.iso,
        modifiedTime: article.updatedAt,
        authors: [article.author.name],
        section: article.category.name,
      },
    },
    defaults
  )
}

// Fixed template (docs/brief.md §6.2): each chapter is a card that sticks
// while the next slides over it.
export default async function ArticlePage({
  params,
}: PageProps<"/insights/[slug]">) {
  // params before io(): see generateMetadata.
  const { slug } = await params
  await io()
  const [article, related, copy, newsletter, site] = await Promise.all([
    getArticle(slug),
    getRelatedArticles(slug, 3),
    getSetting("microcopy"),
    getSetting("newsletter"),
    getSetting("site"),
  ])
  if (!article) notFound()
  const band = resolveMedia(
    newsletter,
    await getMedia(collectMediaIds(newsletter))
  )
  const chapters = [
    { label: copy.articleChapters.welcome, target: "home" },
    { label: copy.articleChapters.article, target: "article" },
    { label: copy.articleChapters.keepReading, target: "keep-reading" },
    { label: copy.articleChapters.newsletter, target: "newsletter" },
    { label: copy.contactChapter, target: "contact" },
  ]
  const origin = await getSiteOrigin()
  const logoAsset = site.logo
    ? (await getMedia([site.logo.mediaId])).get(site.logo.mediaId)
    : undefined
  const logo = logoAsset ? url(origin, logoAsset.src) : undefined
  return (
    <>
      <JsonLd
        graph={graph([
          blogPostingNode({ origin, article, siteName: site.name, logo }),
          breadcrumbNode(origin, [
            { name: copy.breadcrumbHome, path: "/" },
            { name: copy.breadcrumbInsights, path: "/insights" },
            { name: article.title, path: `/insights/${article.slug}` },
          ]),
        ])}
      />
      <main
        key={slug}
        data-page-root
        // Behind the stacked cards: dark where they shrink and dim (sm+), white
        // on phones, where it only shows through a card's rounded top corners.
        className="bg-white sm:bg-ink"
      >
        <StackCard id="home" rounded={false}>
          <ArticleHero article={article} copy={copy} />
        </StackCard>
        <StackCard id="article">
          <ArticleBody
            article={article}
            copy={copy}
            ctaHref={contactHref({
              plan: "discovery-call",
              topic: article.topicSlug,
            })}
          />
        </StackCard>
        <StackCard>
          <RelatedArticles id="keep-reading" articles={related} copy={copy} />
        </StackCard>
        <StackCard last>
          <NewsletterBand id="newsletter" content={toNewsletterView(band)} />
        </StackCard>
        <JourneyRail chapters={chapters} />
        <PageMotion />
      </main>
    </>
  )
}
