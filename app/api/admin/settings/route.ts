import { z } from "zod";
import { failure, handle, json, mutation } from "@/lib/server/http";
import { isOwner } from "@/lib/server/owner";
import { settings, testConnection } from "@/lib/server/settings";

const check = z.object({ id: z.enum(["app", "mongodb", "x", "stripe"]) }).strict();

export function GET() {
  return handle(async () => {
    if (!(await isOwner())) return failure(401, "Owner access required.");
    return json({ services: settings() });
  });
}

export function POST(request: Request) {
  return mutation(request, async body => {
    if (!(await isOwner())) return failure(401, "Owner access required.");
    const input = check.safeParse(body);
    if (!input.success) return failure(400, "Unsupported connection test.");
    return json(await testConnection(input.data.id));
  });
}
