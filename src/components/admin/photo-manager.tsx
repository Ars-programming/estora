"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { savePhotos } from "@/app/admin/(panel)/properties/actions";
import { Button } from "@/components/ui/button";
import { PropertyImage } from "@/components/ui/property-image";
import { cn } from "@/lib/cn";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { useUnsavedWarning } from "@/lib/unsaved";
import { ConfirmButton } from "./confirm-button";
import { Panel, ResultNote, Tag } from "./ui";
import { useAction } from "./use-action";

export interface Photo {
  id: string;
  src: string;
  alt: string;
}

const pair = ({ id, alt }: Photo) => ({ id, alt });

const iconButton = "inline-flex size-11 items-center justify-center border border-stone hover:border-ink disabled:opacity-30";

export function PhotoManager({ propertyId, initial }: { propertyId: string; initial: Photo[] }) {
  const uid = useId();
  const [photos, setPhotos] = useState(initial);
  // As the server has them.
  const [saved, setSaved] = useState(initial);
  const [removed, setRemoved] = useState<string[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  useUnsavedWarning(unsaved);
  const uploadInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const { pending, result, run } = useAction(async () => {
    const outcome = await savePhotos(propertyId, removed, photos.map(pair), saved.map(pair));
    if (outcome.ok) {
      setRemoved([]);
      setSaved(photos);
      setUnsaved(false);
    }
    return outcome;
  });

  const edit = (next: Photo[]) => {
    setPhotos(next);
    setUnsaved(true);
  };
  const swap = (a: number, b: number) => {
    const next = [...photos];
    [next[a], next[b]] = [next[b], next[a]];
    edit(next);
  };
  const remove = ({ id }: Photo) => {
    setRemoved([...removed, id]);
    edit(photos.filter((photo) => photo.id !== id));
    // The button that had the focus is gone.
    uploadInput.current?.focus();
  };

  async function upload(files: File[]) {
    if (files.length === 0 || uploading !== null || pending) return;
    const failures: string[] = [];
    for (const [index, file] of files.entries()) {
      setUploading(`Uploading photo ${index + 1} of ${files.length}…`);
      try {
        const body = await shrinkPhoto(file).catch(() => {
          throw new Error("not a photo this browser can read");
        });
        const response = await fetch(`/api/admin/properties/${propertyId}/images`, { method: "POST", body, headers: { "Content-Type": "image/jpeg" } });
        const answer = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(answer.message ?? "the upload failed");
        setPhotos((current) => [...current, answer as Photo]);
        setSaved((current) => [...current, answer as Photo]);
      } catch (error) {
        failures.push(`${file.name}: ${error instanceof Error ? error.message : "the upload failed"}`);
      }
    }
    setUploading(null);
    setProblems(failures);
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    await upload([...(input.files ?? [])]);
    input.value = "";
  }
  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    void upload([...event.dataTransfer.files]);
  }

  return (
    <Panel title="Photos" id={`${uid}-title`}>
      <p className="mb-5 text-copy text-muted">The first photo is the cover. Describe each one for people who cannot see it.</p>
      {photos.length > 0 ? (
        <ol className="divide-y divide-stone border-y border-stone" aria-label="Photos">
          {photos.map((photo, index) => (
            <li key={photo.id} className="flex flex-wrap items-center gap-4 py-4">
              <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden bg-stone-soft">
                <PropertyImage src={photo.src} alt="" fill sizes="112px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1 basis-56">
                <label htmlFor={`${uid}-${photo.id}`} className="mb-2 flex items-center gap-3 text-caption font-semibold">
                  Photo {index + 1} description {index === 0 ? <Tag tone="strong">Cover</Tag> : null}
                  {/, photo \d+$/.test(photo.alt) ? <Tag tone="warn">Please describe</Tag> : null}
                </label>
                <input
                  id={`${uid}-${photo.id}`}
                  value={photo.alt}
                  maxLength={200}
                  onChange={(event) => edit(photos.map((item) => (item.id === photo.id ? { ...item, alt: event.target.value } : item)))}
                  className="field-input"
                />
              </div>
              <div className="flex gap-2">
                <button type="button" className={iconButton} disabled={index === 0} onClick={() => swap(index, index - 1)} aria-label={`Move photo ${index + 1} up`}>
                  <ArrowUp aria-hidden="true" className="size-4" />
                </button>
                <button type="button" className={iconButton} disabled={index === photos.length - 1} onClick={() => swap(index, index + 1)} aria-label={`Move photo ${index + 1} down`}>
                  <ArrowDown aria-hidden="true" className="size-4" />
                </button>
                <ConfirmButton
                  label="Remove"
                  question={`Remove photo ${index + 1}? It is deleted when you save the photo changes.`}
                  confirmLabel="Remove"
                  action={async () => {
                    remove(photo);
                    return { ok: true };
                  }}
                  trigger={(open) => (
                    <button type="button" className={iconButton} onClick={open} aria-label={`Remove photo ${index + 1}`}>
                      <Trash2 aria-hidden="true" className="size-4" />
                    </button>
                  )}
                />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="border border-dashed border-stone p-8 text-center text-muted">No photos yet.</p>
      )}

      <div
        className={cn("mt-6 flex flex-col gap-3 border border-dashed p-5", dragging ? "border-ink bg-ivory" : "border-stone")}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <label htmlFor={`${uid}-upload`} className="text-label font-semibold uppercase tracking-[0.18em]">
          Add photos
        </label>
        <input ref={uploadInput} id={`${uid}-upload`} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading !== null || pending} onChange={choose} className="field-input file:mr-4 file:border-0 file:bg-ink file:px-4 file:py-2 file:text-ivory" />
        <p role="status" className="text-small text-muted">
          {uploading ?? "JPEG, PNG or WebP, at least 600 pixels wide. Choose them or drop them here; they upload at once."}
        </p>
        {problems.length > 0 ? (
          <ul role="alert" className="text-copy text-danger">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-5">
        <Button disabled={pending || !unsaved || uploading !== null} onClick={() => run()}>
          {pending ? "Saving…" : "Save photo changes"}
        </Button>
        {unsaved && !pending && result?.ok !== false ? <p className="text-copy text-muted">You have unsaved changes.</p> : <ResultNote result={result} />}
      </div>
    </Panel>
  );
}
