import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { getPropertySummaries } from "@/lib/properties";
import { getProperties } from "@/server/properties";
import { PageIntro } from "@/components/ui/page-intro";
import { FavoritesView } from "@/components/favorites/favorites-view";

const description = "Residences you have saved from the ESTORA demonstration collection, stored privately in your browser.";

export const metadata: Metadata = pageMetadata({
  title: "Saved Residences",
  description,
  path: "/favorites",
  // Personal, browser-specific list: not useful in search results.
  index: false,
});

export default async function FavoritesPage() {
  return (
    <>
      <PageIntro
        compact
        eyebrow="Favorites"
        title={
          <>
            Your saved <em className="italic">residences</em>
          </>
        }
        description="A private shortlist, kept only in this browser. No account is needed and nothing is sent to a server."
      />
      <FavoritesView properties={getPropertySummaries(await getProperties())} />
    </>
  );
}
