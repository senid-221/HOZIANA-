import { NextRequest } from "next/server";
import { AUTH_COOKIE, checkPassword } from "@/lib/auth";

export const runtime = "edge";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({ password: "" }));
  const token = await checkPassword(body.password || "");

  if (!token) {
    return Response.json({ error: "Incorrect password." }, { status: 401 });
  }

  const res = Response.json({ ok: true });
  res.headers.set(
    "Set-Cookie",
    `${AUTH_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
  );
  return res;
}
