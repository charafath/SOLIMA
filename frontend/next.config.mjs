import withPWAInit from "@ducanh2912/next-pwa";

// Service Worker : mise en cache de l'interface pour le fonctionnement hors-ligne sur le terrain.
const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: false, // ne jamais recharger la page pendant une saisie
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dossier de build séparable (NEXT_DIST_DIR) : permet un build de vérification sans casser un « next dev » en cours.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  // Ancienne adresse du formulaire partenaire : les liens déjà partagés continuent de fonctionner.
  async redirects() {
    return [{ source: "/partenaires/inscription", destination: "/devenir-partenaire", permanent: true }];
  },
  images: {
    formats: ["image/webp"], // images compressées en WebP (réseau 3G)
  },
};

export default withPWA(nextConfig);
