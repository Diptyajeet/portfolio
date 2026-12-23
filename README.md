# Portfolio

The personal portfolio of [Diptyajeet Kar](https://github.com/Diptyajeet), a B.Tech Computer Science & Engineering (AI & ML) student. Each skill opens the projects, certificates or live demos that show it in use.

**Live site: [diptyajeet-kar.vercel.app](https://diptyajeet-kar.vercel.app)**

[![The portfolio's home page, with the name on the left and a portrait inside a dial of skills on the right](docs/home.jpg)](https://diptyajeet-kar.vercel.app)

## Features

- **Skills linked to work.** Choose a skill to see the projects, certificates and demos behind it. A link such as `/#skill=java` opens that skill directly.
- **Skill dial.** The ring around the portrait has one mark per skill. Move around it to browse, and click to open.
- **Live demos** that run in the browser:
  - Shortest path finder: breadth-first search and A* on a grid you can draw on
  - CPU scheduler: first come first served, shortest job first and round robin
  - Database index: rows read with and without an index, across 50,000 orders
  - Budget advisor: monthly spending checked against a budget
- **Local admin page** for editing skills, projects, certificates and profile details without touching code.
- **Responsive and accessible.** Works on phones, supports the keyboard and respects reduced-motion settings.

## Built with

| Part | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Admin API | Next.js route handlers on Node.js |
| Content | One JSON file, checked before every save |

## Getting started

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/Diptyajeet/portfolio.git
cd portfolio
npm install
npm run dev
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site and admin page for local editing |
| `npm run build` | Creates the production build |
| `npm run start` | Serves the production build at http://localhost:3001 |
| `npm run typecheck` | Checks the TypeScript types |

## Editing content

Open the admin page, make changes and press **Save** (or Ctrl+S). This updates `content/content.json`, which supplies everything on the page. The version before the last save is kept in `content/content.backup.json`, which Git ignores.

The admin page has no password because it only works in local development. In a production build, the page and its API return 404. The API also rejects requests from other websites.

## Project structure

```
app/
  page.tsx            Home page
  admin/              Admin page
  api/                Content and upload endpoints (development only)
components/
  site.tsx            Page sections
  dial.tsx            Skill dial
  demos/              Live demos
content/content.json  All site content
lib/
  content.ts          Content types and validation
  search.ts           Breadth-first search, A* and a binary heap
  schedule.ts         CPU scheduling policies
```

### Adding a live demo

1. Write a component in `components/demos/`.
2. Register it in `components/demos/index.tsx`.
3. Add its name to `DEMOS` in `lib/content.ts`.

It then appears in the admin page's "Live demo" list.

## Deployment

The live site runs on [Vercel](https://vercel.com), and each push to `main` updates it. To deploy your own copy, import the repository in Vercel and keep the default settings. `vercel.json` sets the framework to Next.js.

## Contact

[Email](mailto:diptyajeetkar@gmail.com) · [LinkedIn](https://www.linkedin.com/in/diptyajeet-kar-0232222b8/) · [GitHub](https://github.com/Diptyajeet)
