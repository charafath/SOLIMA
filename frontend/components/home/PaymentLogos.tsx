import { VISA_PATH } from "../BrandLogos";

/** Logos des moyens de paiement acceptés : Visa et Mastercard officiels, MTN Mobile Money. */
export default function PaymentLogos() {
  return (
    <div className="flex items-center gap-4 rounded-xl bg-white px-5 py-3 shadow-sm" role="img" aria-label="Visa, Mastercard et MTN Mobile Money">
      <svg viewBox="0 0 24 24" className="h-9 w-14" aria-hidden="true"><path fill="#1A1F71" d={VISA_PATH} /></svg>
      {/* Marque Mastercard : deux cercles rouge et jaune, intersection orange (couleurs officielles). */}
      <svg viewBox="0 0 152 94" className="h-8 w-auto" aria-hidden="true">
        <circle cx="47" cy="47" r="47" fill="#EB001B" />
        <circle cx="105" cy="47" r="47" fill="#F79E1B" />
        <path fill="#FF5F00" d="M76 11.2a46.9 46.9 0 0 1 0 71.6 46.9 46.9 0 0 1 0-71.6z" />
      </svg>
      <span className="flex items-center gap-1.5 rounded-lg bg-[#FFCB05] px-2.5 py-1.5" aria-hidden="true">
        <span className="font-display text-sm font-black leading-none text-black">MTN</span>
        <span className="text-xs font-bold leading-none text-[#004F71]">MoMo</span>
      </span>
    </div>
  );
}
