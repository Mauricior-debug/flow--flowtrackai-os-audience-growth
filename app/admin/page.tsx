import { isOwner } from "@/lib/server/owner";
import { settings } from "@/lib/server/settings";
import {vaultReady} from "@/lib/server/vault";
import { OwnerLogin, Wizard } from "@/components/admin";

export const metadata = { title: "Owner settings", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Admin() {
  const authenticated = await isOwner();
  return <div className="wrap page">
    <section className="intro">
      <div className="eyebrow">LaunchPerks · Owner only</div>
      <h1>{authenticated ? "Setup & settings" : "Owner sign-in"}</h1>
    </section>
    {authenticated ? <Wizard initial={settings()} editable={vaultReady()}/> : <OwnerLogin/>}
  </div>;
}
