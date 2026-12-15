import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { SERVER_API_URL } from "@/lib/server-api";

/** Vide le cache des pages publiques après une modification dans l'administration (sinon : mise à jour sous 60 s). */
export async function POST(request: NextRequest) {
  // Le jeton vient du navigateur (Bearer) ou du cookie de session posé par le proxy.
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || request.cookies.get("solima_session")?.value;
  if (!token) return NextResponse.json({ message: "Non authentifié." }, { status: 401 });

  try {
    const me = await fetch(`${SERVER_API_URL}/auth/me`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!me.ok) return NextResponse.json({ message: "Non authentifié." }, { status: 401 });
  } catch {
    return NextResponse.json({ message: "API SOLIMA indisponible." }, { status: 503 });
  }

  revalidatePath("/", "layout");
  return NextResponse.json({ revalidated: true });
}
