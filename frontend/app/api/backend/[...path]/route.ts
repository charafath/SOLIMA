import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL = (
  process.env.SOLIMA_BACKEND_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://127.0.0.1:8000/api"
).replace(/\/$/, "");
const SESSION_COOKIE = "solima_session";

async function proxy(request: NextRequest, context: { params: { path: string[] } }) {
  if (!["GET", "HEAD"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin !== request.nextUrl.origin) {
      return NextResponse.json({ message: "Origine de requête non autorisée." }, { status: 403 });
    }
  }
  const path = (context.params.path ?? []).join("/");
  const isLogin = path === "auth/login" && request.method === "POST";
  const isLogout = path === "auth/logout" && request.method === "POST";
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const headers = new Headers({ Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();
  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${BACKEND_API_URL}/${path}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "API SOLIMA indisponible. Vérifiez la configuration du serveur." }, { status: 503 });
  }

  const responseHeaders = new Headers();
  const backendContentType = backendResponse.headers.get("content-type");
  if (backendContentType) responseHeaders.set("Content-Type", backendContentType);
  const disposition = backendResponse.headers.get("content-disposition");
  if (disposition) responseHeaders.set("Content-Disposition", disposition);

  let response: NextResponse;
  if (isLogin && backendResponse.ok) {
    const payload = await backendResponse.json();
    response = NextResponse.json({ user: payload.user }, { status: backendResponse.status });
    response.cookies.set(SESSION_COOKIE, payload.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
  } else {
    const data = await backendResponse.arrayBuffer();
    response = new NextResponse(data, { status: backendResponse.status, headers: responseHeaders });
  }

  if (isLogout) response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
