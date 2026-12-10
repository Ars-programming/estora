"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import type { Result } from "./ui";

const UNREACHABLE: Result = { ok: false, message: "That did not work. Check your connection and try again; if it keeps happening, reload the page." };

/** Next.js signals redirects by throwing; they must be left alone. */
const isNavigation = (error: unknown) => typeof error === "object" && error !== null && "digest" in error && String(error.digest).startsWith("NEXT_");

/** Runs a server action, with a pending state and a result to show. */
export function useAction<Args extends unknown[]>(action: (...args: Args) => Promise<Result>) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<Result | null>(null);

  const run = (...args: Args) =>
    start(async () => {
      try {
        setResult(await action(...args));
      } catch (error) {
        if (isNavigation(error)) throw error;
        setResult(UNREACHABLE);
      }
    });

  return { pending, result, run };
}

/** For a <form>: sends its fields, and keeps what was typed if something is wrong. */
export function useFormAction(action: (data: FormData) => Promise<Result>) {
  const { run, ...state } = useAction(action);
  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(new FormData(event.currentTarget));
  };
  return { ...state, onSubmit };
}
