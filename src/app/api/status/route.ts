import { liveAvailable, MODEL } from "@/lib/server/model";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ live: liveAvailable(), model: MODEL });
}
