"use client";

import { useEffect } from "react";

const forms = new Set<symbol>();

/** Is anything on this page typed but not saved? */
export const hasUnsaved = () => forms.size > 0;

const QUESTION = "You have unsaved changes. Leave without saving?";

/** While `unsaved`, asks before the visitor leaves by closing, reloading or following a link. */
export function useUnsavedWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    const id = Symbol();
    forms.add(id);
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) return;
      // Only the first of several forms asks.
      if ([...forms][0] !== id || window.confirm(QUESTION)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      forms.delete(id);
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved]);
}
