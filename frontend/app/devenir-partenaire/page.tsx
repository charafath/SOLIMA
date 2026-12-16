import { getSlots, slotImage } from "@/lib/slots";
import PartnerForm from "./PartnerForm";

/** Image du bandeau choisie dans Tableau de bord → Emplacements ; le formulaire reste côté navigateur. */
export default async function BecomePartnerPage() {
  const slots = await getSlots();
  return <PartnerForm heroImage={slotImage(slots, "page-devenir-partenaire")} />;
}
