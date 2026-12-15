-- The "How it works" system page moves from /how-it-works to /my-approach.
-- A system page's address is fixed in code (app/(site)/my-approach), so the
-- stored path has to follow the route. Guarded so a database without that
-- page, or one where a custom page already owns /my-approach, is left alone.

-- An existing /my-approach -> /how-it-works redirect would now loop.
DELETE FROM "redirects"
WHERE "source_path" = '/my-approach'
  AND EXISTS (
    SELECT 1 FROM "pages"
    WHERE "system_key" = 'how-it-works' AND "path" = '/how-it-works'
  )
  AND NOT EXISTS (SELECT 1 FROM "pages" WHERE "path" = '/my-approach');
--> statement-breakpoint
UPDATE "pages" SET "path" = '/my-approach'
WHERE "system_key" = 'how-it-works'
  AND "path" = '/how-it-works'
  AND NOT EXISTS (SELECT 1 FROM "pages" WHERE "path" = '/my-approach');
--> statement-breakpoint
-- Redirects that pointed at the old address skip the extra hop.
UPDATE "redirects" SET "destination" = '/my-approach'
WHERE "destination" = '/how-it-works'
  AND EXISTS (
    SELECT 1 FROM "pages"
    WHERE "system_key" = 'how-it-works' AND "path" = '/my-approach'
  );
--> statement-breakpoint
-- The old address keeps working for bookmarks, links and search results.
INSERT INTO "redirects" ("source_path", "destination", "status_code", "note", "page_id")
SELECT '/how-it-works', '/my-approach', 301, 'Automatic: the page''s address changed', "id"
FROM "pages"
WHERE "system_key" = 'how-it-works' AND "path" = '/my-approach'
ON CONFLICT ("source_path") DO UPDATE
  SET "destination" = EXCLUDED."destination",
      "status_code" = 301,
      "is_active" = true,
      "page_id" = EXCLUDED."page_id";
