# STACK NETWORK

A redesigned Minecraft community website for Stack Network, built with semantic HTML, responsive CSS, vanilla JavaScript and a lightweight Express server.

## Website

- Cinematic, responsive Minecraft network landing page
- Game mode discovery, community highlights and Discord calls to action
- Team roster loaded from `team.json`
- YouTube gallery loaded from `videos.json`
- Responsive navigation, scroll reveals and reduced-motion support
- Existing Stack Network brand assets retained

## Admin content control

Open `/admin.html` to access the private content management panel. The panel can securely edit the team roster and video gallery and commit changes to the configured GitHub branch.

### Required environment variables

Set these on the server/deployment platform. Never put secrets in frontend files or commit them to Git.

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Strong password for the admin login |
| `SESSION_SECRET` | Long, random secret used to sign admin sessions |
| `GITHUB_TOKEN` | GitHub token with Contents read/write permission for this repository |
| `CONTENT_BRANCH` | Branch to which admin content changes are committed; defaults to `redesign/minecraft-network-platform` |
| `NODE_ENV` | Set to `production` in production to enable secure cookies |

The admin API is disabled until `ADMIN_PASSWORD`, `SESSION_SECRET` and `GITHUB_TOKEN` are configured. Use a dedicated fine-grained GitHub token limited to this repository and Contents permissions. Rotate it if it is ever exposed.

## Content formats

### Team roster

Edit `team.json` or use the admin panel:

```json
[
  {
    "name": "Player name",
    "role": "Developer",
    "photo": "assets/profile.png",
    "link": "https://example.com"
  }
]
```

The `photo` and `link` properties are optional.

### Video gallery

Edit `videos.json` or use the admin panel:

```json
[
  {
    "url": "https://www.youtube.com/watch?v=VIDEO_ID",
    "title": "Episode title"
  }
]
```

Only valid YouTube video URLs are rendered.

## Run locally

```bash
npm install
npm run dev
``

Open `http://localhost:3000`.

## Current integration scope

The admin panel currently manages website content (team and video gallery). Live Minecraft server status, player statistics/leaderboards, player accounts, store payments, in-game commands and a full database-backed player dashboard still require dedicated server/API integrations and their credentials. The website does not fabricate live player counts or server status.

## Deployment

Deploy the Express application on a Node.js host that supports persistent environment variables and server routes. A static-only deployment cannot run the admin API. Configure the environment variables above before enabling admin access.

Stack Network is an independent Minecraft community and is not affiliated with Mojang or Microsoft.
