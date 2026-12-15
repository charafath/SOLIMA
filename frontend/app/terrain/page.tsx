"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ActionMediaFeed from "@/components/ActionMediaFeed";
import MediaPublishForm from "@/components/MediaPublishForm";
import type { ActionMediaItem } from "@/types/media";
import {
  ApiError,
  UNAUTHORIZED_EVENT,
  apiDownload,
  apiFetch,
  clearAuth,
  errorMessage,
  getStoredUser,
  getToken,
  hasAnyRole,
  refreshPublicSite,
  type AuthUser,
} from "@/lib/api";
import { db, newClientId, type PendingMovement } from "@/lib/offline-db";
import { pushPending, startAutoSync } from "@/lib/sync";

type Tab = "patients" | "stocks" | "missions" | "benevoles" | "rapports" | "medias";

type StockLot = {
  id: number;
  lot_number: string;
  expires_on: string | null;
  quantity: number;
  expiring_soon: boolean;
};

type StockItem = {
  id: number;
  name: string;
  category: string;
  unit: string;
  alert_threshold: number;
  total_quantity: number;
  is_low: boolean;
  lots: StockLot[];
};

type BeneficiaryRow = {
  id: number;
  patient_code: string;
  age: number | null;
  sex: string | null;
  host_structure: string | null;
  diagnosis: string | null;
  care_acts: string | null;
  medical_referral: string | null;
  recorded_at: string | null;
};

type MissionRow = {
  id: number;
  title: string;
  location: string;
  host_structure: string | null;
  starts_on: string;
  ends_on: string;
  status: string;
  beneficiaries_count?: number;
};

type VolunteerRow = {
  id: number;
  type: string;
  full_name: string;
  email: string;
  profession: string;
  country: string | null;
  status: string;
};

export default function TerrainDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tab, setTab] = useState<Tab>("patients");
  const [online, setOnline] = useState<boolean>(true);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryRow[]>([]);
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [missions, setMissions] = useState<MissionRow[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerRow[]>([]);
  const [queuedMovements, setQueuedMovements] = useState<PendingMovement[]>([]);
  const [mediaItems, setMediaItems] = useState<ActionMediaItem[]>([]);

  const [patientCode, setPatientCode] = useState(() => `PRK-${Math.floor(100 + Math.random() * 900)}`);
  const [age, setAge] = useState("");
  const [sex, setSex] = useState<"M" | "F">("F");
  const [hostStructure, setHostStructure] = useState("Centre de Promotion Sociale des Aveugles de Parakou");
  const [diagnosis, setDiagnosis] = useState("");
  const [careActs, setCareActs] = useState("");
  const [medicalReferral, setMedicalReferral] = useState("");

  const [selectedLotId, setSelectedLotId] = useState<number | "">("");
  const [direction, setDirection] = useState<"in" | "out">("out");
  const [movQty, setMovQty] = useState<number>(1);
  const [movNote, setMovNote] = useState("");

  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState<"medicament" | "consommable" | "orthopedie">("medicament");
  const [newItemUnit, setNewItemUnit] = useState("boîte");
  const [newItemThreshold, setNewItemThreshold] = useState(10);
  const [newLotNumber, setNewLotNumber] = useState("");
  const [newLotExpires, setNewLotExpires] = useState("");
  const [newLotQty, setNewLotQty] = useState(20);

  const refreshPendingCount = useCallback(async () => {
    const [b, queued] = await Promise.all([db.beneficiaries.count(), db.movements.toArray()]);
    setPendingCount(b + queued.length);
    setQueuedMovements(queued);
  }, []);

  const loadAllData = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    // Chaque section est chargée séparément : un 403 (rôle) n'empêche pas les autres, un 401 déclenche la reconnexion.
    const denied: string[] = [];
    const load = async <T,>(label: string, path: string, apply: (v: T) => void) => {
      try {
        apply(await apiFetch<T>(path));
      } catch (err) {
        if (err instanceof ApiError && err.isForbidden) denied.push(label);
        else if (!(err instanceof ApiError && err.isUnauthorized)) setSyncMessage(`${label} : ${errorMessage(err)}`);
      }
    };
    await Promise.all([
      load<{ data: BeneficiaryRow[] }>("Patients", "/beneficiaries", (v) => setBeneficiaries(v.data ?? [])),
      load<StockItem[]>("Stocks", "/stocks", (v) => setStocks(v ?? [])),
      load<MissionRow[]>("Missions", "/missions", (v) => setMissions(v ?? [])),
      load<{ data: VolunteerRow[] }>("Candidatures", "/volunteer-applications", (v) => setVolunteers(v.data ?? [])),
      load<{ data: ActionMediaItem[] }>("Médias", "/public/media-feed", (v) => setMediaItems(v.data ?? [])),
    ]);
    if (denied.length) setSyncMessage(`Accès non autorisé pour votre rôle : ${denied.join(", ")}.`);
  }, []);

  useEffect(() => {
    const token = getToken();
    const stored = getStoredUser();
    if (!token || !stored) {
      router.replace("/login");
      return;
    }
    setUser(stored);
    setOnline(typeof navigator !== "undefined" ? navigator.onLine : true);

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const onUnauthorized = () => router.replace("/login?expired=1");
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    // Vérifie que le jeton est toujours valide (sinon 401 → redirection) et rafraîchit les rôles.
    apiFetch<AuthUser>("/auth/me")
      .then((me) => setUser(me))
      .catch(() => undefined);

    void refreshPendingCount();
    void loadAllData();

    const stopSync = startAutoSync(getToken, (result) => {
      void refreshPendingCount();
      if (result.ok) {
        setSyncMessage(
          `Synchronisation réussie (${result.accepted}/${result.sent} élément(s)).` +
            (result.rejected ? ` ${result.rejected} refusé(s) (ex. stock insuffisant) : conservé(s) sur l'appareil.` : "")
        );
        void loadAllData();
      } else if (result.reason === "forbidden") {
        setSyncMessage("Votre rôle ne permet pas la synchronisation : saisies conservées sur l'appareil.");
      } else if (result.reason === "server") {
        setSyncMessage("Erreur serveur pendant la synchronisation : saisies conservées, nouvel essai plus tard.");
      }
    });

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
      stopSync();
    };
  }, [router, refreshPendingCount, loadAllData]);

  async function handleSavePatient(e: React.FormEvent) {
    e.preventDefault();
    const record = {
      client_uuid: newClientId(),
      patient_code: patientCode.trim(),
      age: age ? Number(age) : null,
      sex,
      host_structure: hostStructure || null,
      diagnosis: diagnosis || null,
      care_acts: careActs || null,
      medical_referral: medicalReferral || null,
      recorded_at: new Date().toISOString(),
    };

    await db.beneficiaries.add(record);
    await refreshPendingCount();
    setPatientCode(`PRK-${Math.floor(100 + Math.random() * 900)}`);
    setAge("");
    setDiagnosis("");
    setCareActs("");
    setMedicalReferral("");

    const token = getToken();
    if (token && navigator.onLine) {
      const res = await pushPending(token);
      await refreshPendingCount();
      if (res.ok) {
        setSyncMessage("Fiche patient enregistrée et synchronisée avec le serveur.");
        await loadAllData();
        return;
      }
    }
    setSyncMessage("Mode hors-ligne : fiche sauvegardée localement (IndexedDB). Synchro auto au retour du réseau.");
  }

  async function handleRecordMovement(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLotId) return;

    await db.movements.add({
      client_uuid: newClientId(),
      stock_lot_id: Number(selectedLotId),
      direction,
      quantity: Number(movQty),
      note: movNote || null,
      recorded_at: new Date().toISOString(),
    });
    await refreshPendingCount();
    setMovQty(1);
    setMovNote("");

    const token = getToken();
    if (token && navigator.onLine) {
      const res = await pushPending(token);
      await refreshPendingCount();
      if (res.ok) {
        setSyncMessage("Mouvement de stock enregistré et synchronisé.");
        await loadAllData();
        return;
      }
    }
    setSyncMessage("Mouvement enregistré hors-ligne dans la file locale.");
  }

  async function handleCreateStockItem(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/stocks/items", {
        method: "POST",
        body: JSON.stringify({
          name: newItemName,
          category: newItemCategory,
          unit: newItemUnit,
          alert_threshold: Number(newItemThreshold),
          lot_number: newLotNumber || null,
          expires_on: newLotExpires || null,
          initial_quantity: Number(newLotQty),
        }),
      });
      setNewItemName("");
      setNewLotNumber("");
      setSyncMessage("Article et lot créés dans l'inventaire.");
      await loadAllData();
    } catch (err) {
      setSyncMessage(errorMessage(err, "Erreur création article."));
    }
  }

  async function handleVolunteerStatus(id: number, status: string) {
    try {
      await apiFetch(`/volunteer-applications/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadAllData();
    } catch (err) {
      setSyncMessage(errorMessage(err, "Mise à jour du statut impossible."));
    }
  }

  async function handleDeleteMedia(item: ActionMediaItem) {
    if (!window.confirm(`Supprimer « ${item.title} » ?`)) return;
    try {
      await apiFetch(`/media-posts/${item.id}`, { method: "DELETE" });
      setMediaItems((prev) => prev.filter((m) => m.id !== item.id));
      void refreshPublicSite();
      setSyncMessage("Publication supprimée.");
    } catch (err) {
      setSyncMessage(errorMessage(err, "Suppression impossible."));
    }
  }

  async function discardQueuedMovement(uuid: string) {
    if (!window.confirm("Abandonner ce mouvement ? Il ne sera jamais envoyé au serveur.")) return;
    await db.movements.delete(uuid);
    await refreshPendingCount();
  }

  async function downloadReport(urlPath: string, filename: string) {
    try {
      await apiDownload(urlPath, filename);
    } catch (err) {
      setSyncMessage(errorMessage(err, "Téléchargement impossible."));
    }
  }

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  if (!user) return null;

  const allLots = stocks.flatMap((item) =>
    item.lots.map((lot) => ({
      id: lot.id,
      label: `${item.name} — Lot ${lot.lot_number} (dispo : ${lot.quantity} ${item.unit})`,
    }))
  );

  return (
    <div className="min-h-screen bg-solima-pearl">
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  online
                    ? "bg-emerald-50 text-solima-green"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${online ? "bg-solima-green" : "bg-amber-500"}`}
                />
                {online ? "Connecté (Synchro active)" : "Mode Hors-ligne (IndexedDB actif)"}
              </span>

              {pendingCount > 0 && (
                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-solima-red">
                  {pendingCount} saisie(s) en attente d&apos;envoi
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-solima-ink">
              Espace Terrain &amp; Coordination — {user.name}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {pendingCount > 0 && online && (
              <button
                type="button"
                onClick={async () => {
                  const t = getToken();
                  if (t) {
                    await pushPending(t);
                    await refreshPendingCount();
                    await loadAllData();
                  }
                }}
                className="btn-emerald"
              >
                Synchroniser maintenant
              </button>
            )}
            <button type="button" onClick={handleLogout} className="btn-secondary">
              Déconnexion
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
          {[
            { id: "patients", label: "Suivi Patients (Hors-ligne)" },
            { id: "stocks", label: "Stocks & Lots Pharmaceutiques" },
            { id: "missions", label: "Missions Terrain" },
            { id: "benevoles", label: "Candidatures Bénévoles" },
            { id: "medias", label: "Photos & Vidéos" },
            { id: "rapports", label: "Exports PDF / CSV" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as Tab)}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-bold transition ${
                tab === t.id
                  ? "border-solima-red text-solima-red"
                  : "border-transparent text-gray-600 hover:text-solima-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8">
        {syncMessage && (
          <div className="mb-6 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-solima-green">
            <span>{syncMessage}</span>
            <button type="button" onClick={() => setSyncMessage(null)} className="text-xs font-bold">
              ✕
            </button>
          </div>
        )}

        {tab === "patients" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form onSubmit={handleSavePatient} className="card space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-solima-ink">Nouvelle fiche patient</h2>
                <span className="rounded-full bg-solima-pearl px-2.5 py-1 text-[11px] font-semibold text-gray-600">
                  Anonymisé RGPD
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label-field">Code patient *</label>
                  <input
                    type="text"
                    required
                    value={patientCode}
                    onChange={(e) => setPatientCode(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="label-field">Âge</label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="input-field"
                    placeholder="Ex. 42"
                  />
                </div>
                <div>
                  <label className="label-field">Sexe</label>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value as "M" | "F")}
                    className="input-field"
                  >
                    <option value="F">Féminin</option>
                    <option value="M">Masculin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label-field">Structure d&apos;accueil</label>
                <input
                  type="text"
                  value={hostStructure}
                  onChange={(e) => setHostStructure(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-field">Diagnostic / Motif de consultation</label>
                <textarea
                  rows={2}
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  className="input-field"
                  placeholder="Observations cliniques (chiffrées côté serveur)..."
                />
              </div>

              <div>
                <label className="label-field">Actes de soins / Séances de rééducation</label>
                <textarea
                  rows={2}
                  value={careActs}
                  onChange={(e) => setCareActs(e.target.value)}
                  className="input-field"
                  placeholder="Soins prodigués, séance de kinésithérapie..."
                />
              </div>

              <div>
                <label className="label-field">Orientation médicale</label>
                <input
                  type="text"
                  value={medicalReferral}
                  onChange={(e) => setMedicalReferral(e.target.value)}
                  className="input-field"
                  placeholder="Suivi hospitalier, contrôle J+15..."
                />
              </div>

              <button type="submit" className="btn-primary w-full py-3">
                Enregistrer la fiche (fonctionne hors-ligne)
              </button>
            </form>

            <div className="card lg:col-span-7">
              <h2 className="text-lg font-extrabold text-solima-ink">
                Fiches bénéficiaires synchronisées ({beneficiaries.length})
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="py-2.5 pr-3">Code</th>
                      <th className="py-2.5 pr-3">Profil</th>
                      <th className="py-2.5 pr-3">Diagnostic</th>
                      <th className="py-2.5">Actes / Rééducation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {beneficiaries.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-gray-500">
                          Aucune fiche synchronisée affichée pour le moment.
                        </td>
                      </tr>
                    ) : (
                      beneficiaries.map((b) => (
                        <tr key={b.id}>
                          <td className="py-3 pr-3 font-mono text-xs font-bold text-solima-red">
                            {b.patient_code}
                          </td>
                          <td className="py-3 pr-3 text-xs text-gray-600">
                            {b.sex ?? "-"} / {b.age ? `${b.age} ans` : "-"}
                          </td>
                          <td className="py-3 pr-3 text-xs text-solima-ink">{b.diagnosis ?? "—"}</td>
                          <td className="py-3 text-xs text-gray-600">{b.care_acts ?? "—"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === "stocks" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <form onSubmit={handleRecordMovement} className="card space-y-4">
                <h2 className="text-lg font-extrabold text-solima-ink">
                  Entrée / Sortie de stock (Hors-ligne)
                </h2>
                <div>
                  <label className="label-field">Lot pharmaceutique *</label>
                  <select
                    required
                    value={selectedLotId}
                    onChange={(e) => setSelectedLotId(Number(e.target.value))}
                    className="input-field"
                  >
                    <option value="">Sélectionner un lot...</option>
                    {allLots.map((l) => (
                      <option key={l.id} value={l.id}>{l.label}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label-field">Type de mouvement</label>
                    <select
                      value={direction}
                      onChange={(e) => setDirection(e.target.value as "in" | "out")}
                      className="input-field"
                    >
                      <option value="out">Sortie (dispensation terrain)</option>
                      <option value="in">Entrée (réapprovisionnement)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-field">Quantité</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={movQty}
                      onChange={(e) => setMovQty(Number(e.target.value))}
                      className="input-field"
                    />
                  </div>
                </div>
                <div>
                  <label className="label-field">Note / Mission</label>
                  <input
                    type="text"
                    value={movNote}
                    onChange={(e) => setMovNote(e.target.value)}
                    className="input-field"
                    placeholder="Dispensation Parakou..."
                  />
                </div>
                <button type="submit" className="btn-primary w-full">
                  Enregistrer le mouvement
                </button>
              </form>

              <form onSubmit={handleCreateStockItem} className="card space-y-3">
                <h3 className="text-base font-extrabold text-solima-ink">
                  Ajouter une référence &amp; un lot
                </h3>
                <input
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="input-field"
                  placeholder="Nom (ex. Paracétamol 500mg, Béquilles...)"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value as "medicament" | "consommable" | "orthopedie")}
                    className="input-field"
                  >
                    <option value="medicament">Médicament</option>
                    <option value="consommable">Consommable</option>
                    <option value="orthopedie">Orthopédie</option>
                  </select>
                  <input
                    type="text"
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(e.target.value)}
                    className="input-field"
                    placeholder="Unité"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newItemThreshold}
                    onChange={(e) => setNewItemThreshold(Number(e.target.value))}
                    className="input-field"
                    title="Seuil d'alerte"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newLotNumber}
                    onChange={(e) => setNewLotNumber(e.target.value)}
                    className="input-field"
                    placeholder="N° Lot"
                  />
                  <input
                    type="date"
                    value={newLotExpires}
                    onChange={(e) => setNewLotExpires(e.target.value)}
                    className="input-field"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newLotQty}
                    onChange={(e) => setNewLotQty(Number(e.target.value))}
                    className="input-field"
                    placeholder="Qté"
                  />
                </div>
                <button type="submit" className="btn-secondary w-full">
                  Ajouter à l&apos;inventaire
                </button>
              </form>
            </div>

            <div className="space-y-6 lg:col-span-7">
            {queuedMovements.length > 0 && (
              <div className="card border-amber-300 bg-amber-50/50">
                <h2 className="text-base font-extrabold text-amber-900">
                  Mouvements en attente / refusés ({queuedMovements.length})
                </h2>
                <p className="mt-1 text-xs text-amber-900">
                  Conservés sur l&apos;appareil. Un mouvement reste ici s&apos;il n&apos;a pas pu être envoyé (hors-ligne) ou s&apos;il a été refusé
                  (stock insuffisant) : vous pouvez l&apos;abandonner.
                </p>
                <ul className="mt-3 space-y-2">
                  {queuedMovements.map((m) => (
                    <li key={m.client_uuid} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs">
                      <span>
                        Lot #{m.stock_lot_id} — {m.direction === "out" ? "sortie" : "entrée"} de <strong>{m.quantity}</strong>
                        {m.note ? ` (${m.note})` : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => void discardQueuedMovement(m.client_uuid)}
                        className="font-semibold text-solima-red underline"
                      >
                        Abandonner
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="card">
              <h2 className="text-lg font-extrabold text-solima-ink">
                Inventaire pharmaceutique &amp; matériel ({stocks.length})
              </h2>
              <div className="mt-4 space-y-4">
                {stocks.length === 0 ? (
                  <p className="py-8 text-center text-xs text-gray-500">
                    Aucun article en stock. Ajoutez votre première référence à gauche.
                  </p>
                ) : (
                  stocks.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 ${
                        item.is_low
                          ? "border-red-300 bg-red-50/40"
                          : "border-gray-200 bg-solima-pearl"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-base font-bold text-solima-ink">{item.name}</span>
                          <span className="ml-2 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">
                            {item.category}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                            item.is_low
                              ? "bg-solima-red text-white"
                              : "bg-emerald-100 text-solima-green"
                          }`}
                        >
                          {item.total_quantity} {item.unit}
                        </span>
                      </div>

                      {item.lots.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {item.lots.map((lot) => (
                            <span
                              key={lot.id}
                              className={`rounded-lg border px-2.5 py-1 text-xs ${
                                lot.expiring_soon
                                  ? "border-amber-300 bg-amber-50 text-amber-900"
                                  : "border-gray-200 bg-white text-gray-700"
                              }`}
                            >
                              Lot <strong>{lot.lot_number}</strong> : {lot.quantity}
                              {lot.expires_on ? ` (exp. ${lot.expires_on})` : ""}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
            </div>
          </div>
        )}

        {tab === "missions" && (
          <div className="card">
            <h2 className="text-lg font-extrabold text-solima-ink">
              Coordination des missions ({missions.length})
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {missions.map((m) => (
                <div key={m.id} className="rounded-2xl border border-gray-200 bg-solima-pearl p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase text-solima-red">{m.status}</span>
                    <span className="text-gray-500">
                      {m.starts_on} → {m.ends_on}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-solima-ink">{m.title}</h3>
                  <p className="mt-1 text-xs text-gray-600">{m.location}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "benevoles" && (
          <div className="card">
            <h2 className="text-lg font-extrabold text-solima-ink">
              Candidatures bénévoles &amp; partenaires ({volunteers.length})
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-2.5">Candidat</th>
                    <th className="py-2.5">Spécialité</th>
                    <th className="py-2.5">Contact</th>
                    <th className="py-2.5">Documents</th>
                    <th className="py-2.5">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {volunteers.map((v) => (
                    <tr key={v.id}>
                      <td className="py-3 font-semibold text-solima-ink">{v.full_name}</td>
                      <td className="py-3 text-xs text-gray-600">{v.profession}</td>
                      <td className="py-3 text-xs text-gray-600">{v.email}</td>
                      <td className="py-3">
                        <button
                          type="button"
                          className="text-xs font-semibold text-solima-red underline"
                          onClick={() => void downloadReport(`/volunteer-applications/${v.id}/documents/cv`, `cv-${v.id}.pdf`)}
                        >
                          CV (PDF)
                        </button>
                      </td>
                      <td className="py-3">
                        <select
                          value={v.status}
                          onChange={(e) => void handleVolunteerStatus(v.id, e.target.value)}
                          className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold"
                        >
                          <option value="received">Reçue</option>
                          <option value="reviewing">En cours d&apos;étude</option>
                          <option value="accepted">Validée</option>
                          <option value="rejected">Non retenue</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "medias" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <MediaPublishForm
                onCreated={(item) => {
                  setMediaItems((prev) => [item, ...prev]);
                  setSyncMessage("Publication visible sur l'accueil et la page Actions.");
                }}
              />
            </div>
            <div className="lg:col-span-7">
              <ActionMediaFeed
                items={mediaItems}
                title="Déjà publié"
                subtitle="Aperçu du fil public"
                onDelete={hasAnyRole(user, ["Super-Admin", "Coordinateur Mission"]) ? handleDeleteMedia : undefined}
              />
            </div>
          </div>
        )}

        {tab === "rapports" && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="card">
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-solima-red">
                Document officiel PDF
              </span>
              <h2 className="mt-3 text-xl font-extrabold text-solima-ink">
                Bilan synthétique d&apos;activité &amp; d&apos;impact
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Génère un rapport PDF récapitulant les patients suivis, les missions réalisées,
                les stocks et les dons validés.
              </p>
              <button
                type="button"
                onClick={() => void downloadReport("/reports/pdf/summary", "solima-bilan-activite.pdf")}
                className="btn-primary mt-5"
              >
                Télécharger le bilan PDF
              </button>
            </div>

            <div className="card">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-solima-green">
                Exports tableur (CSV / Excel)
              </span>
              <h2 className="mt-3 text-xl font-extrabold text-solima-ink">
                Extractions détaillées pour Excel
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Fichiers encodés en UTF-8 avec séparateur point-virgule prêts pour l&apos;analyse
                statistique et comptable.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void downloadReport("/reports/csv/beneficiaries", "solima-patients.csv")}
                  className="btn-secondary"
                >
                  Patients (CSV)
                </button>
                <button
                  type="button"
                  onClick={() => void downloadReport("/reports/csv/stocks", "solima-stocks.csv")}
                  className="btn-secondary"
                >
                  Stocks (CSV)
                </button>
                <button
                  type="button"
                  onClick={() => void downloadReport("/reports/csv/donations", "solima-dons.csv")}
                  className="btn-secondary"
                >
                  Dons (CSV)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
