import Dexie, { type Table } from "dexie";

// Base locale (IndexedDB) : tout ce qui est saisi hors-ligne attend ici sa synchronisation.
// Les identifiants (client_uuid) sont générés sur l'appareil pour que la synchronisation
// puisse être rejouée sans créer de doublons côté serveur.

export type PendingBeneficiary = {
  client_uuid: string;
  patient_code: string; // code anonymisé : aucune identité civile dans la file de synchronisation
  mission_id?: number | null;
  age?: number | null;
  sex?: "M" | "F" | null;
  host_structure?: string | null;
  diagnosis?: string | null;
  care_acts?: string | null;
  medical_referral?: string | null;
  recorded_at: string; // ISO 8601, heure de la saisie sur le terrain
};

export type PendingMovement = {
  client_uuid: string;
  stock_lot_id: number;
  mission_id?: number | null;
  direction: "in" | "out";
  quantity: number;
  note?: string | null;
  recorded_at: string;
};

class SolimaDB extends Dexie {
  beneficiaries!: Table<PendingBeneficiary, string>;
  movements!: Table<PendingMovement, string>;

  constructor() {
    super("solima-field");
    this.version(1).stores({
      beneficiaries: "client_uuid, patient_code, recorded_at",
      movements: "client_uuid, stock_lot_id, recorded_at",
    });
  }
}

export const db = new SolimaDB();

export const newClientId = () => crypto.randomUUID();
