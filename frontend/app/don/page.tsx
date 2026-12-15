import Link from "next/link";

export const metadata = {
  title: "Soutenir SOLIMA",
  description: "Découvrir les façons de contribuer aux actions de solidarité médicale de SOLIMA.",
};

export default function DonPage() {
  return <div className="bg-solima-pearl">
    <section className="border-b border-slate-200 bg-white"><div className="mx-auto max-w-5xl px-4 py-14"><p className="text-xs font-bold uppercase tracking-[.18em] text-solima-red">Solidarité & engagement</p><h1 className="mt-3 text-3xl font-extrabold text-solima-ink sm:text-4xl">Soutenir les missions médicales SOLIMA</h1><p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">Votre soutien contribue aux actions de soins primaires, de rééducation fonctionnelle et d’inclusion menées avec les acteurs locaux.</p></div></section>
    <section className="mx-auto max-w-5xl px-4 py-12"><div className="grid gap-5 md:grid-cols-3">
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="text-2xl">♥</span><h2 className="mt-4 text-lg font-extrabold text-solima-ink">Don financier</h2><p className="mt-2 text-sm leading-6 text-slate-600">Les paiements en ligne par carte et Mobile Money ne sont pas encore activés dans cette version. Aucun paiement ne sera demandé ni enregistré depuis cette page.</p><span className="mt-4 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">Paiement en cours de configuration</span></article>
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="text-2xl">✚</span><h2 className="mt-4 text-lg font-extrabold text-solima-ink">Don matériel</h2><p className="mt-2 text-sm leading-6 text-slate-600">Vous pouvez proposer du matériel médical, des consommables ou des équipements de rééducation adaptés aux besoins des missions.</p><Link href="/partenaires/inscription" className="mt-4 inline-flex text-sm font-bold text-solima-red hover:underline">Proposer un partenariat →</Link></article>
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="text-2xl">◎</span><h2 className="mt-4 text-lg font-extrabold text-solima-ink">Don de temps</h2><p className="mt-2 text-sm leading-6 text-slate-600">Les professionnels de santé et bénévoles peuvent contribuer aux actions de terrain ou à l’appui à distance.</p><Link href="/benevoles" className="mt-4 inline-flex text-sm font-bold text-solima-red hover:underline">Devenir bénévole →</Link></article>
    </div><div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-xl font-extrabold text-solima-ink">Transparence et suivi</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Les contributions effectivement reçues doivent être suivies et présentées dans les documents de l’association. Consultez les informations publiées dans l’espace transparence.</p><Link href="/transparence" className="btn-secondary mt-5">Consulter les documents</Link></div></section>
  </div>;
}
