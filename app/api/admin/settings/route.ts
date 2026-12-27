import { z } from "zod";
import {storeProviders} from "@/lib/server/vault";
const edit=z.object({values:z.record(z.string(),z.string()),remove:z.array(z.string()).max(7)}).strict();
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
    const update=edit.safeParse(body);
    if(update.success){
      if(!storeProviders(update.data.values,update.data.remove))return failure(400,"Invalid credentials or vault not configured.");
      return json({services:settings()});
    }
    const input = check.safeParse(body);
    if (!input.success) return failure(400, "Unsupported connection test.");
    return json(await testConnection(input.data.id));
  });
}
