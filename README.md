# Executive Email Hub

Build a dashboard web app called "AI Email Executive Assistant" for

monitoring an automated email triage system. Use a clean, professional,

enterprise SaaS aesthetic (think Linear or Notion) — not playful or

colorful, since this will be demoed to a business client.

DATA MODEL

The app tracks processed emails with this structure:

- timestamp (datetime)

- sender (email address)

- subject (string)

- category (enum: meeting_request, actionable_task, needs_reply, fyi, spam)

- priority (enum: high, medium, low)

- action_taken (string — mirrors category)

- summary (string, one sentence, AI-generated)

And a separate contacts/CRM structure:

- email (string)

- lastSubject (string)

- lastCategory (string)

- lastContact (datetime)

Use mock/sample data seeded with 8-10 realistic example rows across all

5 categories so the UI looks populated for a demo. Structure the data

layer so it's easy to later swap the mock data source for a real API

call (e.g. to a Google Sheets or Airtable REST endpoint).

PAGES / SECTIONS

1. Overview dashboard (home page)

   - 5 stat cards at the top: Total emails processed today, High

     priority count, Meetings created, Tasks created, Replies drafted

     (awaiting review)

   - A donut or bar chart breaking down emails by category

   - A recent activity feed (last 10 processed emails, newest first,

     showing subject, sender, category badge, priority badge, timestamp)

2. Email Log page

   - A searchable, filterable, sortable table of all processed emails

   - Filters: by category (multi-select), by priority, by date range

   - Each row expandable to show the full AI-generated summary

   - Color-coded category badges (e.g. blue=meeting, purple=task,

     orange=reply, grey=fyi, red=spam)

3. Contacts / CRM page

   - Table of all contacts synced from the assistant

   - Columns: email, last subject, last category, last contact date

   - Sortable by most recent contact

   - Click a contact to see their full email history (filter Email Log

     page by that sender)

4. Pending Actions page

   - A focused view of items needing human review: drafted replies

     awaiting send, upcoming meetings created by the assistant, open

     tasks created by the assistant

   - Each item should have a clear "reviewed" or "dismiss" action

     (can be local state for now, doesn't need to actually send emails)

DESIGN NOTES

- Sidebar navigation with the 4 pages above

- Responsive layout, works on both desktop and tablet width

- Use a muted, professional color palette (navy/slate/white with one

  accent color)

- Empty states and loading states for each data table

- No authentication needed for this version — single-user demo app

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/efe26956-8674-414e-92d9-094d5565c8dc).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
