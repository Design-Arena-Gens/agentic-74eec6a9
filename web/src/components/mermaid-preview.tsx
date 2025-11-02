"use client";

import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import type { MermaidConfig } from "mermaid";

type MermaidPreviewProps = {
  code: string;
  theme: string;
  onRendered?: (svg: string | null) => void;
  onError?: (message: string | null) => void;
};

const MermaidPreview = ({ code, theme, onRendered, onError }: MermaidPreviewProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  useEffect(() => {
    let canceled = false;

    const renderDiagram = async () => {
      setIsRendering(true);
      try {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "loose",
          theme: theme as MermaidConfig["theme"],
        });

        await mermaid.parse(code);
        const id = `mermaid-${Date.now()}`;
        const { svg } = await mermaid.render(id, code);

        if (!containerRef.current || canceled) return;
        containerRef.current.innerHTML = svg;
        onRendered?.(svg);
        onError?.(null);
      } catch (error) {
        if (canceled) return;
        const message =
          error instanceof Error ? error.message : "Unable to render diagram";
        if (containerRef.current) {
          containerRef.current.innerHTML = "";
        }
        onRendered?.(null);
        onError?.(message);
      } finally {
        if (!canceled) {
          setIsRendering(false);
        }
      }
    };

    renderDiagram();

    return () => {
      canceled = true;
    };
  }, [code, theme, onRendered, onError]);

  return (
    <div className="relative flex-1 overflow-hidden rounded-lg border border-white/10 bg-slate-900/80 p-4 shadow-lg min-h-[320px]">
      <div
        ref={containerRef}
        className="mermaid h-full overflow-auto text-left [&>svg]:mx-auto [&>svg]:max-h-full [&>svg]:w-full [&>svg]:min-w-[320px]"
      />
      {isRendering && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 text-sm text-slate-300">
          Rendering diagram…
        </div>
      )}
    </div>
  );
};

export default MermaidPreview;
