import { getSlots, slotImage } from "@/lib/slots";
import BenevolesForm from "./BenevolesForm";

/** Image du bandeau choisie dans Tableau de bord → Emplacements ; le formulaire reste côté navigateur. */
export default async function BenevolesPage() {
  const slots = await getSlots();
  return <BenevolesForm heroImage={slotImage(slots, "page-benevoles")} />;
}
