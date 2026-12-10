import { NextResponse } from "next/server";


const countFields = [
  "Administrative",
  "Informational",
  "ProductRelated",
];

const idFields = [
  "OperatingSystems",
  "Browser",
  "Region",
  "TrafficType",
];

const durationFields = [
  "Administrative_Duration",
  "Informational_Duration",
  "ProductRelated_Duration",
];

const months = [
  "Feb", "Mar", "May", "June", "Jul",
  "Aug", "Sep", "Oct", "Nov", "Dec",
];

const visitorTypes = [
  "Returning_Visitor",
  "New_Visitor",
  "Other",
];

const expectedFields = new Set([
  ...countFields,
  ...idFields,
  ...durationFields,
  "SpecialDay",
  "Month",
  "VisitorType",
  "Weekend",
]);

function isValidSession(
  value: unknown
): value is Record<string, unknown> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const session = value as Record<string, unknown>;
  const keys = Object.keys(session);

  if (
    keys.length !== expectedFields.size ||
    !keys.every((key) => expectedFields.has(key))
  ) {
    return false;
  }

  for (const field of countFields) {
    const number = session[field];
    if (
      typeof number !== "number" ||
      !Number.isSafeInteger(number) ||
      number < 0
    ) {
      return false;
    }
  }

  for (const field of idFields) {
    const number = session[field];
    if (
      typeof number !== "number" ||
      !Number.isSafeInteger(number) ||
      number < 1
    ) {
      return false;
    }
  }

  for (const field of durationFields) {
    const number = session[field];
    if (
      typeof number !== "number" ||
      !Number.isFinite(number) ||
      number < 0
    ) {
      return false;
    }
  }

  if (
    typeof session.SpecialDay !== "number" ||
    !Number.isFinite(session.SpecialDay) ||
    session.SpecialDay < 0 ||
    session.SpecialDay > 1
  ) {
    return false;
  }

  return (
    typeof session.Month === "string" &&
    months.includes(session.Month) &&
    typeof session.VisitorType === "string" &&
    visitorTypes.includes(session.VisitorType) &&
    typeof session.Weekend === "boolean"
  );
}

export async function POST(request: Request) {
  // Keep public deployments disabled until
  // frontend user authentication and rate
  // limiting have been implemented.
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Public analysis is not enabled yet." },
      { status: 403 }
    );
  }

  const backendUrl = process.env.NATTOGUARD_API_URL;
  const apiKey = process.env.NATTOGUARD_API_KEY;

  if (!backendUrl || !apiKey) {
    return NextResponse.json(
      { error: "Backend connection is not configured." },
      { status: 503 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.toLowerCase().startsWith("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 415 }
    );
  }

  const contentLength = Number(
    request.headers.get("content-length") ?? 0
  );

  if (contentLength > 8192) {
    return NextResponse.json(
      { error: "Request is too large." },
      { status: 413 }
    );
  }

  let session: unknown;

  try {
    const body = await request.text();

    if (new TextEncoder().encode(body).length > 8192) {
      return NextResponse.json(
        { error: "Request is too large." },
        { status: 413 }
      );
    }

    session = JSON.parse(body);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request." },
      { status: 400 }
    );
  }

  if (!isValidSession(session)) {
    return NextResponse.json(
      { error: "Invalid customer session data." },
      { status: 422 }
    );
  }

  try {
    const response = await fetch(
      `${backendUrl.replace(/\/$/, "")}/analyze`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
        },
        body: JSON.stringify(session),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Backend analysis failed." },
        { status: response.status === 422 ? 422 : 502 }
      );
    }

    const result = await response.json();

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "AI backend is currently unavailable." },
      { status: 502 }
    );
  }
}