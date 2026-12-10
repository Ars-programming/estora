import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FavoriteButton } from "@/components/property/favorite-button";
import { FAVORITES_STORAGE_KEY, MAX_FAVORITES, addFavorite, isValidSlug, parseFavorites, removeFavorite, toggleFavorite } from "@/lib/favorites-core";
import { favoritesStore, useFavorites } from "@/lib/favorites-store";

const stored = () => JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "null");

describe("favorites core", () => {
  it("adds newest first, without duplicates or mutation", () => {
    const list = Object.freeze(["a"]);
    expect(addFavorite(list, "b")).toEqual(["b", "a"]);
    expect(addFavorite(list, "a")).toEqual(["a"]);
    expect(list).toEqual(["a"]);
  });

  it("removes and toggles", () => {
    expect(removeFavorite(["a", "b"], "a")).toEqual(["b"]);
    expect(toggleFavorite(["a"], "a")).toEqual([]);
    expect(toggleFavorite([], "a")).toEqual(["a"]);
  });

  it("rejects invalid slugs", () => {
    for (const bad of ["", "Upper", "../x", "<script>", "a--b", "a".repeat(121), 5, null]) expect(isValidSlug(bad)).toBe(false);
    expect(addFavorite([], "<script>")).toEqual([]);
  });

  it.each([null, "", "not json", "{}", "42", "null"])("falls back to empty for %s", (raw) => {
    expect(parseFavorites(raw)).toEqual([]);
  });

  it("sanitizes stored data and caps its size", () => {
    expect(parseFavorites('["a","a",5,"../x","b"]')).toEqual(["a", "b"]);
    expect(parseFavorites(JSON.stringify(Array.from({ length: 150 }, (_, i) => `p-${i}`)))).toHaveLength(MAX_FAVORITES);
  });
});

describe("favorites store", () => {
  it("persists to localStorage and reads it back after a reload", () => {
    favoritesStore.add("villa-a");
    favoritesStore.add("villa-b");
    expect(stored()).toEqual(["villa-b", "villa-a"]);
    favoritesStore.reset();
    const { result } = renderHook(() => useFavorites());
    expect(result.current.favorites).toEqual(["villa-b", "villa-a"]);
    expect(result.current.isFavorite("villa-a")).toBe(true);
  });

  it("updates subscribers on remove and clear", () => {
    const { result } = renderHook(() => useFavorites());
    act(() => { favoritesStore.add("a"); favoritesStore.add("b"); });
    act(() => favoritesStore.remove("a"));
    expect(result.current.favorites).toEqual(["b"]);
    act(() => favoritesStore.clear());
    expect(result.current.favorites).toEqual([]);
    expect(stored()).toEqual([]);
  });

  it("follows changes made in another tab", () => {
    const { result } = renderHook(() => useFavorites());
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, '["other-tab"]');
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: FAVORITES_STORAGE_KEY })); });
    expect(result.current.favorites).toEqual(["other-tab"]);
  });

  it("keeps working when storage is unavailable", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(() => favoritesStore.add("a")).not.toThrow();
    spy.mockRestore();
  });

  it("renders an empty list on the server even when favorites exist", () => {
    favoritesStore.add("villa-a");
    const Probe = () => <p>{useFavorites().favorites.length}</p>;
    expect(renderToString(<Probe />)).toBe("<p>0</p>");
  });
});

describe("FavoriteButton", () => {
  it("toggles its pressed state, label and storage", async () => {
    const user = userEvent.setup();
    render(<FavoriteButton slug="villa-a" name="Villa A" />);
    const button = screen.getByRole("button", { name: "Save Villa A to favorites" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAccessibleName("Remove Villa A from favorites");
    expect(stored()).toEqual(["villa-a"]);
    await user.click(button);
    expect(stored()).toEqual([]);
  });
});
