import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { viewportFit } from "./viewportFit";

export function CinematicViewport({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null),
    content = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, left: 0 });
  useLayoutEffect(() => {
    if (!enabled) return;
    const measure = () => {
      const outer = frame.current!,
        inner = content.current!;
      const width = Math.max(inner.offsetWidth, inner.scrollWidth);
      const height = Math.max(inner.offsetHeight, inner.scrollHeight);
      const scale = viewportFit(
        outer.clientWidth,
        outer.clientHeight,
        width,
        height,
      );
      const left = Math.max(0, (outer.clientWidth - width * scale) / 2);
      setFit((old) =>
        old.scale === scale && old.left === left ? old : { scale, left },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame.current!);
    observer.observe(content.current!);
    window.visualViewport?.addEventListener("resize", measure);
    window.addEventListener("resize", measure);
    content.current!.addEventListener("load", measure, true);
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", measure);
      window.removeEventListener("resize", measure);
      content.current?.removeEventListener("load", measure, true);
    };
  }, [enabled]);
  return (
    <div
      ref={frame}
      className={enabled ? "cinematic-viewport" : "game-content"}
    >
      <div
        ref={content}
        className={enabled ? "cinematic-content" : "game-content"}
        style={
          enabled
            ? { transform: `scale(${fit.scale})`, left: fit.left }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}
