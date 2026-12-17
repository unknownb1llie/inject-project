import { ListingCard } from "@/components/catalog/ListingCard";
import { connection } from "next/server";
import { cachedAgentIndex, cachedLatest, cachedSkinIndex } from "@/server/catalog/cached";

export async function LatestDrops() {
  // Catalog data is request-time: it changes every few minutes and the build has no database.
  await connection();
  const [latest, skinIndex, agentIndex] = await Promise.all([cachedLatest(8), cachedSkinIndex(), cachedAgentIndex()]);
  if (latest.length === 0) {
    return <p className="card p-10 text-center text-mute">O estoque está sendo atualizado. Volte em alguns minutos.</p>;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {latest.map((listing) => (
        <ListingCard key={listing.itemId} listing={listing} skinIndex={skinIndex} agentIndex={agentIndex} />
      ))}
    </div>
  );
}
