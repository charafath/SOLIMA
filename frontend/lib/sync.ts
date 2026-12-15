import { API_URL, UNAUTHORIZED_EVENT, clearAuth } from "./api";
import { db } from "./offline-db";

export type SyncResult =
  | { ok: true; sent: number; accepted: number; rejected: number }
  | { ok: false; reason: "offline" | "nothing" | "unauthorized" | "forbidden" | "server" };

// Limites de validation côté serveur (SyncController) : au-delà, la requête entière serait refusée en 422.
const MAX_BENEFICIARIES = 200;
const MAX_MOVEMENTS = 500;

type PushResponse = {
  accepted_beneficiaries: string[];
  accepted_movements: string[];
};

let running = false;

/**
 * Envoie la file locale au serveur dès que la connexion revient.
 * On ne supprime de la base locale QUE les enregistrements que le serveur a explicitement acceptés :
 * en cas de coupure en cours d'envoi, rien n'est perdu et le prochain essai est sans risque (idempotent).
 * Un mouvement de stock refusé (stock insuffisant) reste dans la file : il est compté dans `rejected`.
 */
export async function pushPending(token: string): Promise<SyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return { ok: false, reason: "offline" };
  if (running) return { ok: false, reason: "nothing" }; // évite deux envois simultanés (clic + retour réseau)

  const [beneficiaries, movements] = await Promise.all([db.beneficiaries.toArray(), db.movements.toArray()]);
  const sent = beneficiaries.length + movements.length;
  if (sent === 0) return { ok: false, reason: "nothing" };

  running = true;
  try {
    let accepted = 0;
    const rounds = Math.max(
      Math.ceil(beneficiaries.length / MAX_BENEFICIARIES),
      Math.ceil(movements.length / MAX_MOVEMENTS),
    );

    for (let i = 0; i < rounds; i++) {
      const batchB = beneficiaries.slice(i * MAX_BENEFICIARIES, (i + 1) * MAX_BENEFICIARIES);
      const batchM = movements.slice(i * MAX_MOVEMENTS, (i + 1) * MAX_MOVEMENTS);

      let res: Response;
      try {
        res = await fetch(`${API_URL}/sync/push`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ beneficiaries: batchB, movements: batchM }),
        });
      } catch {
        return { ok: false, reason: "offline" };
      }

      if (res.status === 401) {
        // Session expirée : les saisies restent en file locale, l'utilisateur est invité à se reconnecter.
        clearAuth();
        if (typeof window !== "undefined") window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
        return { ok: false, reason: "unauthorized" };
      }
      if (res.status === 403) return { ok: false, reason: "forbidden" };
      if (!res.ok) return { ok: false, reason: "server" };

      const body = (await res.json()) as PushResponse;
      await db.transaction("rw", db.beneficiaries, db.movements, async () => {
        await db.beneficiaries.bulkDelete(body.accepted_beneficiaries);
        await db.movements.bulkDelete(body.accepted_movements);
      });
      accepted += body.accepted_beneficiaries.length + body.accepted_movements.length;
    }

    return { ok: true, sent, accepted, rejected: sent - accepted };
  } finally {
    running = false;
  }
}

/** À appeler une fois au démarrage de l'espace terrain : relance la synchro à chaque retour du réseau. */
export function startAutoSync(getToken: () => string | null, onResult?: (r: SyncResult) => void) {
  const run = async () => {
    const token = getToken();
    if (token) onResult?.(await pushPending(token));
  };
  window.addEventListener("online", run);
  void run();
  return () => window.removeEventListener("online", run);
}
