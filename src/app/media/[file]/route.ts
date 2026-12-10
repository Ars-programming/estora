import { getActor, isReady } from "@/server/access";
import { isPublicPhoto } from "@/server/properties";
import { readImage } from "@/server/storage";

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/** Serves uploaded photographs. Those of drafts and archived homes are for the team only. */
export async function GET(_request: Request, { params }: RouteContext<"/media/[file]">) {
  const { file } = await params;
  const isPublic = await isPublicPhoto(`/media/${file.replace(/-\d+\.webp$/, "")}`);
  if (!isPublic && !isReady(await getActor())) return notFound();
  const image = await readImage(file);
  if (!image) return notFound();
  return new Response(image, { headers: { "Content-Type": "image/webp", "Cache-Control": isPublic ? "public, max-age=3600, s-maxage=3600" : "private, no-store" } });
}
