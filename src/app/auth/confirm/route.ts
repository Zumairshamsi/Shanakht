import { type NextRequest } from "next/server";
import { completeAuth } from "@/lib/supabase/complete-auth";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  return completeAuth(request, {
    tokenHash: searchParams.get("token_hash"),
    type: searchParams.get("type"),
    code: searchParams.get("code"),
    next: searchParams.get("next"),
  });
}
