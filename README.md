# Arcade game website

A static game library built with HTML, CSS, JavaScript, and JSON. No AI features and no build tools.

## Add a game
Add an object to the `games` array in `games.json`:

```json
{
  "id": "unique-game-id",
  "title": "Game title",
  "description": "Short description",
  "category": "Arcade",
  "icon": "🎮",
  "url": "https://game-host.example/play"
}
```

Use a direct HTTPS page URL that permits iframe embedding. Some sites block iframe use; those games may only work through the Open in new tab link.

## Run locally
From this folder run `python3 -m http.server 8000`, then open http://localhost:8000.

## Publish
This is a static site. Netlify can deploy the repository directly from its root folder.