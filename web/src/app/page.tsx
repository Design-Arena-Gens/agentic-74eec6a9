"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import MermaidPreview from "@/components/mermaid-preview";
import {
  CopyIcon,
  Link2Icon,
  RotateCcwIcon,
  DownloadIcon,
  Wand2Icon,
} from "lucide-react";

const DEFAULT_DIAGRAM = `graph TD
  A[User Idea] --> B{Editor}
  B -->|Live render| C[Mermaid Preview]
  B -->|Share| D[Permalink]
  C --> E[Export SVG]
  D --> F[Vercel Deployment]
`;

const EXAMPLES: Record<string, string> = {
  "User Flow": `flowchart LR
    visitor((Visitor)) -->|hits| landing[Landing Page]
    landing -->|signup| signupForm[Sign Up Form]
    signupForm -->|valid| success[Success!]
    signupForm -->|invalid| error[Show Errors]
    success --> dashboard[Dashboard]
  `,
  "Sequence": `sequenceDiagram
    participant U as User
    participant B as Browser
    participant S as Server
    U->>B: Open editor
    B->>S: Fetch persisted diagram
    S-->>B: Diagram markdown
    B->>U: Render editor UI
    U->>B: Update diagram text
    B->>S: Debounced autosave
  `,
  "Kanban": `graph TD
    backlog((Backlog)) --> inProgress([In Progress]) --> review[/In Review/] --> done((Done))
    backlog --> inProgress
    inProgress --> blocked{{Blocked?}}
    blocked -->|yes| backlog
    blocked -->|no| review
  `,
  "ERD": `erDiagram
    USER ||--o{ SESSION : has
    USER {
      string id
      string email
      datetime created_at
    }
    SESSION {
      string id
      datetime expires_at
    }
    NOTE { "This is a Mermaid ER diagram" }
  `,
};

const THEMES = [
  { id: "default", label: "Default" },
  { id: "dark", label: "Dark" },
  { id: "forest", label: "Forest" },
  { id: "neutral", label: "Neutral" },
] as const;

type ThemeOption = (typeof THEMES)[number]["id"];

const isThemeOption = (value: string): value is ThemeOption =>
  THEMES.some((theme) => theme.id === value);

const STORAGE_KEY = "mermaid-editor-autosave";

const encodeDiagram = (value: string) => {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(value);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return typeof window === "undefined" ? "" : window.btoa(binary);
};

const decodeDiagram = (value: string) => {
  if (typeof window === "undefined") return value;
  const binary = window.atob(value);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const decoder = new TextDecoder();
  return decoder.decode(bytes);
};

export default function Home() {
  const router = useRouter();
  const pathname = usePathname();

  const [code, setCode] = useState<string>(DEFAULT_DIAGRAM);
  const [theme, setTheme] = useState<ThemeOption>(THEMES[0]!.id);
  const [isCopied, setIsCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [isFormatting, setIsFormatting] = useState(false);
  const [exportSvg, setExportSvg] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [queryApplied, setQueryApplied] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(`${STORAGE_KEY}-theme`);
    if (savedTheme && isThemeOption(savedTheme)) {
      setTheme(savedTheme);
    }
    const savedCode = window.localStorage.getItem(STORAGE_KEY);
    if (savedCode) {
      setCode(savedCode);
    }
  }, []);

  useEffect(() => {
    if (queryApplied) return;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get("code");
    if (!encoded) {
      setQueryApplied(true);
      return;
    }
    try {
      const hydrated = decodeDiagram(encoded);
      setCode(hydrated);
    } catch (error) {
      console.error("Failed to decode diagram", error);
    } finally {
      setQueryApplied(true);
    }
  }, [queryApplied]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, code);
  }, [code]);

  useEffect(() => {
    window.localStorage.setItem(`${STORAGE_KEY}-theme`, theme);
  }, [theme]);

  const handleSelectExample = useCallback((exampleCode: string) => {
    setCode(exampleCode.trim());
  }, []);

  const handleReset = useCallback(() => {
    setCode(DEFAULT_DIAGRAM.trim());
  }, []);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  }, [code]);

  const handleShare = useCallback(async () => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    params.set("code", encodeDiagram(code));
    const queryString = params.toString();
    const url = `${window.location.origin}${pathname}${
      queryString ? `?${queryString}` : ""
    }`;
    await navigator.clipboard.writeText(url);
    router.replace(`${pathname}${queryString ? `?${queryString}` : ""}`);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }, [code, pathname, router]);

  const handleDownload = useCallback(
    (fileType: "svg" | "png") => {
      if (!exportSvg) return;
      const svgBlob = new Blob([exportSvg], {
        type: "image/svg+xml;charset=utf-8",
      });
      if (fileType === "svg") {
        const url = URL.createObjectURL(svgBlob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `diagram-${Date.now()}.svg`;
        anchor.click();
        URL.revokeObjectURL(url);
        return;
      }

      const svgUrl = URL.createObjectURL(svgBlob);
      const image = new Image();
      image.src = svgUrl;
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d");
        if (!context) {
          URL.revokeObjectURL(svgUrl);
          return;
        }
        context.drawImage(image, 0, 0);
        canvas.toBlob((blob) => {
          if (!blob) {
            URL.revokeObjectURL(svgUrl);
            return;
          }
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = `diagram-${Date.now()}.png`;
          anchor.click();
          URL.revokeObjectURL(url);
          URL.revokeObjectURL(svgUrl);
        }, "image/png");
      };
      image.onerror = () => {
        URL.revokeObjectURL(svgUrl);
      };
    },
    [exportSvg]
  );

  const formatCode = useCallback(async () => {
    setIsFormatting(true);
    try {
      const [{ format }, { default: markdown }] = await Promise.all([
        import("prettier/standalone"),
        import("prettier/plugins/markdown"),
      ]);
      const formatted = await format(code, {
        parser: "markdown",
        plugins: [markdown],
      });
      setCode(formatted.trim());
    } catch (error) {
      console.error("Failed to format diagram", error);
    } finally {
      setIsFormatting(false);
    }
  }, [code]);

  const quickActions = useMemo(
    () => [
      {
        icon: <CopyIcon className="h-4 w-4" />,
        label: isCopied ? "Copied!" : "Copy",
        action: handleCopy,
      },
      {
        icon: <Link2Icon className="h-4 w-4" />,
        label: shareCopied ? "Link Copied" : "Share",
        action: handleShare,
      },
      {
        icon: <RotateCcwIcon className="h-4 w-4" />,
        label: "Reset",
        action: handleReset,
      },
    ],
    [handleCopy, handleReset, handleShare, isCopied, shareCopied]
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-950/80 text-slate-100">
      <header className="border-b border-white/10 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Mermaid Studio
            </h1>
            <p className="text-sm text-slate-300">
              Write Mermaid syntax on the left, watch diagrams update in real time.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end">
            {quickActions.map(({ action, icon, label }) => (
              <button
                key={label}
                type="button"
                className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-white/10"
                onClick={action}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-6 lg:flex-row">
        <section className="flex w-full flex-1 flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-slate-200">Diagram Source</h2>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs uppercase tracking-wide text-slate-400">
                Theme
              </label>
              <select
                value={theme}
                onChange={(event) =>
                  setTheme(event.target.value as ThemeOption)
                }
                className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-sm text-slate-100 focus:outline-none focus:ring focus:ring-sky-500/40"
              >
                {THEMES.map(({ id, label }) => (
                  <option key={id} value={id} className="bg-slate-900 text-slate-100">
                    {label}
                  </option>
                ))}
              </select>
              <button
                onClick={formatCode}
                disabled={isFormatting}
                className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-sky-500/20 px-3 py-1.5 text-sm font-medium text-sky-200 transition hover:bg-sky-500/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Wand2Icon className="h-4 w-4" />
                {isFormatting ? "Formatting" : "Prettify"}
              </button>
            </div>
          </div>
          <textarea
            value={code}
            onChange={(event) => setCode(event.target.value)}
            spellCheck={false}
            className="min-h-[300px] flex-1 resize-none rounded-lg border border-white/10 bg-slate-900/70 p-4 font-mono text-sm leading-6 shadow-inner outline-none focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
          <div className="flex flex-wrap gap-2">
            {Object.entries(EXAMPLES).map(([name, snippet]) => (
              <button
                key={name}
                type="button"
                onClick={() => handleSelectExample(snippet)}
                className="rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium uppercase tracking-wide text-slate-200 transition hover:bg-white/10"
              >
                {name}
              </button>
            ))}
          </div>
        </section>

        <section className="flex w-full flex-1 flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-slate-200">Live Preview</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleDownload("svg")}
                disabled={!exportSvg}
                className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <DownloadIcon className="h-4 w-4" />
                Export SVG
              </button>
              <button
                onClick={() => handleDownload("png")}
                disabled={!exportSvg}
                className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <DownloadIcon className="h-4 w-4" />
                Export PNG
              </button>
            </div>
          </div>
          <MermaidPreview
            code={code}
            theme={theme}
            onRendered={setExportSvg}
            onError={setRenderError}
          />
          {renderError && (
            <div className="rounded-md border border-red-500/60 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {renderError}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-white/10 bg-slate-950/90">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>Supports flowcharts, sequence diagrams, ERDs, and more.</p>
          <a
            className="text-slate-200 transition hover:text-white"
            href="https://mermaid.js.org/"
            rel="noreferrer"
            target="_blank"
          >
            Mermaid Documentation ↗
          </a>
        </div>
      </footer>
    </div>
  );
}
