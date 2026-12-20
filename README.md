# Charanraj M · Project gallery

[Portfolio](https://charanraj-showroom.vercel.app/) · [Recruiter view](https://charanraj-showroom.vercel.app/?view=recruiter) · [Lightweight view](https://charanraj-showroom.vercel.app/?lite=1)

## Explore

Scroll, swipe horizontally or use the arrow keys to visit a frame. Open the artwork or the selected project label to see its case study. The project grid bypasses the walk. The sound control starts an optional synthesized chord. Recruiter mode lists the résumé, projects and experience without the gallery. The terminal in the footer supports `help` and `vault`.

The on-device assistant trains a small Naive Bayes intent classifier on question examples and the published skills and employers. It retrieves portfolio facts and project details. It has no private inbox access, external model API or chat history storage. Put additional **public** facts in the dashboard, one per line.

## Development

Use Node 24.6 or newer and npm. Run `npm ci`, `npm test`, then `npm run build`. Use `npm run dev` for the frontend and `npm run preview` to serve the production build locally. Plain Vite serves the bundled portfolio edition. Vercel runs the functions in `api/`. To run these locally use `vercel dev` with your own development secrets. The app uses the production data prefix only in Vercel's production environment.

The optional UI smoke test uses Python Playwright with Chromium. With the built site running on port 4173, run `python tests/browser.py` from the root. The browser test intercepts API calls, uses disposable sample data and exercises the lightweight fallback. The Node tests run the real handlers against an in-memory storage adapter.

## Owner dashboard

Open [/admin](https://charanraj-showroom.vercel.app/admin) on production. Only the owner should use this dashboard. Sign in with the value of the production environment variable `SHOWROOM_ADMIN_KEY`. The browser keeps the key in memory. Reload or sign out to clear access. Use a randomly generated key of at least 32 characters. To rotate it, update the production variable, redeploy and retire access to previous deployments. Never put the key in a URL, frontend variable, screenshot or commit.

- Edit portfolio content, then use **Publish changes**. Publishing replaces the entire edition. Concurrent edits are rejected. Public responses may be cached for 90 seconds.
- Use JPG, PNG or WebP images, ideally under 500 KB. Upload a PDF for the résumé. The maximum upload is 2.2 MB. Treat all uploads as public. Replacing a link leaves the old file in storage. Delete outdated uploads separately in Vercel Blob if needed.
- Inbox messages stay in private storage until removed. The inbox holds 100 messages and accepts up to 20 per hour, plus a per-instance sender cooldown. Replies are manual. The form sends no email.
- All data uses the connected private Blob store via `BLOB_READ_WRITE_TOKEN`. Keep that value server-only. Preview and local writes use a sandbox prefix. Use separate stores for untrusted contributors.
- Set a private store and a distinct owner key before running a fork. No keys are bundled in the source.

## Architecture

Vite builds the gallery, dashboard and case study template into `dist`. The build then generates individual project pages, the sitemap and the QR image. Three.js loads on demand. The static and CSS view covers reduced motion, save-data and unavailable WebGL. The model and content defaults live in `assistant.js` and `content.js`. The initial résumé is a separate PDF, so replace it after a significant career update. The GitHub integration fetches public repository metadata and the public contribution calendar. Both are cached for one hour. When GitHub is unavailable, the profile link stays visible.

The gallery takes inspiration from [Ryoku Showroom](https://ryoku.dev/showroom). The illustrated covers and hall were generated for this portfolio. Project screenshots are separate from the art. Grenze Gotisch and Geologica are hosted locally with their SIL Open Font Licenses.


## Exploring the gallery

Use Ctrl or Command + K or the search icon for commands, project pages, lighting and theme controls. Automatic lighting follows the visitor’s clock, with daylight from 07:00 until 18:00. A guided tour visits each project and stops on manual input. Reduced motion uses the manual project viewer. The digital card contains public profile links and a QR code for the production portfolio.

Edit the five project narratives in `studies.js`. Production builds read the public portfolio record from the dashboard for the static pages, gallery fallback and sitemap. Redeploy after changing project IDs or metadata. Local builds use `content.js`. New dashboard projects without generated pages use the shared case study template. Replace the production URL in the source when moving domains.

Run `python tests/features.py` against the local build for the tour, palette, comparison, journey, card download, PDF viewer and all five project pages. Like the other browser tests this uses mocked APIs.

## Studio and operations

The full directory opens with M. It links to /recruiter and /blog. Interview requests open the existing private contact form with a proposed time. The owner confirms manually. A lightweight public edition is cached after visiting the gallery online. The offline cache excludes API data, admin pages, uploaded media and video.

Under Security in /admin, enroll an authenticator and keep a private recovery copy of the setup key before confirming. Enrollment is optional until the owner completes it. After enrollment a new sign-in needs the key and a fresh code. Sessions last 30 minutes and a new login replaces the previous session. A single authenticator is supported. The studio logs successful operations and keeps the last five pre-save copies of the portfolio and blog in the same private Blob store. Loading a backup creates a draft for review. Media and inbox data are outside this history.

Under Blog, create an article with a unique lowercase slug. Add headings with ## on a new paragraph. Save articles with Published unchecked for private drafts. Only published records are sent to the public reader. The two bundled posts appear until you save a custom collection. Portfolio and blog edits are saved independently.

Every build runs the tests. CI also audits dependencies, builds the site and checks generated pages. A weekly scheduled run probes production routes. Admin, contact and analytics requests also use shared storage counters. The inbox has persistent capacity limits.

## Museum, studio and privacy

Open /museum to enter the first-person rooms. Drag to turn, use WASD or the on-screen arrows to move and select an exhibit to inspect it. Cinema enables bloom and depth of field. The rose window is an original Blender mesh. Rebuild it with `blender -b -P art/window.py`. Desktop reflections, a worker-generated wood texture and a DXT1 marble map are enabled where supported. Offline mode covers the main portfolio, not this additional WebGL view.

The studio Overview aggregates 30 days of UTC page views, browser-tab sessions, résumé download clicks, project opens and average Web Vitals. A visitor can opt out with Do Not Track or Global Privacy Control. No persistent visitor ID is created. The abuse controls use short-lived buckets with hashed network identifiers. These measurements are best effort and may be incomplete.

Use Security to generate one-time recovery codes after setting up an authenticator. Provide a fresh code to replace the current set. Sign in with your owner key plus one recovery code if necessary. Keep your authenticator recovery key separately. Alerts appear in the dashboard on login. The inbox can be archived and replies open your email client.

Use Download encrypted ZIP in Security with a unique passphrase. Save the archive independently of the hosting account. It includes the portfolio draft, articles and referenced uploaded media. It excludes authentication data, history and inbox messages. This is a manual export. Restore individual records through the studio. Media cleanup requires explicit confirmation and excludes references in published content and the five most recent portfolio backups. SEO fields affect browser metadata on the next content refresh and static metadata after a production build.

Run tests/studio.py with the production build served locally on port 4173 and CHROMIUM_PATH pointing to Chromium. Tests use isolated data.
