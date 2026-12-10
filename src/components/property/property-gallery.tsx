"use client";

import { AnimatePresence, m } from "motion/react";
import { ChevronLeft, ChevronRight, Grid2x2, X } from "lucide-react";
import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { PropertyImage as PropertyImageType } from "@/lib/types";
import { useModalDialog } from "@/lib/use-modal-dialog";
import { cn } from "@/lib/cn";
import { PropertyImage } from "@/components/ui/property-image";

const EASE = [0.22, 1, 0.36, 1] as const;

export function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

export function PropertyGallery({ images, name }: { images: readonly PropertyImageType[]; name: string }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [slide, setSlide] = useState(0);
  const trackRef = useRef<HTMLUListElement>(null);
  const pointerStart = useRef<number | null>(null);
  const count = images.length;

  const dialog = useModalDialog(open, () => setOpen(false));

  const openAt = (i: number) => {
    setDirection(1);
    setIndex(i);
    setOpen(true);
  };

  const go = useCallback(
    (delta: number) => {
      setDirection(delta);
      setIndex((current) => wrapIndex(current + delta, count));
    },
    [count],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    pointerStart.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (pointerStart.current === null) return;
    const delta = event.clientX - pointerStart.current;
    pointerStart.current = null;
    if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1);
  };

  const scrollTrack = (delta: number) => {
    const track = trackRef.current;
    if (!track) return;
    const next = wrapIndex(slide + delta, count);
    track.scrollTo({ left: next * track.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const secondary = images.slice(1, 5);

  return (
    <div data-testid="property-gallery">
      {/* Mobile: swipeable carousel */}
      <div className="relative md:hidden">
        <ul
          ref={trackRef}
          aria-label={`${name} photographs`}
          onScroll={(event) => {
            const el = event.currentTarget;
            setSlide(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="scrollbar-none flex snap-x snap-mandatory overflow-x-auto"
        >
          {images.map((image, i) => (
            <li key={`${image.src}-${i}`} className="relative aspect-[4/3] w-full shrink-0 snap-center bg-stone-soft">
              <button type="button" onClick={() => openAt(i)} className="absolute inset-0" aria-label={`Open photo ${i + 1} of ${count} in full screen`}>
                <PropertyImage src={image.src} alt={image.alt} fill priority={i === 0} sizes="(min-width: 768px) 1px, 100vw" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between p-4">
          <span className="bg-ink/75 px-3 py-1.5 text-caption tracking-[0.12em] text-ivory" aria-live="polite">
            {Math.min(slide + 1, count)} / {count}
          </span>
          <span className="pointer-events-auto flex gap-2">
            <button type="button" onClick={() => scrollTrack(-1)} aria-label="Previous photo" className="inline-flex size-11 items-center justify-center bg-ivory/90 text-ink">
              <ChevronLeft aria-hidden="true" strokeWidth={1.4} className="size-5" />
            </button>
            <button type="button" onClick={() => scrollTrack(1)} aria-label="Next photo" className="inline-flex size-11 items-center justify-center bg-ivory/90 text-ink">
              <ChevronRight aria-hidden="true" strokeWidth={1.4} className="size-5" />
            </button>
          </span>
        </div>
      </div>

      {/* Tablet & desktop: editorial mosaic */}
      <div className="relative hidden h-[27rem] grid-cols-4 grid-rows-2 gap-2 md:grid lg:h-[min(72vh,44rem)] lg:gap-3">
        <button
          type="button"
          onClick={() => openAt(0)}
          className={cn("group relative row-span-2 overflow-hidden bg-stone-soft", secondary.length === 0 ? "col-span-4" : "col-span-2")}
          aria-label={`Open photo 1 of ${count} in full screen`}
        >
          <PropertyImage
            src={images[0].src}
            alt={images[0].alt}
            fill
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-premium)] group-hover:scale-[1.03]"
          />
        </button>
        {secondary.map((image, i) => (
          <button
            key={`${image.src}-${i}`}
            type="button"
            onClick={() => openAt(i + 1)}
            className={cn("group relative overflow-hidden bg-stone-soft", secondary.length === 1 && "col-span-2 row-span-2", secondary.length === 2 && "col-span-2", secondary.length === 3 && i === 2 && "col-span-2")}
            aria-label={`Open photo ${i + 2} of ${count} in full screen`}
          >
            <PropertyImage
              src={image.src}
              alt={image.alt}
              fill
              sizes={secondary.length <= 2 ? "50vw" : "25vw"}
              className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-premium)] group-hover:scale-[1.04]"
            />
          </button>
        ))}
        <button
          type="button"
          onClick={() => openAt(0)}
          className="absolute bottom-5 right-5 inline-flex min-h-11 items-center gap-2 bg-ivory px-4 text-label font-semibold uppercase tracking-[0.16em] text-ink shadow-sm transition-colors hover:bg-paper"
        >
          <Grid2x2 aria-hidden="true" strokeWidth={1.4} className="size-4" />
          View all {count} photos
        </button>
      </div>

      {/* Lightbox */}
      <dialog
        {...dialog}
        aria-label={`${name} photo gallery`}
        onKeyDown={onKeyDown}
        className="dialog-fade fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-ink p-0 text-ivory"
        data-on-dark=""
        data-testid="lightbox"
      >
        {open ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-4 py-3 sm:px-8">
              <p className="text-small tracking-[0.14em] text-ivory/75" aria-live="polite" data-testid="lightbox-counter">
                {index + 1} / {count}
              </p>
              <p className="hidden max-w-[50%] truncate font-serif text-lg sm:block">{name}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close gallery"
                className="inline-flex size-11 items-center justify-center text-ivory hover:text-stone"
                autoFocus
              >
                <X aria-hidden="true" strokeWidth={1.4} className="size-6" />
              </button>
            </div>

            <div className="relative flex-1 touch-pan-y select-none overflow-hidden" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
              <AnimatePresence initial={false} custom={direction} mode="popLayout">
                <m.figure
                  key={index}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -60 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="absolute inset-0 m-0 px-2 sm:px-20"
                >
                  <div className="relative h-full w-full">
                    <PropertyImage src={images[index].src} alt={images[index].alt} fill sizes="100vw" className="object-contain" />
                  </div>
                  <figcaption className="sr-only">{images[index].alt}</figcaption>
                </m.figure>
              </AnimatePresence>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 z-10 inline-flex size-12 -translate-y-1/2 items-center justify-center bg-black/40 text-ivory transition-colors hover:bg-black/70 sm:left-6"
              >
                <ChevronLeft aria-hidden="true" strokeWidth={1.3} className="size-6" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 z-10 inline-flex size-12 -translate-y-1/2 items-center justify-center bg-black/40 text-ivory transition-colors hover:bg-black/70 sm:right-6"
              >
                <ChevronRight aria-hidden="true" strokeWidth={1.3} className="size-6" />
              </button>
            </div>

            <div className="px-4 pb-4 pt-3 sm:px-8">
              <p className="mb-3 text-center text-small text-ivory/70">{images[index].alt}</p>
              <ul className="scrollbar-none flex justify-start gap-2 overflow-x-auto sm:justify-center" aria-label="Choose a photo">
                {images.map((image, i) => (
                  <li key={`${image.src}-thumb-${i}`} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setDirection(i > index ? 1 : -1);
                        setIndex(i);
                      }}
                      aria-label={`Show photo ${i + 1}`}
                      aria-current={i === index ? "true" : undefined}
                      className={cn(
                        "relative block h-14 w-20 overflow-hidden transition-opacity sm:h-16 sm:w-24",
                        i === index ? "opacity-100 ring-1 ring-inset ring-ivory" : "opacity-50 hover:opacity-90",
                      )}
                    >
                      <PropertyImage src={image.src} alt="" fill sizes="96px" className="object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
