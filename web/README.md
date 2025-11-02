# Mermaid Studio

Interactive Mermaid editor that combines a Markdown-style text area with a live SVG preview. Quickly sketch architecture diagrams, user flows, or sequence diagrams with instant feedback.

## Scripts

```bash
npm run dev     # start development mode
npm run build   # create production build
npm start       # serve the production build
npm run lint    # run ESLint
```

## Features

- Real-time Mermaid rendering with syntax validation feedback
- Theme picker (default, dark, forest, neutral) persisted in local storage
- Snippet launcher for common diagram types
- One-click diagram prettifying powered by Prettier running in the browser
- Shareable deep links and clipboard helpers
- Export rendered diagrams as SVG or PNG

## Deployment

The project is ready for Vercel deployment. From this directory run:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-74eec6a9
```

After the command completes give DNS a few seconds to update, then verify:

```bash
curl https://agentic-74eec6a9.vercel.app
```
