"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type ScrollMetrics = {
  scrollable: boolean;
  thumbWidth: number;
  thumbLeft: number;
};

type DragState = {
  startX: number;
  startScrollLeft: number;
  trackWidth: number;
  thumbWidth: number;
};

export function HorizontalScrollArea({
  children,
  ariaLabel,
  className,
  contentClassName,
}: {
  children: React.ReactNode;
  ariaLabel: string;
  className?: string;
  contentClassName?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [metrics, setMetrics] = useState<ScrollMetrics>({
    scrollable: false,
    thumbWidth: 100,
    thumbLeft: 0,
  });

  const measure = useCallback(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const { clientWidth, scrollWidth, scrollLeft } = scrollEl;
    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll <= 1) {
      setMetrics({ scrollable: false, thumbWidth: 100, thumbLeft: 0 });
      return;
    }

    const thumbWidth = Math.min(100, Math.max((clientWidth / scrollWidth) * 100, 10));
    const thumbLeft = (scrollLeft / maxScroll) * (100 - thumbWidth);
    setMetrics({ scrollable: true, thumbWidth, thumbLeft });
  }, []);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    const contentEl = contentRef.current;
    if (!scrollEl || !contentEl) return;

    let frame = 0;
    const scheduleMeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    scheduleMeasure();
    scrollEl.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure);

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleMeasure) : null;
    observer?.observe(scrollEl);
    observer?.observe(contentEl);

    return () => {
      cancelAnimationFrame(frame);
      scrollEl.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
      observer?.disconnect();
    };
  }, [measure]);

  function handleThumbPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const scrollEl = scrollRef.current;
    const trackEl = trackRef.current;
    if (!scrollEl || !trackEl) return;

    event.preventDefault();
    const trackRect = trackEl.getBoundingClientRect();
    const thumbWidthPx = (metrics.thumbWidth / 100) * trackRect.width;
    dragRef.current = {
      startX: event.clientX,
      startScrollLeft: scrollEl.scrollLeft,
      trackWidth: trackRect.width,
      thumbWidth: thumbWidthPx,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleThumbPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const scrollEl = scrollRef.current;
    if (!drag || !scrollEl) return;

    const maxScroll = scrollEl.scrollWidth - scrollEl.clientWidth;
    const travel = drag.trackWidth - drag.thumbWidth;
    if (maxScroll <= 0 || travel <= 0) return;

    const delta = event.clientX - drag.startX;
    scrollEl.scrollLeft = drag.startScrollLeft + (delta / travel) * maxScroll;
  }

  function handleThumbPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function handleTrackPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    const scrollEl = scrollRef.current;
    const trackEl = trackRef.current;
    if (!scrollEl || !trackEl) return;

    const rect = trackEl.getBoundingClientRect();
    const thumbWidthPx = (metrics.thumbWidth / 100) * rect.width;
    const travel = rect.width - thumbWidthPx;
    const maxScroll = scrollEl.scrollWidth - scrollEl.clientWidth;
    if (travel <= 0 || maxScroll <= 0) return;

    const thumbLeft = Math.min(
      Math.max(0, event.clientX - rect.left - thumbWidthPx / 2),
      travel,
    );
    scrollEl.scrollLeft = (thumbLeft / travel) * maxScroll;
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const step = Math.max(280, Math.round(scrollEl.clientWidth * 0.8));
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollEl.scrollBy({ left: step, behavior: "smooth" });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollEl.scrollBy({ left: -step, behavior: "smooth" });
    } else if (event.key === "Home") {
      event.preventDefault();
      scrollEl.scrollTo({ left: 0, behavior: "smooth" });
    } else if (event.key === "End") {
      event.preventDefault();
      scrollEl.scrollTo({ left: scrollEl.scrollWidth, behavior: "smooth" });
    }
  }

  return (
    <div className={className}>
      <div
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label={ariaLabel}
        data-slot="horizontal-scroll-viewport"
        onKeyDown={handleKeyDown}
        className="overflow-x-auto overscroll-x-contain rounded-[16px] outline-none [scrollbar-width:none] [-ms-overflow-style:none] focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-scrollbar]:hidden"
      >
        <div ref={contentRef} className={cn("w-max min-w-full", contentClassName)}>
          {children}
        </div>
      </div>

      <div
        ref={trackRef}
        aria-hidden="true"
        data-slot="horizontal-scrollbar"
        onPointerDown={handleTrackPointerDown}
        className={cn(
          "relative mt-4 h-2.5 w-full cursor-pointer touch-none rounded-full bg-muted transition-opacity",
          !metrics.scrollable && "invisible",
        )}
      >
        <div
          role="presentation"
          data-slot="horizontal-scrollbar-thumb"
          onPointerDown={handleThumbPointerDown}
          onPointerMove={handleThumbPointerMove}
          onPointerUp={handleThumbPointerUp}
          onPointerCancel={handleThumbPointerUp}
          className="absolute top-0 h-full touch-none rounded-full bg-muted-foreground/35 transition-colors hover:bg-muted-foreground/55 active:bg-muted-foreground/60"
          style={{
            width: `${metrics.thumbWidth}%`,
            left: `${metrics.thumbLeft}%`,
          }}
        />
      </div>
    </div>
  );
}
