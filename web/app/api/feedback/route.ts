import { store } from "@/lib/store";

const TOPICS = ["Texture", "Ingredients", "Routine", "Packaging", "Something else"];

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const topic = typeof body?.topic === "string" ? body.topic : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!TOPICS.includes(topic) || message.length < 3 || message.length > 1000) {
    return Response.json({ error: "Please add a short message." }, { status: 400 });
  }
  await store("feedback", { topic, message });
  return Response.json({ ok: true });
}
