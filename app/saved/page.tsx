import { SavedList } from "@/components/saved";

export const metadata = { title: "Saved perks", description: "Revisit and share your shortlist of startup perks." };

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ids?: string}> }) {
  const { ids } = await searchParams;
  return <div className="wrap page">
    <SavedList shared={typeof ids === "string" ? ids.split(",") : undefined}/>
  </div>;
}
