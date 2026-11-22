// Uptime monitor / deploy smoke test ke liye. Koi secret ya config detail zahir nahi karta.

export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
