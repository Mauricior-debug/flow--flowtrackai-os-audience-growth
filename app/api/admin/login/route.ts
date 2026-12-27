import { mutation } from "@/lib/server/http";
import { login } from "@/lib/server/owner";

export function POST(request: Request) {
  return mutation(request, login);
}
