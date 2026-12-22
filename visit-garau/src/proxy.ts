import { NextResponse, type NextRequest } from "next/server";
import { corsHeaders } from "@/lib/cors";

export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: corsHeaders(origin, true) });
  }
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(corsHeaders(origin, false))) response.headers.set(key, value);
  return response;
}

export const config = { matcher: "/api/:path*" };
