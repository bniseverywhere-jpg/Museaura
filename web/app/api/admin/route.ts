import { timingSafeEqual } from "node:crypto";
import { readAll } from "@/lib/store";

// Admin read-only API: POST { password } returns the sign-ups and feedback.
// shortcut: one shared password from ADMIN_PASSWORD and no per-user accounts, add real auth before several people use it.
export async function POST(request: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return Response.json({ error: "Admin is not configured." }, { status: 503 });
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
