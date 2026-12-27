import { hasPremium } from "@/lib/server/db";
import { failure, handle, json } from "@/lib/server/http";
import { currentUser } from "@/lib/server/session";

// Keep these ordered selections out of the public offer directory and client bundle.
const lists = [
  {
    id: "first-prototype",
    title: "From brief to working prototype",
    description: "Draft a product spec in Claude, build with Copilot, then test a small data-backed app with MongoDB and Cloudflare before committing to a larger stack.",
    ids: ["claude", "github-copilot", "mongodb", "cloudflare"],
  },
  {
    id: "model-evaluation",
    title: "Choose a model for your product",
    description: "Run ten synthetic prompts through each assistant. Score accuracy and latency, then compare the strongest result against an open model on Hugging Face.",
    ids: ["chatgpt", "gemini", "grok", "claude", "hugging-face"],
  },
  {
    id: "voice-demo",
    title: "Plan a narrated demo",
    description: "Draft a 60-second script, audition narration and plan a landing page. ElevenLabs Free is noncommercial only: check licensing and attribution before publishing.",
    ids: ["chatgpt", "elevenlabs", "cloudflare"],
  },
  {
    id: "cloud-runway",
    title: "Compare startup cloud programs",
    description: "Shortlist the provider that already runs your workloads. Compare eligibility, covered services and expiry dates before migrating for a headline credit amount.",
    ids: ["aws-activate", "google-cloud", "microsoft-startups"],
  },
];

export function GET() {
  return handle(async () => {
    const user = await currentUser();
    if (!user || !(await hasPremium(user.id))) return failure(403, "Premium access required.");
    return json({ lists });
  });
}
