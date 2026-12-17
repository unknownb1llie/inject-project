import { ListingCard } from "@/components/catalog/ListingCard";
import { cachedLatest, cachedSkinIndex } from "@/server/catalog/cached";

export async function LatestDrops() {
  const [latest, skinIndex] = await Promise.all([cachedLatest(8), cachedSkinIndex()]);
  if (latest.length === 0) {
    return <p className="card p-10 text-center text-mute">O estoque está sendo atualizado. Volte em alguns minutos.</p>;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {latest.map((listing) => (
        <ListingCard key={listing.itemId} listing={listing} skinIndex={skinIndex} />
      ))}
    </div>
  );
}
