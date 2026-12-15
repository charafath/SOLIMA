export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  roles: string[];
  /** Compte créé par l'administration : nouveau mot de passe obligatoire avant tout accès. */
  must_change_password?: boolean;
};

const TOKEN_KEY = "solima_auth_token";
const USER_KEY = "solima_auth_user";

/** Événement émis (sur window) dès qu'une requête authentifiée reçoit un 401 : session expirée ou jeton révoqué. */
export const UNAUTHORIZED_EVENT = "solima:unauthorized";

/** Page imposée tant que le mot de passe temporaire n'a pas été remplacé. */
export const PASSWORD_CHANGE_PATH = "/changer-mot-de-passe";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveAuth(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/** Après une modification de contenu : demande au site public de se régénérer tout de suite. Sans effet bloquant si ça échoue. */
export async function refreshPublicSite(): Promise<void> {
  const token = getToken();
  try {
    await fetch("/api/revalidate", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    // le cache expire de lui-même sous 60 s
  }
}

export function hasAnyRole(user: AuthUser | null, roles: string[]): boolean {
  return !!user && user.roles.some((r) => roles.includes(r));
}

/** Erreur API typée : le code HTTP permet à l'interface de réagir (401 = reconnexion, 403 = rôle insuffisant, 422 = formulaire). */
/** Page d'accueil d'un compte après connexion, selon son rôle ; les rôles terrain restent sur /terrain. */
export function dashboardPathForRoles(roles: string[]): string {
  if (roles.includes("administrateur") || roles.includes("Super-Admin")) return "/dashboard/admin";
  if (roles.includes("directeur_general")) return "/dashboard/dg";
  if (roles.includes("tresoriere")) return "/dashboard/tresoriere";
  if (roles.includes("secretaire")) return "/dashboard/secretaire";
  if (roles.includes("partenaire")) return "/dashboard/partenaire";
  return "/terrain";
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
  get isNetwork() {
    return this.status === 0;
  }
}

/** Message lisible pour l'utilisateur, quelle que soit l'erreur reçue. */
export function errorMessage(err: unknown, fallback = "Une erreur est survenue."): string {
  if (err instanceof ApiError) {
    if (err.isUnauthorized) return "Session expirée : veuillez vous reconnecter.";
    if (err.isForbidden) return "Votre rôle ne permet pas cette action.";
    return err.message || fallback;
  }
  return err instanceof Error && err.message ? err.message : fallback;
}

/** Transforme une réponse d'erreur Laravel (message + errors{champ:[...]}) en ApiError. */
async function toApiError(res: Response): Promise<ApiError> {
  let message = `Erreur serveur (${res.status})`;
  let errors: Record<string, string[]> | undefined;
  try {
    const body = await res.json();
    if (body?.errors && typeof body.errors === "object") {
      errors = body.errors as Record<string, string[]>;
      const first = Object.values(errors)[0]?.[0];
      if (first) message = first;
    } else if (body?.message) {
      message = body.message;
    }
  } catch {
    // corps non JSON : on garde le message par défaut
  }
  return new ApiError(res.status, message, errors);
}

/**
 * Appel API unique du frontend.
 * - ajoute le jeton Bearer s'il existe ;
 * - lève une ApiError typée (jamais d'échec silencieux) ;
 * - sur 401 avec jeton : efface la session locale et émet UNAUTHORIZED_EVENT (les pages protégées redirigent vers /login).
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (!(init.body instanceof FormData) && init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Serveur injoignable : vérifiez votre connexion.");
  }

  if (!res.ok) {
    const err = await toApiError(res);
    // 423 : mot de passe temporaire à remplacer (l'API refuse tout le reste).
    if (res.status === 423 && typeof window !== "undefined" && window.location.pathname !== PASSWORD_CHANGE_PATH) {
      window.location.assign(PASSWORD_CHANGE_PATH);
    }
    if (res.status === 401 && token && typeof window !== "undefined") {
      clearAuth();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw err;
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Téléchargement d'un fichier protégé (CSV / PDF) avec le jeton Bearer. */
export async function apiDownload(path: string, filename: string): Promise<void> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new ApiError(0, "Serveur injoignable : vérifiez votre connexion.");
  }
  if (!res.ok) {
    const err = await toApiError(res);
    // 423 : mot de passe temporaire à remplacer (l'API refuse tout le reste).
    if (res.status === 423 && typeof window !== "undefined" && window.location.pathname !== PASSWORD_CHANGE_PATH) {
      window.location.assign(PASSWORD_CHANGE_PATH);
    }
    if (res.status === 401 && token && typeof window !== "undefined") {
      clearAuth();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw err;
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
