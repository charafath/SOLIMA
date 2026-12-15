/** Logos simplifiés des moyens de paiement acceptés (carte bancaire + MTN MoMo). */
export default function PaymentLogos() {
  return (
    <div className="flex items-center gap-4 rounded-xl bg-white px-5 py-3 shadow-sm" role="img" aria-label="Visa, Mastercard et MTN MoMo">
      <span className="font-display text-2xl font-black italic tracking-tight text-[#1A1F71]" aria-hidden="true">VISA</span>
      <span className="flex items-center" aria-hidden="true">
        <span className="h-8 w-8 rounded-full bg-[#EB001B]" />
        <span className="-ml-3 h-8 w-8 rounded-full bg-[#F79E1B]/90" />
      </span>
      <span className="rounded-md bg-[#FFCC00] px-2 py-1 text-sm font-extrabold text-[#003366]" aria-hidden="true">MoMo</span>
    </div>
  );
}
