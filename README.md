# STACK NETWORK Website

A responsive Minecraft community and Discord invitation website built with semantic HTML, CSS, vanilla JavaScript and JSON content files.

## Features

- Cinematic Minecraft-inspired landing page and responsive navigation
- Official Discord invitation CTAs throughout the site
- Community overview cards and dedicated Discord invitation section
- YouTube preview gallery populated from `videos.json`
- Team roster populated from `team.json`, with optional profile images and external portfolio links
- Lightweight scroll reveals, optimized decorative effects and reduced-motion support
- SEO metadata, keyboard navigation and accessible labels

## Add videos

Edit `videos.json` with verified YouTube URLs and titles:

```json
[
  { "url": "https://www.youtube.com/watch?v=VIDEO_ID", "title": "Episode title" }
]
```

The gallery remains in its honest empty state until real videos are added.

## Add team members

Edit `team.json`:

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

The `photo` and `link` fields are optional. Relative photo paths are supported.

## Deployment

This is a static site and can be deployed on Vercel, Netlify or GitHub Pages. No build step or additional dependencies are required.
