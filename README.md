# bluugu Planner

A private planner for bluugu at **planner.bluugu.com**. It shows every item (content, product drops, product development, website go-lives, commissions and collabs) on a timeline you slide sideways. It also has a Season images page and a New / Edit item page.

Your **Notion** stays the one place the information lives. Edit an item in the planner and Notion changes straight away. Edit it in Notion and the planner shows it within about a minute, or straight away if you press the refresh arrow next to "Synced with Notion".

Only Google accounts on your list can sign in. Pictures stay private: they only load for someone who is signed in.

---

## Setting it up (one time)

There are five steps. You'll do them in your own accounts, and I'll walk you through each one as we go.

### 1. Connect Notion

1. Go to **notion.so/profile/integrations** → **New integration**. Name it **bluugu Planner**, pick the bluugu workspace, and choose **Internal**.
2. Open the **bluugu contents** page in Notion → **•••** → **Connections** → add **bluugu Planner**. This gives the planner access to that page and the databases inside it, and nothing else.
3. Copy the integration's **secret**. Don't paste it into a chat. It goes only into the secure form I'll show you, and later into Vercel's settings (step 4).

Then I run two checks that only print what they would change:

- **Setup**: adds the planner's fields (Line, Type, Status, Collection, Images, Link, Client, Stage, Progress) to your Content Plan database, renames it **Planner**, and creates a **Collections** database next to it.
- **Fill in blanks**: on your existing rows, fills only empty fields (Type = Content, Line = bluugu, Status from "Posted").

Nothing changes until you've seen the list and said yes. Your page bodies (Idea / Why / To-do) are never touched. The same goes for the ORR × bluugu schedule: I show you the 12 items first, and the ORR page itself is only read, never edited.

### 2. Google sign-in

1. Go to **console.cloud.google.com** → create a project called **bluugu Planner**.
2. **APIs & Services → OAuth consent screen**: choose External, name it bluugu Planner, and add your email.
3. **Credentials → Create credentials → OAuth client ID → Web application**.
   - Authorised redirect URI: `https://planner.bluugu.com/api/auth/callback/google`
4. Keep the **Client ID** and **Client secret** for step 4.

### 3. Vercel (where the planner lives)

1. Sign in at **vercel.com**. Use the **Pro** plan, because the free Hobby plan is for non-commercial use only.
2. **Add New → Project** → import the GitHub repository **bluugu/bluugu**.
3. **Storage → Create → Blob**. Set it to **Private** and connect it to this project. This is where private copies of the pictures are kept.

### 4. Settings (environment variables)

In the Vercel project: **Settings → Environment Variables**. Add these:

| Name | What to put |
|---|---|
| `ALLOWED_EMAILS` | Your bluugu Google account. Separate several accounts with commas. |
| `AUTH_SECRET` | A long random string. Vercel can generate one, or run `npx auth secret`. |
| `AUTH_GOOGLE_ID` | Client ID from step 2 |
| `AUTH_GOOGLE_SECRET` | Client secret from step 2 |
| `NOTION_TOKEN` | The integration secret from step 1 |
| `NOTION_PLANNER_DS_ID` | Printed by the setup check in step 1 |
| `NOTION_COLLECTIONS_DS_ID` | Printed by the setup check in step 1 |
| `PLANNER_DATA` | `notion` |
| `BLOB_READ_WRITE_TOKEN` | Added for you when you connect the Blob store |

### 5. The web address

1. In Vercel: **Settings → Domains** → add `planner.bluugu.com`. Vercel shows you one **CNAME** record.
2. Add that record wherever bluugu.com's DNS is managed. Your Cargo site on bluugu.com stays exactly as it is, because this only adds the `planner.` part.

---

## Checking it works

- Signing in with your account opens the timeline with your real items.
- Any other Google account sees "No access".
- An image address opened in a private window (signed out) doesn't load.
- A title you change in Notion shows in the planner within a minute, or straight away after pressing refresh.
- Saving in the planner shows in Notion straight away.

---

## For developers

```bash
npm install
PLANNER_DATA=fake npm run dev     # sample data, no sign-in, no Notion
npm test                          # unit tests
npm run test:tz                   # unit tests in two far-apart time zones
npm run test:e2e -- --trace off   # browser click-through on sample data
```

The Notion scripts (dry run by default; `--apply` writes):

```bash
npx tsx scripts/notion-setup.ts
npx tsx scripts/backfill.ts
npx tsx scripts/import-orr.ts
```

- Design notes: `docs/superpowers/specs/2026-12-18-planner-design.md`
- Build plan: `docs/superpowers/plans/2026-12-18-planner.md`
