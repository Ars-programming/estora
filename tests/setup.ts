import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { favoritesStore } from "@/lib/favorites-store";

afterEach(() => {
  if (typeof window === "undefined") return; // server tests
  cleanup();
  window.localStorage.clear();
  favoritesStore.reset();
});
