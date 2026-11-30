import { NextRequest, NextResponse } from "next/server";

const allowedTypes = new Set([
  "stylesheet-load-error",
  "script-load-error",
  "javascript-error",
  "unhandled-promise-error",
]);

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin || !host) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  try {
    const originUrl = new URL(origin);

    if (originUrl.host !== host) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    const body = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      !allowedTypes.has(body.type) ||
      typeof body.message !== "string" ||
      typeof body.page !== "string"
    ) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const report = {
      type: body.type,
      message: body.message.slice(0, 500),
      page: body.page.slice(0, 200),
      resource:
        typeof body.resource === "string"
          ? body.resource.slice(0, 500)
          : undefined,
      timestamp: new Date().toISOString(),
      userAgent:
        typeof body.userAgent === "string"
          ? body.userAgent.slice(0, 300)
          : "unknown",
    };

    console.error("[CLIENT_ERROR_REPORT]", JSON.stringify(report));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
