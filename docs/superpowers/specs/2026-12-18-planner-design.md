# bluugu Planner — Design

Date: 2026-12-18
Status: approved by owner 2026-12-18 (hosting switched to Vercel)
Wireframe: Figma file "Planner — Wireframe v1" (bluu team), pages 01 Timeline, 02 Lookbook, 03 New item.

## Intent

One private place to see, at a glance, what bluugu is dropping and when, across every line: content going out, products dropping, products in development, product pages going live, and commission / collab work with its progress. It has to work day to day, and the design can stay simple for now. The data must also live in Notion, so the owner can check or edit things from either place.

The only user right now is the owner. Overlay (overlaywarehouse) is out of scope and will be a separate site later.

## Goals

- A timeline of days that slides sideways. Each item shows as a medium image card under its day. Several items on one day stack downwards and never overlap.
- A side panel listing every collection, grouped by line, with its key dates and commission progress.
- Small line toggles at the top of the side panel (All, bluugu, bluu, ()gu, INS, Commission & Collab). Any combination can be on.
- A **Season images** view (the lookbook) showing the season's images large, grouped by line or by drop date. You switch between it and the timeline with one icon button; it isn't a separate numbered page.
- A New item page, which is also the edit page, for adding or changing items with images.
- Editing works in both places: a change in the planner shows in Notion right away, and a change in Notion shows in the planner within about a minute.
- Commission / collab items show their stage and a progress bar.
- Sign-in with Google, open only to listed accounts.

## Non-goals (v1)

- Overlay, or switching between accounts.
- Month or week calendar *grids* (weeks stacked under each other). The Week / Month switch below only changes how many days the sliding strip fits on screen.
- Dragging cards to change their dates (dates are edited on the item page).
- View-only roles, teams, or more than a handful of users.
- Brand styling. v1 follows the greyscale wireframe; the owner styles it later.
- Mobile layout beyond "usable". It's designed for a laptop screen.
- Notifications or reminders.

## Anti-goals (failure even if it "works")

- The planner and Notion disagree about an item, or edits get lost or duplicated.
- Cards showing broken or blank images.
- Anyone outside the allowlist can see anything.
- The owner's existing content plan pages (and the Idea / Why / To-do inside them) get damaged or lost.

## Approaches considered

**A. Notion is the only copy, and the planner reads and writes it directly (chosen).**
There is one source of truth, so there's nothing to keep in sync. Trade-offs: Notion's API is slow and rate-limited (about 3 requests a second), so reads are cached for about 60 seconds. Notion-hosted image URLs expire after about an hour, so images are mirrored to the planner's own private storage.

**B. The planner has its own database and a sync job copies changes both ways.**
Faster, and works when Notion is down. Rejected: two-way sync brings conflicts, duplicates and items coming back after being deleted, plus more to build and run.

**C. A no-code stack (Zapier or Make plus a site builder).**
Rejected: it can't do the sliding day strip, stacked image cards or the lookbook, and it costs money every month.

The owner chose **A**.

## Decisions made with the owner

- Edit in both the planner and Notion, using approach A.
- Use **one combined Notion database** for every item type, plus a small Collections database.
- Sign in with **Google**. The allowlist starts with only the owner's bluugu Google account. Everyone on the allowlist can edit.
- bluugu only. No account switch.
- The timeline slides sideways (one row of days), not a calendar grid.
- Commission / collab items show progress, driven by Notion.
- There is a New item page (wireframe page 03).
- **Images are private for now.** No image of an unreleased item may sit at a public URL. Making released images public (for example on the owner's Cargo site) is a later step, outside v1.
- **The ORR × bluugu project comes into the planner** (see "Bringing in the ORR × bluugu project").
- **Hosting on Vercel** (owner's choice, replacing the earlier Cloudflare plan). The owner's public site runs on Cargo, a site builder that can't run this app's server side (private Notion access, Google sign-in). So the planner runs on Vercel, at a subdomain of the same domain. Vercel's free Hobby plan is for non-commercial use, so this business tool should be on Vercel Pro.

## Notion data

### Planner database (the owner's existing "Content Plan" database, extended)

Builder's call, flagged for the owner: rather than creating a new database and moving rows into it, the existing **Content Plan** database (in "bluugu contents") is extended and renamed **Planner**. Existing rows keep their page content (Idea / Why / To-do) untouched, because they never move. This meets the "one combined database" decision with no risk of losing content.

The existing properties stay as they are: Title (title), Date (date, which supports a start → end range), Format (select: reel / carousel / still), Hook (text), Platform (select: instagram / tiktok / other), Posted (checkbox).

Properties to add:

| Property | Type | Values / notes |
|---|---|---|
| Line | select | bluugu, bluu, ()gu, INS, Commission & Collab |
| Type | select | Content, Product drop, Product dev, Website live, Commission / Collab |
| Status | select | Idea, In progress, Ready, Done / Live |
| Collection | relation → Collections | optional |
| Images | files & media | first file = card cover |
| Link | url | optional |
| Client | text | commission / collab only |
| Stage | select | Brief, Concept, 3D / Sampling, Revisions, Final, Delivered |
| Progress | formula | from Stage: index ÷ 6, shown as a percentage, so Notion shows the same number |

One-time backfill: existing rows get Type = Content and Line = bluugu. Status is set from Posted (ticked → Done / Live, otherwise Idea). Posted is then left in place but the planner ignores it. The backfill is done by a script that first lists what it will change and only applies it once the owner says yes.

Dates: **Date** holds a single day or a start → end range. For commissions, the due date is the range end (or the single date). Commission due dates are not stored separately.

### Bringing in the ORR × bluugu project (owner's decision: bring it in)

The "ORR × bluugu — Project Plan" Notion page is a normal page, not a database. Its schedule is a table (Date / Milestone / Owner), and it also holds reference images, open items and a decisions log. A one-time import script turns it into planner data:

- **One collection:** "ORR × bluugu — Disney / Mickey", with Line = Commission & Collab, Season = the launch season, and Cover = the first footwear reference image.
- **One Commission / Collab item** for the collab as a whole. Client = ORR, Date = the start through to launch (Mar wk 2 2027), Stage set to where it stands today (3D / Sampling), and Images = the reference images. It carries the progress bar.
- **One item per schedule milestone (11 rows):** Line = Commission & Collab, in the ORR collection. Type is Product dev for development and sampling steps, Product drop for "Launch", and Commission / Collab for the approval and admin steps. Owner goes into the item's notes.
- **Vague dates become real dates:** "w/c 7 Dec" becomes the range 7–11 Dec, "~14–28 Dec" becomes 14–28 Dec, "Late Dec" becomes 28 Dec, "Early Jan" becomes 5 Jan, "Mid Jan" becomes 15 Jan, and "Mar wk 2" becomes 8–12 Mar 2027. 6 Feb (Chinese New Year shutdown) becomes a range of 6–20 Feb.
- **Not imported:** the open items table and the decisions log (they have no images and are tasks, not dates), and the Direction / Technical text. These stay on the ORR page, and the collection links to it.
- **Safety:** like the backfill, the script first lists every item and date it would create and only writes once the owner says yes. It never edits the ORR page.
- **Afterwards, so dates live in one place:** once imported, the planner rows hold the dates. With the owner's OK at import time, the schedule table on the ORR page is swapped for a linked view of those planner rows. Until then the table is left alone, but it no longer drives the planner.

### Collections database (new, beside Planner)

| Property | Type |
|---|---|
| Name | title |
| Line | select (same options as Planner) |
| Season | select (e.g. SS27) |
| Cover | files & media |
| Link | url (optional, e.g. the ORR project page) |
| Items | relation ← Planner.Collection |

## The planner

### 01 · Timeline (home)

- **Top bar:** the owner's bluugu logo (top-left), the month label with ‹ › and a Today button centred in the bar, and on the right a **Week / Month** switch and the "Synced with Notion · Xm ago" indicator. ‹ › slides by a week in Week view and by a month in Month view.
- **Week view (default):** about 7 day columns on screen, each with medium image cards, as below.
- **Month view:** the same sideways strip, but the whole month fits on screen. Each day is a narrow column (about 38px) of small thumbnails (about 30px) with a type-coloured strip under each, plus a thin progress bar for commission items. Clicking a thumbnail opens that item. The view choice is kept in the URL.
- **Day strip:** one column per day, each a fixed width (about 164px), sliding sideways with arrows, trackpad, drag or scroll. It opens with today in view and loads more days as you slide, both into the past and the future. The column header shows the weekday and date, and today is highlighted. Cards stack downwards inside each day, and a day column scrolls vertically if its cards overflow.
- **Which day a card sits on:** the item's start date. If the item has a range, the card also shows "→ 26 Dec". Commission / Collab items sit on their due date (the range end) so you see when they're due.
- **Card:** cover image (or a grey placeholder), a type tag in the type's colour, title, and line. Commission / Collab cards add the stage, a percentage and a progress bar. Clicking a card opens it on the item page.
- **Type colours:** Content blue, Product drop black, Product dev orange, Website live green, Commission / Collab purple. A legend sits above the strip.
- **Side panel (about 210px wide):** from top to bottom: very small line toggles (10px text), collections, then "+ New item" and the Season images icon toggle pinned at the bottom-left. Collections are grouped by line, each with its cover, name and key dates. The key dates are the earliest Content date, the Website live date and the Product drop date among its items. Commission items show their progress bar here too. Clicking a collection slides the strip to its earliest upcoming date. A season picker (e.g. SS27) filters the panel.
- **No bottom bar.** The line toggles, New item and Season images all live in the side panel.

### 02 · Season images (lookbook)

- Season title, piece count, date span, and Group by: Line / Drop date.
- Large 3:4 image tiles, 4 per row, captioned with the name and status.
- Builder's call, flagged for the owner: it shows **Product drop and Product dev items** in the season's collections, so the products themselves, not content posts. Each tile uses the item's cover.
- The same side panel stays in place. The view toggle at the bottom-left shows a **calendar icon** labelled "Timeline", and pressing it goes back to the timeline. (On the timeline it shows a grid icon labelled "Season images".)

### 03 · New item / Edit item

Fields, as in the wireframe: Images (drop zone and thumbnails; the first is the cover), Title, Line, Type, Date (single or start → end), Collection (pick one or "+ New collection"), Status, Link, and Notes.
- When Type = Content, the Format, Hook and Platform fields appear.
- When Type = Commission / Collab, a box appears with Client, Due date and a Stage stepper. The progress shown comes from Stage. The Due date field is not a separate property: it edits the end of Date (or the single Date when there's no range). It and the main Date field are kept consistent in the form (builder's call).
- "Notes" is written as the first paragraph of the Notion page body on create. When editing, existing page content is never overwritten.
- Saving creates or updates the Notion row straight away, and the planner's cache for it is cleared.
- Delete moves the item to Notion's trash, after a confirmation.

## How it works (builder's calls unless noted)

- **App:** Next.js (App Router, TypeScript), deployed to **Vercel** at **planner.bluugu.com**, connected to the GitHub repository so each push to the main branch deploys. This needs one DNS record added wherever bluugu.com's DNS is managed, without disturbing the Cargo site on the main domain. The accounts (Vercel, Google Cloud for sign-in, the Notion integration) are the owner's, and the builder walks the owner through creating each one.
- **Sign-in:** Auth.js with the Google provider. The allowlist is an environment variable, not stored in the repo. Every page and API route checks the session server-side, and anyone not on the list sees "No access".
- **Notion access:** the official Notion SDK with a private integration token shared only with the Planner and Collections databases. Calls are server-side only, so the token never reaches the browser.
- **Reads:** cached for about 60 seconds and cleared on any write the planner makes. The "Synced Xm ago" indicator shows the cache age, and there's a manual refresh.
- **Writes:** these go straight to Notion. Notion rate limits are handled with retry and backoff. If Notion rejects a save, the form keeps the input and shows the error. Nothing is saved silently in only one place.
- **Images (private):** uploads from the planner go into Notion's own storage through Notion's file upload API, so they're private and preview normally inside Notion. For display, the planner keeps a private mirror in a **private** Vercel Blob store (no public access). Images (whether uploaded in the planner or added in Notion) are copied there the first time they're seen, keyed by Notion page and file so the copy is reused. The browser only ever loads images through a planner route that checks the sign-in. A card never points at a Notion URL that has expired, and no image is reachable without signing in.
- **Conflicts:** last write wins. Before saving an edit, the planner checks the row's last-edited time in Notion. If the row changed since the form was opened, it warns the owner and offers to reload rather than overwrite.

## Constraints

- Notion API rate limit (about 3 requests a second on average) and expiring file URLs.
- Must run within Vercel's function limits (request body size, execution time). Large image uploads go straight from the browser to storage rather than through a function. Image uploads must fit Notion's file upload size limits.
- The owner edits Notion directly, so the planner must cope with blank or unexpected values, such as a row with no Type or Line. Those show in a neutral grey and never crash.
- The owner prefers plain-language communication, and documentation written for someone with no context.

## Left to the builder

The exact component structure, caching mechanism, mirror key scheme, how days load as you slide (window size), testing approach, and visual details within the wireframe.
