/** URL du backend utilisée uniquement par les Server Components. Ne pas exposer cette variable au navigateur. */
export const SERVER_API_URL = (
  process.env.SOLIMA_BACKEND_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://127.0.0.1:8000/api"
).replace(/\/$/, "");
