## Mermaid Studio

An interactive Mermaid diagram editor with live preview, syntax examples, theming, sharing, and export tools. The Next.js app lives inside the `web/` directory so it can be deployed easily to Vercel.

### Getting started

```bash
cd web
npm install
npm run dev
```

Visit `http://localhost:3000` to open the editor. Type Mermaid syntax in the left pane and the preview will update in real time on the right.

### Key features

- Live Mermaid rendering with robust error feedback
- Built-in snippets for flowcharts, sequence diagrams, ERDs, and more
- Theme selector synced to local storage
- Prettier-powered formatting of Mermaid markdown
- Shareable URLs that persist the current diagram
- Export rendered diagrams as SVG or PNG

### Production build

```bash
cd web
npm run build
npm start
```

### Deployment

The project is optimized for Vercel. From the `web/` directory run:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-74eec6a9
```

### Tech stack

- Next.js App Router (TypeScript)
- Tailwind CSS
- Mermaid.js for diagram rendering
- Lucide icons
- Prettier (browser runtime) for formatting
