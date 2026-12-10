"use client";

import { useSyncExternalStore } from "react";

const utc = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const subscribe = () => () => {};

/** A moment in the reader's own time. The server cannot know that, so it sends UTC first. */
export function When({ at }: { at: Date }) {
  const text = useSyncExternalStore(
    subscribe,
    () => new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(at),
    () => `${utc.format(at)} UTC`,
  );
  return <time dateTime={at.toISOString()}>{text}</time>;
}
