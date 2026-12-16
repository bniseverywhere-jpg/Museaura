import { timingSafeEqual } from "node:crypto";
import { readAll } from "@/lib/store";

// Admin read-only API: POST { password } returns the sign-ups and feedback.
// shortcut: one shared password from MUSEAURA_ADMIN_PASSWORD and no per-user accounts, add real auth before several people use it.
export async function POST(request: Request) {
  // MUSEAURA_ADMIN_PASSWORD is the name the earlier deployment already uses; ADMIN_PASSWORD works for local .env.local
  const expected = process.env.MUSEAURA_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD ?? "";
  if (expected.length < 12) return Response.json({ error: "Admin is off: set MUSEAURA_ADMIN_PASSWORD (12+ characters)." }, { status: 503 });
  const body = await request.json().catch(() => null);
  const given = typeof body?.password === "string" ? body.password : "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down guessing
    return Response.json({ error: "Wrong password." }, { status: 401 });
  }
  const [signups, feedback] = await Promise.all([readAll("early-access"), readAll("feedback")]);
  return Response.json({ signups, feedback });
}
