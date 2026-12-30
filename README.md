# Stack Network Website

A responsive, dark fantasy-themed community website for Stack Network.

## Features
- Responsive landing page and mobile navigation
- Community/Discord invite with copy-to-clipboard
- Video gallery populated from `videos.json`
- Team roster populated from `team.json`
- Reduced-motion support, keyboard navigation and accessible labels

## Add videos
Edit `videos.json` with an array of objects:

```json
[
  { "url": "https://www.youtube.com/watch?v=VIDEO_ID", "title": "Episode title" }
]
```

## Add team members
Edit `team.json`:

```json
[
  { "name": "Player name", "role": "Owner", "photo": "https://example.com/avatar.png", "link": "https://example.com" }
]
```

The site is static and can be deployed on Vercel, Netlify or GitHub Pages. Artwork currently loads from the original Stack Network asset host.
