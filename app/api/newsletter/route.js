import { NextResponse } from "next/server";

const DEFAULT_PUBLICATION_ID = "pub_1b96136f-7321-40b4-94a7-c64dcfb30b39";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;
const REQUEST_TIMEOUT_MS = 10_000;

export async function POST(request) {
  const apiKey = process.env.BEEHIIV_API_KEY?.trim();
  const publicationId =
    process.env.BEEHIIV_PUBLICATION_ID?.trim() || DEFAULT_PUBLICATION_ID;

  if (!apiKey) {
    console.error("BEEHIIV_API_KEY is not configured.");
    return NextResponse.json(
      {
        ok: false,
        error: "Newsletter signup is temporarily unavailable.",
      },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (
    !email ||
    email.length > MAX_EMAIL_LENGTH ||
    !EMAIL_PATTERN.test(email)
  ) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const endpoint = `https://api.beehiiv.com/v2/publications/${encodeURIComponent(
    publicationId
  )}/subscriptions`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email,
        reactivate_existing: true,
        send_welcome_email: true,
        utm_source: "githunt",
        utm_medium: "website",
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    const isTimeout =
      err?.name === "TimeoutError" || err?.name === "AbortError";
    console.error("beehiiv subscription request failed:", err);
    return NextResponse.json(
      {
        ok: false,
        error: isTimeout
          ? "The newsletter service timed out. Please try again."
          : "Could not reach the newsletter service. Please try again.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 429) {
      return NextResponse.json(
        {
          ok: false,
          error: "Too many signup attempts. Please try again in a moment.",
        },
        { status: 429 }
      );
    }

    if (response.status === 400 || response.status === 422) {
      return NextResponse.json(
        {
          ok: false,
          error: "Please check your email address and try again.",
        },
        { status: 400 }
      );
    }

    console.error("beehiiv API error:", response.status);
    return NextResponse.json(
      {
        ok: false,
        error: "Could not complete your subscription. Please try again.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    email,
    status: payload?.data?.status || "active",
  });
}
