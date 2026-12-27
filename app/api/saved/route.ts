import { z } from "zod";
import { offers } from "@/lib/offers";
import { savedIds } from "@/lib/server/db";
import { failure, handle, json, mutation } from "@/lib/server/http";
import { currentUser } from "@/lib/server/session";

const valid = new Set(offers.map(({ id }) => id));
const change = z.object({
  id: z.string().refine(id => valid.has(id)),
  saved: z.boolean(),
}).strict();

export function GET() {
  return handle(async () => {
    const user = await currentUser();
    if (!user) return failure(401, "Sign in to view saved perks.");
    return json({ ids: (await savedIds(user.id)).filter(id => valid.has(id)) });
  });
}

export function PUT(request: Request) {
  return mutation(request, async body => {
    const user = await currentUser();
    if (!user) return failure(401, "Sign in to save perks.");
    const input = change.safeParse(body);
    if (!input.success) return failure(400, "Invalid perk or save action.");
    return json({ ids: (await savedIds(user.id, input.data)).filter(id => valid.has(id)) });
  });
}
