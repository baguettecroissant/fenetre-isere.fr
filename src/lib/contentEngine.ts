// ============================================================================
// Programmatic Content Engine v2 — Isère (38) — Fenêtres
// Multi-dimensional stratification for 155 communes × 3 page types
// Produces genuinely unique, Google-friendly content per commune.
// ============================================================================

export interface Commune {
  nom: string;
  slug: string;
  codeInsee: string;
  codePostal: string;
  population: number;
  latitude?: number;
  longitude?: number;
  altitude?: number;
  logements?: number;
  logementsMaison?: number;
  prixM2Moyen?: number;
  menuisiersRGE?: number;
  tauxRenovation?: string;
  intercommunalite?: string;
  canton?: string;
}

export interface LocalContent {
  introParagraph: string;
  tableIntro: string;
  marketDataText: string;
  realEstateInsight: string;
  abfRegulations: string;
  climateContext: string;
  poseSteps: { title: string; description: string }[];
  diagnosticEnergetique: string;
  vitrageRecommendation: string;
  calendrierRenovation: string;
  faqItems: { question: string; answer: string }[];
  sourcesCitation: string;
  conseilAides: string;
  localAgencyName: string;
  localAgencyDetail: string;
  guideLinks: { href: string; label: string; desc: string }[];
  expertTip: string;
  savingsEstimate: string;
  localProfileParagraph: string;
  housingTypologyInsight: string;
  // NEW v2 fields
  energyProfileText: string;
  doubleTripleVerdict: string;
  contractorChecklist: { label: string; detail: string }[];
  subsidiesDetail: string;
}

interface GuideLink {
  href: string;
  label: string;
  desc: string;
}

// ============================================================================
// HASH & SPINTAX UTILITIES
// ============================================================================

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Multi-seed hash for independent random selections */
function hashMulti(slug: string, salt: number): number {
  let h = salt;
  for (let i = 0; i < slug.length; i++) {
    h = ((h << 5) - h + slug.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function spin(text: string, seed: string): string {
  let hashVal = hashStr(seed);
  let output = text;
  // Keep processing until no more spintax groups with | remain
  let safety = 0;
  while (safety++ < 100) {
    const match = output.match(/\{([^{}]*\|[^{}]*)\}/);
    if (!match) break;
    const options = match[1].split('|');
    const chosen = options[hashVal % options.length];
    output = output.replace(match[0], chosen);
    hashVal = (hashVal * 17 + 3) | 0;
    hashVal = Math.abs(hashVal);
  }
  return output;
}

export function getVariantIndex(slug: string, offset: number, maxVariants: number): number {
  return hashMulti(slug, offset) % maxVariants;
}

function pick<T>(arr: T[], slug: string, salt: number): T {
  return arr[hashMulti(slug, salt) % arr.length];
}

function pickN<T>(arr: T[], slug: string, salt: number, n: number): T[] {
  const indices: number[] = [];
  const used = new Set<number>();
  let h = hashMulti(slug, salt);
  while (indices.length < n && indices.length < arr.length) {
    const idx = h % arr.length;
    if (!used.has(idx)) {
      indices.push(idx);
      used.add(idx);
    }
    h = (h * 31 + 7) | 0;
    h = Math.abs(h);
  }
  return indices.map(i => arr[i]);
}

// ============================================================================
// DIMENSION CLASSIFIERS
// ============================================================================

type AltitudeZone = 'plaine' | 'colline' | 'piemont' | 'montagne';
type UrbanType = 'dense_urban' | 'periurbain' | 'rural_residentiel' | 'montagne_rural';
type PriceSegment = 'accessible' | 'equilibre' | 'dynamique' | 'premium';
type HousingType = 'collectif' | 'mixte' | 'pavillonnaire' | 'tres_residentiel';

function getAltitudeZone(c: Commune): AltitudeZone {
  const alt = c.altitude || 240;
  if (alt > 800) return 'montagne';
  if (alt > 500) return 'piemont';
  if (alt > 250) return 'colline';
  return 'plaine';
}

function getUrbanType(c: Commune): UrbanType {
  const pop = c.population || 5000;
  const maison = c.logementsMaison || 50;
  const alt = c.altitude || 240;
  if (alt > 600) return 'montagne_rural';
  if (pop > 20000 && maison < 40) return 'dense_urban';
  if (pop > 8000) return 'periurbain';
  return 'rural_residentiel';
}

function getPriceSegmentKey(c: Commune): PriceSegment {
  const prix = c.prixM2Moyen || 2800;
  if (prix > 4000) return 'premium';
  if (prix > 3200) return 'dynamique';
  if (prix > 2400) return 'equilibre';
  return 'accessible';
}

function getHousingType(c: Commune): HousingType {
  const pct = c.logementsMaison || 50;
  if (pct > 75) return 'tres_residentiel';
  if (pct > 50) return 'pavillonnaire';
  if (pct > 25) return 'mixte';
  return 'collectif';
}

function getEPCIKey(c: Commune): string {
  const ic = c.intercommunalite || '';
  if (ic.includes('Grenoble')) return 'metro_grenoble';
  if (ic.includes('Grésivaudan')) return 'gresivaudan';
  if (ic.includes('Voironnais')) return 'voironnais';
  if (ic.includes("Porte de l'Isère") || ic.includes('CAPI')) return 'capi';
  if (ic.includes('Vienne')) return 'vienne_condrieu';
  if (ic.includes('Bièvre')) return 'bievre_rhone';
  if (ic.includes('Lyon') || ic.includes('Est Lyonnais')) return 'est_lyonnais';
  return 'oisans_smvic'; // Oisans / SMVIC fallback
}

function getMassifRef(c: Commune): string {
  const lon = c.longitude || 5.7;
  const lat = c.latitude || 45.2;
  const alt = c.altitude || 240;
  if (alt > 700 && lon > 5.9) return 'Belledonne';
  if (alt > 600 && lon < 5.5) return 'Vercors';
  if (lat > 45.3 && lon > 5.6 && lon < 5.9) return 'Chartreuse';
  if (alt > 800 && lon > 6.0) return 'Oisans';
  if (lat > 45.4 && lon < 5.4) return 'Terres Froides';
  if (lat > 45.5 && lon < 5.0) return 'Vallée du Rhône';
  if (lon < 5.3) return 'Bas-Dauphiné';
  return 'vallées de l\'Isère';
}

// ============================================================================
// DYNAMIC PRICING
// ============================================================================

export function getDynamicPrices(commune: Commune) {
  const basePriceM2 = commune.prixM2Moyen || 2800;
  const alt = commune.altitude || 240;
  let mult = 1.0;
  if (basePriceM2 > 4000) mult = 1.15;
  else if (basePriceM2 > 3200) mult = 1.05;
  else if (basePriceM2 < 2400) mult = 0.90;
  let altMult = 1.0;
  if (alt > 800) altMult = 1.12;
  else if (alt > 500) altMult = 1.05;
  return {
    pvcDouble: { min: Math.round(480 * mult * altMult / 10) * 10, max: Math.round(900 * mult * altMult / 10) * 10 },
    pvcTriple: { min: Math.round(650 * mult * altMult / 10) * 10, max: Math.round(1200 * mult * altMult / 10) * 10 },
    aluTriple: { min: Math.round(900 * mult * altMult / 10) * 10, max: Math.round(1800 * mult * altMult / 10) * 10 },
    boisTriple: { min: Math.round(800 * mult * altMult / 10) * 10, max: Math.round(1600 * mult * altMult / 10) * 10 },
    mixteTriple: { min: Math.round(1100 * mult * altMult / 10) * 10, max: Math.round(2200 * mult * altMult / 10) * 10 },
    baieDouble: { min: Math.round(1700 * mult * altMult / 50) * 50, max: Math.round(3200 * mult * altMult / 50) * 50 },
    porteFenetreTriple: { min: Math.round(750 * mult * altMult / 10) * 10, max: Math.round(1500 * mult * altMult / 10) * 10 },
    veluxTriple: { min: Math.round(900 * mult * altMult / 50) * 50, max: Math.round(1800 * mult * altMult / 50) * 50 },
    voletIsolant: { min: Math.round(450 * mult / 10) * 10, max: Math.round(950 * mult / 10) * 10 }
  };
}

// ============================================================================
// LOCAL AGENCY — 8 EPCI-specific profiles
// ============================================================================

export function getLocalAgency(slug: string, commune?: Commune): { name: string; detail: string } {
  if (!commune) {
    // Legacy fallback
    const metroSlugs = new Set([
      'grenoble', 'echirolles', 'saint-martin-d-heres', 'fontaine', 'meylan',
      'saint-egreve', 'seyssinet-pariset', 'pont-de-claix', 'sassenage',
      'claix', 'seyssins', 'vizille', 'varces-allieres-et-risset', 'gieres',
      'eybens', 'domene', 'saint-martin-d-uriage', 'la-tronche', 'le-pont-de-claix'
    ]);
    if (metroSlugs.has(slug)) {
      return {
        name: "l'ALEC de la Grande Région Grenobloise",
        detail: "l'Espace Conseil France Rénov' de la métropole grenobloise qui pilote notamment le dispositif Mur Mur pour l'isolation thermique"
      };
    }
    return {
      name: "l'AGEDEN Isère",
      detail: "l'association départementale pour l'énergie qui conseille gratuitement les propriétaires dans les territoires du Pays Voironnais, de la CAPI et du Grésivaudan"
    };
  }

  const epci = getEPCIKey(commune);
  const agencies: Record<string, { name: string; detail: string }> = {
    metro_grenoble: {
      name: "l'ALEC de la Grande Région Grenobloise",
      detail: "l'Espace Conseil France Rénov' de la métropole grenobloise, opérateur du programme Mur Mur 3 qui accompagne gratuitement les copropriétés et maisons individuelles dans leur rénovation thermique globale, incluant le remplacement des fenêtres"
    },
    gresivaudan: {
      name: "l'AGEDEN — antenne du Grésivaudan",
      detail: "l'agence départementale de l'énergie qui propose des permanences de conseil gratuit dans la vallée du Grésivaudan, entre Grenoble et Chambéry, pour optimiser le financement des travaux d'isolation des ouvertures"
    },
    voironnais: {
      name: "l'AGEDEN — antenne Pays Voironnais",
      detail: "le service d'accompagnement France Rénov' du Pays Voironnais qui organise des ateliers collectifs et des visites techniques à domicile pour les propriétaires souhaitant remplacer leurs fenêtres avec le cumul des aides CEE et MaPrimeRénov'"
    },
    capi: {
      name: "l'Espace France Rénov' de la CAPI",
      detail: "le guichet unique de la Communauté d'Agglomération Porte de l'Isère qui accompagne les propriétaires de Bourgoin-Jallieu, L'Isle-d'Abeau et environs dans le montage des dossiers de subvention pour le remplacement des menuiseries extérieures"
    },
    vienne_condrieu: {
      name: "l'Espace Info Énergie de Vienne Condrieu",
      detail: "le point de conseil France Rénov' de l'agglomération viennoise qui aide les particuliers à identifier les aides départementales et régionales cumulables avec MaPrimeRénov' pour la rénovation des vitrages dans la vallée du Rhône"
    },
    bievre_rhone: {
      name: "l'AGEDEN — secteur Bièvre-Rhône",
      detail: "l'antenne locale de l'agence départementale de l'énergie couvrant le territoire entre Bièvre et Rhône, spécialisée dans le conseil thermique pour les maisons individuelles des zones rurales et péri-urbaines du sud-ouest isérois"
    },
    est_lyonnais: {
      name: "l'ALEC Lyon Métropole — secteur Est",
      detail: "l'agence locale de l'énergie et du climat de la métropole lyonnaise qui assure les permanences France Rénov' pour les communes isèroises limitrophes de l'agglomération, avec un accompagnement renforcé pour les copropriétés des années 1960-1980"
    },
    oisans_smvic: {
      name: "l'AGEDEN Isère — services itinérants",
      detail: "l'association départementale pour la maîtrise de l'énergie qui assure des permanences itinérantes dans les territoires de montagne et les vallées de l'Isère, adaptant ses conseils aux contraintes spécifiques de l'altitude (logistique, charge de neige, accès hivernal)"
    }
  };

  return agencies[epci] || agencies.oisans_smvic;
}

// ============================================================================
// GUIDE LINKS — rotation par commune et par type de page
// ============================================================================

function getGuideLinks(slug: string, pageType: string): GuideLink[] {
  const allGuides: GuideLink[] = [
    { href: '/guides/prix-des-fenetres-en-isere-2026/', label: 'Grille Tarifs Isère 2026', desc: 'Budgets détaillés double vs triple vitrage dans le 38.' },
    { href: '/guides/maprimerenov-zone-h1c-aides-isere/', label: 'Aides H1c & MaPrimeRénov\' 38', desc: 'Comment bénéficier des plafonds optimaux en Isère.' },
    { href: '/guides/rentabilite-triple-vitrage-alpes/', label: 'Rentabilité du Triple Vitrage', desc: 'Analyse thermique et calcul du retour sur investissement.' },
    { href: '/guides/fenetres-froid-alpin-condensation/', label: 'Condensation & Froid Alpin', desc: 'Éliminer les ponts thermiques et isoler son vitrage en montagne.' },
    { href: '/guides/pollution-grenoble-fenetres-etanches/', label: 'Étanchéité à l\'Air & Pollution', desc: 'Filtrer l\'air et isoler phoniquement en cuvette grenobloise.' },
    { href: '/guides/double-ou-triple-vitrage-altitude-commune/', label: 'Le guide Altitude Double vs Triple', desc: 'Recommandation selon l\'élévation géographique de votre ville.' },
    { href: '/guides/retour-sur-investissement-fenetres-chauffage/', label: 'ROI Chauffage Rénovation', desc: 'Simulations d\'économies sur le fioul, le gaz et l\'électricité.' },
    { href: '/guides/chalet-altitude-fenetres-montagne/', label: 'Spécificités Menuiseries de Montagne', desc: 'Profilés renforcés pour résister à la neige et à la pression.' }
  ];
  const salt = pageType === 'triple' ? 100 : pageType === 'specialiste' ? 200 : 0;
  return pickN(allGuides, slug, salt, 3);
}

// ============================================================================
// TOKEN REPLACEMENT UTILITY
// ============================================================================

function replaceTokens(text: string, c: Commune, prices: ReturnType<typeof getDynamicPrices>, pageType: string): string {
  const priceMin = pageType === 'triple' ? prices.pvcTriple.min : prices.pvcDouble.min;
  const priceMax = pageType === 'triple' ? prices.mixteTriple.max : prices.aluTriple.max;
  return text
    .replace(/{VILLE}/g, c.nom)
    .replace(/{CODEPOSTAL}/g, c.codePostal)
    .replace(/{CANTON}/g, c.canton || `Canton de ${c.nom}`)
    .replace(/{INTERCO}/g, c.intercommunalite || 'la communauté de communes locale')
    .replace(/{PRIX_MIN}/g, priceMin.toLocaleString('fr-FR'))
    .replace(/{PRIX_MAX}/g, priceMax.toLocaleString('fr-FR'))
    .replace(/{PRIX_M2}/g, (c.prixM2Moyen || 2800).toLocaleString('fr-FR'))
    .replace(/{ARTISANS_RGE}/g, String(c.menuisiersRGE || 3))
    .replace(/{ALTITUDE}/g, String(c.altitude || 240))
    .replace(/{POPULATION}/g, (c.population || 5000).toLocaleString('fr-FR'))
    .replace(/{LOGEMENTS}/g, (c.logements || 5000).toLocaleString('fr-FR'))
    .replace(/{MASSIF}/g, getMassifRef(c))
    .replace(/{PCT_MAISON}/g, String(c.logementsMaison || 50));
}

// ============================================================================
// INTRO PARAGRAPHS — 8 per page type, each with deep spintax
// ============================================================================

const INTRO_POOLS: Record<string, string[]> = {
  performance: [
    "Pour le {remplacement|changement|renouvellement} de vos fenêtres à {VILLE}, {sélectionnez|faites le choix de|optez pour} des menuiseries haute performance thermique {adaptées au|calibrées pour le|dimensionnées pour le} climat {alpin|isérois|de la zone H1c} de l'Isère. Les {installateurs|poseurs|artisans menuisiers} certifiés RGE du {canton|secteur} de {CANTON} posent vos fenêtres double ou triple vitrage entre {PRIX_MIN} € et {PRIX_MAX} € TTC, {aides déduites|subventions incluses|primes CEE et MaPrimeRénov' comprises}.",
    "Vos {vitrages actuels|fenêtres existantes|menuiseries vieillissantes} à {VILLE} {créent une sensation de paroi froide|laissent passer les courants d'air|provoquent de la condensation} ? Les hivers en Isère {imposent|exigent|nécessitent} des menuiseries étanches à haute performance (Uw ≤ 1.3). {Comparez|Obtenez|Demandez} les devis de {menuisiers locaux|poseurs qualifiés|artisans isérois} certifiés RGE {Rénovation Énergétique|du département 38}.",
    "{Améliorez|Renforcez|Optimisez} durablement les performances DPE de votre logement à {VILLE} grâce à la pose de vitrages {isolants|à isolation renforcée|thermiquement performants} par un artisan RGE {du 38|de l'Isère|de votre secteur}. {Bénéficiez des|Profitez des|Accédez aux} subventions {maximales|optimales|renforcées} de la zone H1c et {réduisez|diminuez|abaissez} vos déperditions thermiques {jusqu'à 60%|de 40 à 60%|de manière significative}.",
    "Le {remplacement|changement} de fenêtres à {VILLE} ({CODEPOSTAL}) constitue le {premier levier|geste le plus efficace|meilleur investissement} pour {améliorer|renforcer|optimiser} l'isolation de votre {habitation|logement|résidence} en zone climatique H1c. Nos {partenaires menuisiers|artisans certifiés|poseurs qualifiés} RGE du canton de {CANTON} {réalisent|effectuent|assurent} la fourniture et la pose de {menuiseries performantes|fenêtres à haute isolation|vitrages dernière génération} {adaptées aux|conformes aux|respectant les} exigences thermiques de {la région|l'Isère|votre secteur géographique}.",
    "À {VILLE}, {chaque degré compte|l'isolation des fenêtres est prioritaire|la rénovation thermique commence par les ouvertures} : les fenêtres {représentent|sont responsables de|constituent} jusqu'à 25 % des {pertes de chaleur|déperditions thermiques|fuites d'énergie} d'un logement {ancien|non rénové|construit avant 2000}. {Faites intervenir|Sollicitez|Confiez vos travaux à} un menuisier RGE du {38|département de l'Isère} pour une {pose conforme|installation aux normes|mise en œuvre selon le DTU 36.5} avec {garantie décennale|assurance décennale|responsabilité civile professionnelle}.",
    "Propriétaire à {VILLE} ? Le climat {isérois|de la zone H1c|du 38} {requiert|impose|justifie} un choix {exigeant|rigoureux|méthodique} de menuiseries extérieures. {Nos artisans|Les menuisiers RGE|Les installateurs certifiés} du secteur de {CANTON} {vous accompagnent|vous guident|interviennent} pour {sélectionner|identifier|définir} le {vitrage|châssis|profilé} le plus {adapté|performant|rentable} à votre {orientation|exposition|configuration} et à l'altitude de {ALTITUDE} m de votre commune.",
    "{Depuis|Dès} 2026, les {exigences|critères|barèmes} de MaPrimeRénov' en zone H1c {favorisent|encouragent|renforcent l'attractivité de} l'installation de fenêtres à {faible coefficient|haute performance} Uw ≤ 1.3. À {VILLE}, {les menuisiers|les poseurs|les artisans} certifiés RGE {proposent|installent|posent} des {vitrages isolants|menuiseries thermiques|châssis performants} entre {PRIX_MIN} € et {PRIX_MAX} € TTC {pose comprise|fourniture et pose|tout inclus}, {éligibles|ouvrant droit|donnant accès} aux {subventions nationales|primes CEE|aides cumulées}.",
    "L'habitat à {VILLE} — {situé à {ALTITUDE} m d'altitude|rattaché au canton de {CANTON}} — {mérite|nécessite|impose} des fenêtres {à la hauteur|performantes|à haute étanchéité}. {Avec {ARTISANS_RGE} artisans RGE recensés|Fort de {ARTISANS_RGE} menuisiers certifiés|Parmi les {ARTISANS_RGE} entreprises qualifiées} dans votre secteur, {comparez|sollicitez|obtenez} jusqu'à 3 devis {gratuits|sans engagement|personnalisés} pour une pose {conforme|certifiée|de qualité professionnelle} au DTU 36.5."
  ],
  triple: [
    "L'Isère subit des hivers à {-10°C en vallée|-8°C dans les collines|-12°C en fond de cuvette} et {-20°C|-18°C|-15°C} en altitude — à {VILLE}, le triple vitrage {devient un standard|s'impose comme référence|représente la solution optimale} pour les foyers {exigeants|soucieux de confort|tournés vers la performance}. Nos {spécialistes|menuisiers certifiés|poseurs qualifiés} installent des menuiseries {de label Passivhaus|haute performance|à certification PHI} certifiées RGE pour {bloquer|contrer|éliminer} le froid alpin.",
    "Pour vos {façades nord|ouvertures exposées au vent|pièces de vie orientées nord-est} ou votre logement {en altitude|à {ALTITUDE} m|dans les hauteurs} à {VILLE}, le triple vitrage argon{/krypton| avec lame d'air renforcée} avec intercalaire {Swisspacer|Warm Edge|thermoplastique} {élimine définitivement|supprime|réduit à zéro} les ponts thermiques. {Découvrez|Explorez|Étudiez} les {solutions de fenêtres mixtes bois-alu|menuiseries PVC 5 chambres|profilés renforcés triple joint} pour l'Isère.",
    "Le triple vitrage {haute performance|dernière génération|de qualité Passivhaus} (Uw {de 0.8|≤ 0.8|entre 0.7 et 0.9}) {permet de réduire|offre une réduction|garantit une baisse} de {40%|35 à 45%|plus d'un tiers} des pertes thermiques par rapport au double vitrage standard. {Estimez|Calculez|Simulez} vos aides {nationales|zone H1c|MaPrimeRénov'} et obtenez un devis de pose RGE à {VILLE} ({CODEPOSTAL}).",
    "À {VILLE} ({ALTITUDE} m d'altitude), les {nuits d'hiver descendent régulièrement|températures nocturnes atteignent fréquemment des valeurs} sous {-5°C|-8°C|le seuil de gel prolongé}. Le triple vitrage {à gaz argon|avec remplissage krypton|avec double lame isolante} est la {réponse technique|solution d'ingénierie|barrière thermique} {la plus efficace|optimale|recommandée par les thermiciens} pour {maintenir|garantir|assurer} une température de surface intérieure {supérieure à 17°C|constante|sans paroi froide} même par grand froid.",
    "Les contraintes {thermiques|climatiques|météorologiques} {spécifiques à|propres à|caractéristiques de} {VILLE} — {ALTITUDE} m d'altitude, {proximité du massif de {MASSIF}|exposition aux vents de couloir|amplitudes thermiques marquées} — {justifient|légitiment|rendent pertinent} l'investissement dans le triple vitrage. Le {surcoût|différentiel|écart de prix} de {18 à 25%|20%|15 à 22%} par rapport au double vitrage {se rentabilise|s'amortit|se rembourse} en {5 à 8 ans|moins de 7 ans|6 ans en moyenne} grâce aux {économies de chauffage|gains sur la facture énergétique|réductions de consommation}.",
    "{Investir|Opter pour|Faire le choix d'installer} du triple vitrage à {VILLE} {n'est plus un luxe|est devenu un choix rationnel|représente un investissement mesuré} : avec des {budgets|tarifs|coûts} {à partir de {PRIX_MIN} €|démarrant à {PRIX_MIN} €|entre {PRIX_MIN} et {PRIX_MAX} €} TTC pose comprise, les {aides MaPrimeRénov'|subventions zone H1c|primes CEE majorées} {financent|couvrent|prennent en charge} entre {25%|30%|un quart à un tiers} du {montant|coût|budget} total.",
    "Le {choix|passage|recours} au triple vitrage à {VILLE} ({CODEPOSTAL}) {est motivé|se justifie|s'explique} par la {classification H1c|rigueur climatique|zone climatique la plus froide} de l'Isère : les {besoins de chauffage|degrés-jours unifiés|DJU} y {dépassent 2 500|atteignent 2 600 à 2 800|sont parmi les plus élevés de France}. Des fenêtres à Uw {≤ 0.8|de 0.7 à 0.9|inférieur à 0.9} {permettent|garantissent|assurent} une {isolation continue|barrière thermique sans faille|étanchéité parfaite} des ouvertures.",
    "La pose de triple vitrage {certifié RGE|par un menuisier qualifié|conforme au DTU 36.5} à {VILLE} {s'inscrit|participe|contribue} dans une {démarche de rénovation globale|stratégie d'amélioration du DPE|logique de performance énergétique}. {Les {ARTISANS_RGE} menuisiers|Parmi les {ARTISANS_RGE} artisans|Avec {ARTISANS_RGE} poseurs} certifiés {du secteur|de votre canton|dans votre commune}, {obtenez|demandez|comparez} des devis {personnalisés|sur mesure|adaptés} intégrant {la dépose totale|le retrait complet de l'ancien dormant|une dépose soignée} pour une {étanchéité maximale|performance optimale|isolation sans compromis}."
  ],
  specialiste: [
    "Vous recherchez un menuisier {spécialiste|expert|professionnel} certifié RGE à {VILLE} pour la pose de vos fenêtres ? {Accédez aux|Débloquez les|Bénéficiez des} aides {locales|départementales|territoriales} de l'Isère et au dispositif MaPrimeRénov' 2026. {Recevez|Obtenez|Comparez} {3|jusqu'à 3|2 à 3} devis {comparatifs|détaillés|chiffrés} gratuits d'artisans {locaux|de votre secteur|du canton de {CANTON}}.",
    "Faites poser vos fenêtres, {baies vitrées|portes-fenêtres|coulissants} et volets roulants {isolants|thermiques} à {VILLE} par un installateur certifié {Qualibat|Qualibat RGE|RGE Éco-Artisan} du 38. {Cumulez|Combinez|Associez} les primes CEE de la zone H1c et {bénéficiez de|profitez de|obtenez} la TVA réduite à 5,5 % {appliquée sur|facturée directement sur|déduite de} vos travaux.",
    "À {VILLE} ({CODEPOSTAL}), le remplacement {d'ouvertures|de menuiseries|de vitrages} par un artisan qualifié {garantit|assure|certifie} le respect du DTU 36.5 de pose et {assure|garantit|valide} l'éligibilité aux {subventions énergétiques|aides à la rénovation|primes nationales}. {Planifiez|Réservez|Demandez} votre visite technique {gratuite|sans engagement|à domicile}.",
    "{Choisir|Sélectionner|Faire appel à} un menuisier certifié RGE à {VILLE} est {indispensable|essentiel|obligatoire} pour {accéder aux|débloquer les|prétendre aux} aides {de l'État|publiques|nationales et locales}. Parmi les {ARTISANS_RGE} {entreprises|artisans|poseurs} qualifiés du canton de {CANTON}, {identifiez|trouvez|comparez} celui qui {maîtrise|connaît|s'adapte aux} les {contraintes|spécificités|exigences} locales de votre {commune|secteur|quartier}.",
    "Le {marché|secteur} de la menuiserie à {VILLE} {compte|recense|regroupe} {ARTISANS_RGE} entreprises labellisées RGE {actives|qualifiées|certifiées} pour le remplacement de {fenêtres|menuiseries extérieures|ouvertures}. {Nos partenaires|Les artisans référencés|Les poseurs certifiés} {interviennent|se déplacent|assurent la pose} sur {l'ensemble du canton|tout le secteur|la totalité de la commune} avec {dépose totale|retrait complet de l'ancien dormant|protocole de dépose intégrale}.",
    "La qualification RGE de votre menuisier à {VILLE} ({CODEPOSTAL}) est la {clé|condition|garantie} pour {cumuler|additionner|empiler} les {subventions|aides|primes} : MaPrimeRénov', CEE {Coup de Pouce|renforcées|bonifiées}, TVA à 5,5 % et éco-PTZ {jusqu'à 50 000 €|sans intérêts|à taux zéro}. {Vérifiez|Contrôlez|Validez} la certification {avant toute signature|au préalable|dès le premier contact}.",
    "{Besoin de remplacer|Envie de changer|Projet de rénovation pour} vos fenêtres à {VILLE} ? Un artisan RGE {du 38|isérois|local} {assure|garantit|offre} : la {conformité DTU 36.5|mise en œuvre normée|pose selon les règles de l'art}, la {garantie décennale|couverture décennale|assurance décennale}, et l'accès {automatique|direct|immédiat} aux {aides de l'ANAH|subventions nationales|primes rénovation énergétique}. {Comparez|Sollicitez|Recevez} 3 devis {sans frais|gratuits|sans engagement}.",
    "À {VILLE}, le {recours|choix} d'un spécialiste de la fenêtre certifié RGE {ne se limite pas|va au-delà|dépasse} à la simple pose : c'est {un accompagnement complet|une expertise globale|un conseil technique et financier} incluant le {diagnostic thermique|bilan des ouvertures|audit d'étanchéité}, le {montage du dossier d'aides|calcul des subventions|chiffrage des primes}, et la {coordination|planification|gestion} du chantier {du début à la fin|de A à Z|de la visite technique à la réception}."
  ]
};

// ============================================================================
// TABLE INTRO — 8 variants avec altitude/EPCI awareness
// ============================================================================

const TABLE_INTRO_POOLS: string[] = [
  "Selon les relevés des menuisiers du canton de {CANTON}, les budgets de pose d'ouvertures à {VILLE} dépendent du choix du matériau (PVC, aluminium, bois ou mixte), de la dépose requise et de l'altitude de {ALTITUDE} m du chantier. Voici la grille tarifaire moyenne posée TTC pour la zone climatique H1c :",
  "Les tarifs de remplacement de fenêtres constatés chez les {ARTISANS_RGE} artisans RGE de {VILLE} ({CODEPOSTAL}) varient selon les dimensions des menuiseries, l'épaisseur du vitrage et le type de dépose. Estimations moyennes TTC fourniture et pose comprises :",
  "Le coût d'installation de fenêtres à {VILLE} reflète les contraintes {climatiques alpines|de la zone H1c|thermiques} du département 38. Les estimations ci-dessous intègrent la dépose totale de l'ancien dormant, conformément aux préconisations du DTU 36.5 :",
  "Les prix de pose de fenêtres observés dans le secteur de {CANTON} tiennent compte de la {qualité des matériaux|performance thermique exigée|certification Uw} et de la logistique propre à une commune située à {ALTITUDE} m d'altitude en Isère :",
  "Pour un chantier standard de remplacement à {VILLE}, les {ARTISANS_RGE} menuisiers qualifiés RGE du {CODEPOSTAL} pratiquent les tarifs suivants. Ces budgets incluent la fourniture, la dépose totale, la pose et la mise en déchetterie des anciennes menuiseries :",
  "Le marché local de {VILLE} affiche des tarifs de menuiserie qui reflètent le positionnement immobilier de la commune ({PRIX_M2} €/m² en moyenne) et les exigences techniques propres à l'altitude de {ALTITUDE} m. Budget indicatif TTC :",
  "Les grilles tarifaires ci-dessous sont issues des chantiers récents réalisés par les menuisiers certifiés RGE intervenant à {VILLE} et dans les communes voisines du canton de {CANTON}. Ils intègrent le surcoût éventuel de logistique montagne :",
  "À {VILLE} ({CODEPOSTAL}), l'investissement dans des menuiseries performantes se situe dans les fourchettes suivantes, ajustées selon le coefficient de difficulté lié à l'altitude ({ALTITUDE} m) et à la structure du bâti local ({PCT_MAISON} % de maisons individuelles) :"
];

// ============================================================================
// ZONED PROFILE CONTENT — replaces static anecdotes
// ============================================================================

function getZonedProfileContent(c: Commune, pageType: string): string {
  const altZone = getAltitudeZone(c);
  const epci = getEPCIKey(c);
  const urban = getUrbanType(c);
  const massif = getMassifRef(c);
  const seed = c.slug + '-profile-' + pageType;

  // PARAGRAPH 1: Geographic & landscape identity (massif-specific)
  const geoBlocks: Record<string, string[]> = {
    'Belledonne': [
      `Nichée sur les contreforts de la chaîne de Belledonne, la commune de {VILLE} bénéficie d'un panorama exceptionnel sur les sommets enneigés du massif cristallin. Cette exposition aux vents d'est et aux précipitations orographiques impose des menuiseries à classement AEV élevé (A*4 E*8 V*C3 minimum) pour résister aux intempéries alpines.`,
      `Adossée au versant occidental de Belledonne, {VILLE} subit l'influence directe du massif : brouillards d'altitude, températures négatives prolongées et enneigement significatif entre novembre et avril. Les fenêtres installées dans ce secteur doivent intégrer des intercalaires Warm Edge et un triple joint de frappe pour garantir l'étanchéité face aux conditions alpines.`
    ],
    'Chartreuse': [
      `Implantée aux portes du massif de la Chartreuse, {VILLE} se distingue par un environnement préalpin boisé où l'humidité hivernale atteint des niveaux élevés. Les menuiseries posées dans ce secteur doivent impérativement intégrer une ventilation contrôlée (entrées d'air hygro B) pour éviter la condensation sur les vitrages sans compromettre l'isolation thermique.`,
      `Le cadre naturel chartroussien de {VILLE} — forêts denses, précipitations soutenues et brumes fréquentes — exige des menuiseries résistantes à l'humidité. Le PVC haute densité à 5 chambres ou le bois traité autoclave classe 3 sont les matériaux de prédilection des menuisiers RGE intervenant dans ce secteur de l'Isère.`
    ],
    'Vercors': [
      `Située en bordure du plateau du Vercors, {VILLE} connaît un microclimat de piémont caractérisé par des inversions thermiques fréquentes en hiver. Les fenêtres doivent faire face à des écarts de température de plus de 30°C entre les nuits glaciales et les après-midi ensoleillés, ce qui soumet les joints et les quincailleries à des contraintes de dilatation importantes.`,
      `L'influence du Vercors sur le climat de {VILLE} se manifeste par un régime de foehn descendant du plateau qui peut provoquer des chutes brutales de température. Cette particularité météorologique justifie la pose de menuiseries à triple joint périphérique et à rupture de pont thermique intégrale sur la totalité du profilé.`
    ],
    'Oisans': [
      `Au cœur de l'Oisans, {VILLE} fait face aux conditions climatiques les plus exigeantes du département de l'Isère : enneigement prolongé, vents catabatiques et gel de longue durée. La pose de fenêtres dans ce territoire de haute montagne requiert des châssis à quincaillerie renforcée acier inoxydable et des vitrages capables de résister à des charges de neige accumulée sur les allèges.`,
      `Le territoire de l'Oisans, où se situe {VILLE}, constitue la zone la plus exposée du département aux rigueurs alpines. Les artisans menuisiers intervenant dans ce secteur doivent maîtriser les techniques spécifiques de pose en montagne : ancrage chimique dans la pierre, compensation des déformations thermiques du cadre, et installation de bavettes alu anti-neige sur les appuis de fenêtre.`
    ],
    'Terres Froides': [
      `Dans la région des Terres Froides, {VILLE} est exposée à un climat de plateau continental, avec des brouillards givrants fréquents entre novembre et mars et des gelées matinales qui peuvent persister jusqu'en mai. Les fenêtres double vitrage à isolation renforcée (VIR) avec un coefficient Uw ≤ 1.2 constituent le minimum recommandé, le triple vitrage étant préconisé pour les façades nord.`,
      `Les Terres Froides de l'Isère, dont {VILLE} fait partie, doivent leur appellation à un microclimat froid et humide marqué par des brouillards persistants. Ces conditions favorisent la condensation sur les vitrages mal isolés et rendent indispensable la pose de menuiseries à intercalaire thermoplastique (Swisspacer ou équivalent) éliminant 100% des ponts thermiques périphériques.`
    ],
    'Vallée du Rhône': [
      `Aux portes de la vallée du Rhône, {VILLE} bénéficie d'un climat de transition entre influences méditerranéennes et continentales. Les étés chauds imposent un contrôle solaire efficace (facteur Sw ≤ 0.35 sur les façades sud et ouest), tandis que les hivers restent suffisamment rigoureux pour justifier un double vitrage à isolation renforcée Uw ≤ 1.3 sur l'ensemble des ouvertures.`,
      `L'implantation de {VILLE} dans le corridor rhodanien influence directement le choix des menuiseries : le mistral et les vents de couloir exercent une pression sur les châssis qui nécessite des quincailleries renforcées et un classement de résistance au vent V*C3 minimum. Le double vitrage à isolation renforcée avec contrôle solaire est le standard adapté à cette zone.`
    ],
    'Bas-Dauphiné': [
      `Le Bas-Dauphiné, où se situe {VILLE}, présente un relief de collines douces et de plaines agricoles soumises à un climat semi-continental. Les habitations, souvent des maisons individuelles des années 1970-1990 avec des fenêtres en bois simple vitrage d'origine, offrent un potentiel de rénovation thermique considérable : le remplacement des menuiseries peut à lui seul faire gagner 2 classes DPE.`,
      `Dans le paysage vallonné du Bas-Dauphiné, {VILLE} se caractérise par un bâti résidentiel pavillonnaire largement construit entre 1960 et 2000, une période où l'isolation des fenêtres n'était pas une priorité. Les menuiseries simple vitrage ou double vitrage de première génération (sans gaz isolant) y sont encore courantes, offrant un gisement de rénovation énergétique majeur.`
    ],
    "vallées de l'Isère": [
      `Située dans les vallées centrales de l'Isère, {VILLE} bénéficie d'une position géographique qui la place au carrefour des influences climatiques des massifs environnants. Les amplitudes thermiques entre été et hiver y sont marquées, ce qui impose des menuiseries polyvalentes capables de bloquer le froid hivernal tout en limitant les surchauffes estivales grâce à un facteur solaire maîtrisé.`,
      `La commune de {VILLE}, inscrite dans le réseau des vallées isèroises, est exposée aux phénomènes d'inversion thermique hivernale typiques du département. Le froid stagnant en fond de vallée provoque une condensation abondante sur les vitrages non conformes. Seuls des vitrages à faible émissivité (couche Low-E) avec gaz argon permettent de maintenir une température de surface intérieure supérieure au point de rosée.`
    ]
  };
  const geoPool = geoBlocks[massif] || geoBlocks["vallées de l'Isère"];
  const geoParagraph = replaceTokens(pick(geoPool, c.slug, 300), c, getDynamicPrices(c), pageType);

  // PARAGRAPH 2: EPCI-specific urban & subsidy context
  const epciBlocks: Record<string, string[]> = {
    metro_grenoble: [
      `Membre de Grenoble-Alpes Métropole, {VILLE} bénéficie du dispositif Mur Mur 3 qui subventionne les rénovations globales incluant le remplacement des fenêtres. La métropole grenobloise a également mis en place des primes locales complémentaires pour les copropriétés engagées dans un plan pluriannuel de travaux (PPPT) thermique. L'ALEC accompagne gratuitement les ménages dans le montage de leur dossier.`,
      `Au sein de la métropole grenobloise, {VILLE} profite d'une dynamique de rénovation énergétique soutenue par les politiques publiques locales. Le programme Mur Mur, spécifique à Grenoble-Alpes Métropole, offre un accompagnement technique et financier renforcé pour le remplacement des fenêtres dans les copropriétés des années 1950-1975, qui représentent une part importante du parc immobilier local.`
    ],
    gresivaudan: [
      `Rattachée à la Communauté de communes du Grésivaudan, {VILLE} s'inscrit dans un territoire dynamique en pleine croissance démographique entre Grenoble et Chambéry. Le Grésivaudan a développé un plan climat-air-énergie territorial (PCAET) qui encourage la rénovation thermique des logements existants, avec des permanences de conseil gratuites assurées par l'AGEDEN pour le remplacement de fenêtres.`,
      `Dans la vallée du Grésivaudan, {VILLE} fait partie d'un bassin résidentiel attractif où le marché immobilier dynamique (environ {PRIX_M2} €/m²) rend la rénovation thermique particulièrement rentable. L'amélioration du DPE par le remplacement des menuiseries peut valoriser un bien de 8 à 15 %, un argument décisif pour les propriétaires envisageant une revente à moyen terme.`
    ],
    voironnais: [
      `Dans le Pays Voironnais, {VILLE} bénéficie d'un tissu artisanal de menuiserie bien structuré. La communauté d'agglomération a signé un contrat de transition écologique incluant des objectifs chiffrés de rénovation thermique des logements. L'AGEDEN assure des permanences bimensuelles pour accompagner les propriétaires voironnais dans le financement du remplacement de leurs fenêtres.`,
      `Le Pays Voironnais, dont {VILLE} fait partie, se caractérise par un bâti majoritairement pavillonnaire construit entre 1970 et 2000. Ces maisons individuelles, souvent équipées de fenêtres en bois ou PVC de première génération, constituent un gisement prioritaire de rénovation énergétique. Les menuisiers RGE du secteur proposent des solutions de remplacement intégral adaptées à ces typologies constructives.`
    ],
    capi: [
      `Au sein de la CAPI (Communauté d'Agglomération Porte de l'Isère), {VILLE} accède à un programme territorial de soutien à la rénovation thermique. La CAPI a mis en place un dispositif d'aide complémentaire à MaPrimeRénov' pour les propriétaires occupants à revenus modestes, couvrant jusqu'à 15 % supplémentaires du coût des travaux de remplacement de fenêtres.`,
      `La Communauté d'Agglomération Porte de l'Isère, à laquelle {VILLE} est rattachée, concentre un parc de logements collectifs des années 1960-1980 dans les quartiers anciens de Bourgoin-Jallieu et L'Isle-d'Abeau. Les syndicats de copropriété de ce secteur engagent de plus en plus de programmes de rénovation des menuiseries extérieures, soutenus par les aides CAPI et les primes CEE.`
    ],
    vienne_condrieu: [
      `L'agglomération Vienne Condrieu, dont {VILLE} fait partie, possède un patrimoine bâti riche mêlant architecture gallo-romaine, médiévale et industrielle du XIXe siècle. Les contraintes architecturales sont fortes dans les secteurs protégés, où les Architectes des Bâtiments de France (ABF) imposent des menuiseries en bois à moulurations traditionnelles ou en aluminium à teintes sourdes reproduisant l'aspect du bois ancien.`,
      `Située dans le périmètre de Vienne Condrieu Agglomération, {VILLE} bénéficie de la proximité de la vallée du Rhône et de son réseau de chauffage urbain. Le remplacement des fenêtres dans ce secteur s'inscrit souvent dans une démarche globale de réduction de la facture de chauffage, en complément du raccordement au réseau de chaleur ou de l'installation d'une pompe à chaleur.`
    ],
    bievre_rhone: [
      `La Communauté de communes Entre Bièvre et Rhône, où se situe {VILLE}, couvre un territoire rural et périurbain caractérisé par un habitat individuel dispersé. Les maisons de village en pierre et les pavillons des lotissements des années 1980-2000 constituent l'essentiel du parc à rénover. L'AGEDEN intervient dans ce secteur avec des permanences mensuelles de conseil en rénovation thermique.`,
      `Dans le territoire Bièvre-Rhône, {VILLE} se distingue par un bâti rural traditionnel où les fenêtres en bois simple vitrage sont encore fréquentes dans les maisons antérieures à 1975. Le remplacement de ces menuiseries par des châssis PVC ou mixte bois-alu à double vitrage renforcé permet des gains de confort considérables et une économie de chauffage pouvant atteindre 30 % sur la facture annuelle.`
    ],
    est_lyonnais: [
      `Commune iséroise rattachée à l'aire d'influence de la métropole lyonnaise, {VILLE} connaît une pression immobilière soutenue par la proximité de l'aéroport Lyon-Saint Exupéry et des pôles d'activité de l'Est lyonnais. La rénovation des fenêtres dans ce secteur est un levier de valorisation patrimoniale d'autant plus efficace que le marché immobilier y est dynamique ({PRIX_M2} €/m²).`,
      `Le secteur Est lyonnais, dont {VILLE} fait partie côté isérois, se caractérise par un développement urbain rapide des années 1990-2010 avec un bâti relativement récent. Les menuiseries d'origine, souvent en PVC blanc standard avec double vitrage de première génération (Ug 2.8), commencent à montrer des signes de vieillissement et méritent un remplacement par des vitrages à isolation renforcée (Ug ≤ 1.1).`
    ],
    oisans_smvic: [
      `Commune du territoire Oisans / Saint-Marcellin Vercors Isère, {VILLE} s'inscrit dans un paysage montagnard ou de piémont qui impose des contraintes logistiques spécifiques aux chantiers de menuiserie : accès parfois limité en hiver, délais de livraison allongés et nécessité de menuiseries adaptées aux charges climatiques alpines (neige, gel, vent).`,
      `Le territoire couvert par la communauté de communes de l'Oisans et Saint-Marcellin Vercors Isère, dont fait partie {VILLE}, se distingue par une grande diversité d'altitudes et de microclimats. Les menuisiers RGE intervenant dans ce secteur doivent adapter leurs préconisations au cas par cas, en tenant compte de l'exposition, de l'altitude exacte et de la typologie constructive de chaque habitation.`
    ]
  };
  const epciPool = epciBlocks[epci] || epciBlocks.oisans_smvic;
  const epciParagraph = replaceTokens(pick(epciPool, c.slug, 400), c, getDynamicPrices(c), pageType);

  // PARAGRAPH 3: Construction epoch & renovation potential (urban-type specific)
  const epochBlocks: Record<UrbanType, string[]> = {
    dense_urban: [
      `Le parc immobilier de {VILLE} compte environ {LOGEMENTS} logements, dont {PCT_MAISON} % de maisons individuelles. La forte proportion de copropriétés datant des Trente Glorieuses (1945-1975) signifie que de nombreux immeubles sont encore équipés de fenêtres d'origine en bois simple vitrage ou en aluminium sans rupture de pont thermique. La rénovation de ces menuiseries est éligible au dispositif MaPrimeRénov' Copropriétés.`,
      `Avec environ {LOGEMENTS} logements concentrés sur son territoire, {VILLE} présente un tissu urbain dense dominé par les immeubles collectifs. Les copropriétés construites avant 1974 (date de la première réglementation thermique) constituent la cible prioritaire de rénovation : leurs fenêtres obsolètes sont responsables de 20 à 25 % des déperditions thermiques de l'enveloppe.`
    ],
    periurbain: [
      `Le tissu périurbain de {VILLE}, composé d'environ {LOGEMENTS} logements dont {PCT_MAISON} % de maisons individuelles, s'est majoritairement développé entre 1975 et 2005. Les menuiseries de cette période — PVC blanc standard avec double vitrage à air (Ug 2.8-3.0) — ont atteint leur fin de vie technique après 25-30 ans d'usage. Leur remplacement par des vitrages à gaz argon (Ug ≤ 1.1) divise par trois les pertes thermiques des ouvertures.`,
      `{VILLE} s'est développée selon un modèle périurbain typique de l'Isère, avec des lotissements pavillonnaires successifs construits au fil des décennies. Les maisons des années 1980, les plus nombreuses, sont équipées de fenêtres en PVC de première génération dont l'étanchéité a diminué. Leur remplacement représente le meilleur rapport coût/efficacité pour l'amélioration du DPE.`
    ],
    rural_residentiel: [
      `Le bâti de {VILLE} ({LOGEMENTS} logements, {PCT_MAISON} % de maisons) mêle des constructions traditionnelles dauphinoises en pierre ou pisé et des pavillons résidentiels plus récents. Les maisons anciennes, souvent dotées de fenêtres à petits bois en bois massif, requièrent un remplacement à l'identique pour respecter l'harmonie architecturale, tandis que les pavillons des années 1970-1990 peuvent accueillir du PVC ou de l'aluminium moderne.`,
      `Avec un patrimoine bâti majoritairement résidentiel ({PCT_MAISON} % de maisons individuelles sur {LOGEMENTS} logements), {VILLE} offre un potentiel de rénovation des fenêtres considérable. Les habitations rurales antérieures à 1975 sont souvent équipées de menuiseries en bois sans aucun vitrage isolant, ce qui génère des pertes thermiques de l'ordre de 40 W/m² de baie — soit 5 fois plus qu'une fenêtre moderne.`
    ],
    montagne_rural: [
      `L'habitat montagnard de {VILLE} ({ALTITUDE} m), constitué de chalets traditionnels en bois et pierre et de résidences plus contemporaines, impose des exigences spécifiques en matière de menuiserie : résistance aux charges de neige sur les allèges, étanchéité renforcée face aux vents d'altitude et quincaillerie inoxydable pour résister au gel-dégel. Les {ARTISANS_RGE} menuisiers RGE du secteur maîtrisent ces contraintes de montagne.`,
      `À {ALTITUDE} m d'altitude, le parc bâti de {VILLE} est soumis à des cycles de gel-dégel intensifs qui accélèrent le vieillissement des joints et des quincailleries de fenêtres. Le remplacement périodique des menuiseries (tous les 20-25 ans en montagne contre 30-35 en plaine) fait partie de l'entretien courant des habitations de ce territoire.`
    ]
  };
  const epochParagraph = replaceTokens(pick(epochBlocks[urban], c.slug, 500), c, getDynamicPrices(c), pageType);

  return `${geoParagraph}\n\n${epciParagraph}\n\n${epochParagraph}`;
}

// ============================================================================
// DYNAMIC FAQ — 15+ questions per type, 5-6 selected per commune
// ============================================================================

interface FAQTemplate {
  q: string;
  a: string;
  /** Conditions for this FAQ to be eligible */
  conditions?: {
    altMin?: number;
    altMax?: number;
    urban?: UrbanType[];
    epci?: string[];
    housing?: HousingType[];
  };
}

function getDynamicFAQ(c: Commune, pageType: string): { question: string; answer: string }[] {
  const prices = getDynamicPrices(c);
  const alt = c.altitude || 240;
  const altZone = getAltitudeZone(c);
  const urban = getUrbanType(c);
  const epci = getEPCIKey(c);
  const housing = getHousingType(c);

  const allFaqs: Record<string, FAQTemplate[]> = {
    performance: [
      {
        q: "Quel coefficient Uw est recommandé pour des fenêtres à {VILLE} ({ALTITUDE} m) ?",
        a: `Pour ${c.nom} situé à ${alt} m d'altitude en zone H1c, le coefficient Uw recommandé est ${alt > 500 ? '≤ 0.9 W/m².K (triple vitrage)' : '≤ 1.3 W/m².K en double vitrage renforcé'} sur les façades les plus exposées. ${alt > 500 ? 'L\'altitude de votre commune justifie le surcoût du triple vitrage qui se rentabilise plus rapidement grâce aux économies de chauffage accrues.' : 'Un triple vitrage (Uw 0.8) est recommandé sur les ouvertures nord pour limiter l\'effet de paroi froide.'}`
      },
      {
        q: "Combien coûte le remplacement de fenêtres à {VILLE} en 2026 ?",
        a: `À ${c.nom}, le budget moyen pour le remplacement d'une fenêtre PVC double vitrage se situe entre ${prices.pvcDouble.min} et ${prices.pvcDouble.max} € TTC posée. Pour du triple vitrage PVC, comptez entre ${prices.pvcTriple.min} et ${prices.pvcTriple.max} €. Ces tarifs incluent la dépose totale de l'ancien dormant et reflètent le marché local du canton de ${c.canton || c.nom}.`
      },
      {
        q: "Quelles aides sont disponibles pour changer ses fenêtres à {VILLE} en 2026 ?",
        a: `Les propriétaires de ${c.nom} (${c.codePostal}) peuvent cumuler : MaPrimeRénov' 2026 (jusqu'à 100 €/fenêtre selon revenus), les primes CEE bonifiées zone H1c, l'éco-PTZ jusqu'à 50 000 € à taux zéro, et la TVA réduite à 5,5 %. ${epci === 'metro_grenoble' ? 'Le dispositif Mur Mur de Grenoble Métropole ajoute une aide supplémentaire pour les rénovations globales.' : epci === 'capi' ? 'La CAPI propose une aide complémentaire pour les ménages modestes.' : 'L\'AGEDEN assure des consultations gratuites pour optimiser votre plan de financement.'}`
      },
      {
        q: "Faut-il une dépose totale ou partielle des fenêtres à {VILLE} ?",
        a: `À ${c.nom}, la dépose totale est fortement recommandée par les ${c.menuisiersRGE || 3} menuisiers RGE du secteur. Elle consiste à retirer l'ancien cadre pour sceller le nouveau dormant directement dans la maçonnerie. ${urban === 'montagne_rural' ? 'En montagne, cette technique est indispensable pour garantir l\'étanchéité face aux infiltrations de neige et de vent.' : urban === 'dense_urban' ? 'Dans les copropriétés, elle élimine 100 % des ponts thermiques périphériques souvent masqués par les anciens habillages.' : 'Elle garantit une étanchéité parfaite (classement AEV optimal) et supprime les ponts thermiques cachés.'}`
      },
      {
        q: "Combien de temps dure un chantier de remplacement de fenêtres à {VILLE} ?",
        a: `Après la prise de cotes, la fabrication sur mesure prend 4 à 8 semaines. La pose chez vous à ${c.nom} dure 1 à 2 jours pour un logement complet (5-8 fenêtres). ${altZone === 'montagne' || altZone === 'piemont' ? 'En altitude, prévoyez un délai supplémentaire de livraison en raison des contraintes d\'accès et planifiez les travaux entre mai et octobre.' : 'Planifiez idéalement entre avril et octobre pour éviter d\'ouvrir l\'habitat par temps froid.'}`
      },
      {
        q: "PVC, aluminium ou bois : quel matériau choisir pour ses fenêtres à {VILLE} ?",
        a: `Le choix du matériau à ${c.nom} dépend de votre budget et de l'esthétique recherchée. Le PVC (${prices.pvcDouble.min}-${prices.pvcDouble.max} €) offre le meilleur rapport performance/prix. L'aluminium (${prices.aluTriple.min}-${prices.aluTriple.max} €) convient aux grandes baies. Le bois (${prices.boisTriple.min}-${prices.boisTriple.max} €) est ${housing === 'collectif' ? 'parfois imposé par les ABF en centre-ville.' : 'idéal pour les maisons traditionnelles dauphinoises.'} Le mixte bois-alu combine les avantages des deux.`
      },
      {
        q: "Le remplacement de fenêtres améliore-t-il le DPE de mon logement à {VILLE} ?",
        a: `Oui, de manière significative. À ${c.nom}, le remplacement de simples vitrages ou de double vitrages anciens (avant 2000) par des menuiseries Uw ≤ 1.3 permet de gagner 1 à 2 classes DPE. ${getPriceSegmentKey(c) === 'premium' || getPriceSegmentKey(c) === 'dynamique' ? `Avec un marché immobilier à ${c.prixM2Moyen?.toLocaleString('fr-FR')} €/m², cette amélioration peut valoriser votre bien de 8 à 15 %.` : 'Cette amélioration réduit aussi la consommation de chauffage de 15 à 25 % par an.'}`
      },
      {
        q: "Combien d'artisans RGE peuvent intervenir à {VILLE} ?",
        a: `Le canton de ${c.canton || c.nom} compte environ ${c.menuisiersRGE || 3} entreprises labellisées RGE qualifiées pour la pose de menuiseries extérieures. Nous recommandons de comparer au minimum 3 devis pour obtenir le meilleur rapport qualité/prix. Vérifiez la validité du certificat RGE sur l'annuaire officiel France Rénov' avant de signer.`
      },
      {
        q: "Les fenêtres de {VILLE} doivent-elles respecter des règles d'urbanisme ?",
        a: `Oui. À ${c.nom}, le Plan Local d'Urbanisme (PLU) peut imposer des contraintes sur la couleur, la forme et le matériau des menuiseries, surtout en zone protégée ou en centre ancien. ${housing === 'collectif' ? 'En copropriété, l\'accord du syndic est obligatoire car les fenêtres font partie de l\'aspect extérieur de l\'immeuble.' : 'Pour les maisons individuelles, une déclaration préalable de travaux est nécessaire si vous modifiez l\'aspect extérieur.'} Renseignez-vous auprès du service urbanisme de votre mairie.`
      },
      // Altitude-specific FAQs
      {
        q: "Le triple vitrage est-il nécessaire à {ALTITUDE} m d'altitude à {VILLE} ?",
        a: `À ${alt} m d'altitude, ${alt > 600 ? 'le triple vitrage est fortement recommandé sur toutes les façades pour résister aux températures négatives prolongées' : alt > 400 ? 'le triple vitrage est conseillé sur les façades nord et est, le double vitrage renforcé suffisant au sud' : 'le double vitrage à isolation renforcée (Uw ≤ 1.2) est suffisant sur la plupart des orientations'}. Le surcoût moyen de 20 % par rapport au double est compensé par des économies de chauffage ${alt > 600 ? 'pouvant atteindre 40 % sur la facture annuelle.' : 'de l\'ordre de 15 à 25 %.'}`,
        conditions: { altMin: 350 }
      },
      {
        q: "Comment éviter la condensation sur les fenêtres à {VILLE} ?",
        a: `La condensation sur les vitrages à ${c.nom} est liée à ${alt > 500 ? 'l\'écart thermique entre l\'intérieur chauffé et les températures extérieures négatives en altitude' : 'l\'humidité ambiante et un vitrage insuffisamment isolant'}. La solution passe par l'installation de vitrages à faible émissivité (couche Low-E) avec gaz argon, qui maintiennent la température de la face intérieure du verre au-dessus du point de rosée. L'ajout d'entrées d'air hygro B sur les fenêtres assure le renouvellement d'air sans déperdition excessive.`,
        conditions: { altMin: 200 }
      },
      // Urban-specific FAQs
      {
        q: "Comment remplacer les fenêtres d'une copropriété à {VILLE} ?",
        a: `En copropriété à ${c.nom}, le remplacement des fenêtres doit être voté en assemblée générale (majorité simple ou absolue selon le règlement). Le dispositif MaPrimeRénov' Copropriétés permet de financer collectivement les travaux. ${epci === 'metro_grenoble' ? 'Le programme Mur Mur de la métropole grenobloise accompagne spécifiquement les copropriétés dans ce processus.' : 'L\'AGEDEN peut intervenir en AG pour présenter les solutions techniques et financières aux copropriétaires.'}`,
        conditions: { housing: ['collectif', 'mixte'] }
      },
      {
        q: "Quelle est la meilleure période pour remplacer ses fenêtres à {VILLE} ?",
        a: `À ${c.nom} (${alt} m), la période optimale de pose se situe ${alt > 600 ? 'entre mai et septembre, en dehors de la période d\'enneigement' : 'entre avril et octobre, lorsque les températures permettent une prise optimale des mastics d\'étanchéité'}. Évitez l'hiver car l'ouverture des baies par temps froid crée un inconfort important et nuit à la qualité de pose des joints extérieurs.`
      }
    ],
    triple: [
      {
        q: "Le triple vitrage est-il vraiment rentable à {VILLE} ({ALTITUDE} m) ?",
        a: `Oui, ${alt > 500 ? 'particulièrement à ' + c.nom + ' situé à ' + alt + ' m d\'altitude' : 'y compris en plaine à ' + c.nom}. Le surcoût de ${alt > 500 ? '18 à 22 %' : '20 à 25 %'} par rapport au double vitrage se rentabilise en ${alt > 700 ? 'moins de 5 ans' : alt > 400 ? '5 à 7 ans' : '7 à 9 ans'} grâce à la réduction de la facture de chauffage. ${alt > 500 ? 'L\'altitude de votre commune amplifie les économies car les besoins de chauffage y sont 30 à 50 % supérieurs à la plaine.' : 'Sur les façades nord, le triple vitrage élimine totalement l\'effet de paroi froide.'}`
      },
      {
        q: "Le triple vitrage bloque-t-il les apports solaires en hiver à {VILLE} ?",
        a: `Le triple vitrage moderne intègre des couches Low-E sélectives qui optimisent le facteur solaire (Sw ≥ 0.35) et la transmission lumineuse (Tl ≥ 55 %). ${altZone === 'montagne' || altZone === 'piemont' ? 'En montagne à ' + c.nom + ', l\'ensoleillement hivernal reste limité : la priorité est de conserver la chaleur intérieure, ce que le triple vitrage fait excellemment.' : 'À ' + c.nom + ', le triple vitrage capte suffisamment de chaleur solaire en journée tout en empêchant les fuites de calories pendant les longues nuits d\'hiver.'}`
      },
      {
        q: "Quels gaz isolants utiliser pour le triple vitrage en Isère ?",
        a: `L'argon est le gaz standard (90 % des installations en Isère) avec un excellent rapport performance/prix. ${alt > 600 ? 'À ' + c.nom + ' (' + alt + ' m), le krypton peut être envisagé pour les pièces les plus exposées : son pouvoir isolant est 40 % supérieur à l\'argon, mais son coût est 3 à 4 fois plus élevé. L\'argon reste le choix le plus rationnel pour la majorité des ouvertures.' : 'Le krypton, 40 % plus isolant mais 3 fois plus cher, n\'est économiquement justifié qu\'au-dessus de 600 m d\'altitude ou sur les façades nord très exposées.'}`
      },
      {
        q: "Le poids du triple vitrage pose-t-il un problème à {VILLE} ?",
        a: `Un triple vitrage pèse environ 30 kg/m² contre 20 kg/m² pour du double. Les menuisiers RGE de ${c.nom} équipent les châssis de paumelles renforcées en acier et de quincailleries de sécurité dimensionnées pour ce poids. ${urban === 'montagne_rural' ? 'En montagne, les profilés sont systématiquement renforcés en acier pour résister aux contraintes de vent et de neige combinées au poids du vitrage.' : 'Sur les grandes baies (largeur > 1.40 m), le PVC renforcé acier ou l\'aluminium à rupture de pont thermique sont préférés au PVC standard.'}`
      },
      {
        q: "Quelle différence de prix entre double et triple vitrage à {VILLE} ?",
        a: `À ${c.nom}, une fenêtre PVC double vitrage renforcé coûte entre ${prices.pvcDouble.min} et ${prices.pvcDouble.max} € TTC posée, contre ${prices.pvcTriple.min} à ${prices.pvcTriple.max} € pour du triple vitrage PVC. Le surcoût de ${Math.round((prices.pvcTriple.min / prices.pvcDouble.min - 1) * 100)} à ${Math.round((prices.pvcTriple.max / prices.pvcDouble.max - 1) * 100)} % est compensé par les aides MaPrimeRénov' majorées pour le triple vitrage en zone H1c.`
      },
      {
        q: "Le triple vitrage est-il adapté aux façades sud à {VILLE} ?",
        a: `${alt > 500 ? 'À ' + c.nom + ' (' + alt + ' m), le triple vitrage est recommandé sur toutes les façades, y compris au sud.' : 'Au sud à ' + c.nom + ', un double vitrage à isolation renforcée avec contrôle solaire (Sw 0.45-0.50) peut être préféré'} pour maximiser les apports solaires gratuits en hiver. ${alt > 500 ? 'Les gains de chaleur solaire sont limités par la durée d\'ensoleillement réduite en altitude, et le triple vitrage conserve mieux la chaleur accumulée.' : 'Le triple vitrage au sud reste pertinent si votre objectif est le label Passivhaus ou BBC Rénovation.'}`
      },
      {
        q: "Quel intercalaire choisir pour le triple vitrage à {VILLE} ?",
        a: `L'intercalaire Warm Edge de type Swisspacer est le standard recommandé par les menuisiers RGE de ${c.nom}. Cet espaceur thermoplastique réduit la conductivité du bord du vitrage de 75 % par rapport à un intercalaire aluminium classique. ${alt > 400 ? 'À ' + alt + ' m d\'altitude, ce choix est critique car c\'est au niveau du bord du vitrage que se forme la condensation en premier. Un intercalaire performant élimine ce phénomène.' : 'Le gain en confort et en performance DPE justifie le surcoût modéré de cet intercalaire.'}`
      },
      {
        q: "Le triple vitrage résiste-t-il au gel intense en Isère ?",
        a: `Absolument. Le triple vitrage est conçu pour des écarts thermiques de plus de 50°C (de -20°C extérieur à +20°C intérieur). ${altZone === 'montagne' ? 'À ' + c.nom + ', les fabricants recommandent un vitrage 4/16/4/16/4 mm avec double lame d\'argon pour les conditions les plus sévères.' : 'Les vitrages posés à ' + c.nom + ' sont dimensionnés pour résister à des températures allant jusqu\'à -15°C sans déformation ni perte d\'étanchéité du joint de vitrage.'} La garantie fabricant couvre généralement 10 ans pour le gaz isolant et 15 ans pour le vitrage.`
      },
      {
        q: "Peut-on poser du triple vitrage sur d'anciennes menuiseries à {VILLE} ?",
        a: `Non, la pose en rénovation sur dormant existant n'est pas recommandée pour le triple vitrage. Le poids supplémentaire (30 kg/m² contre 20 kg/m²) exige un dormant dimensionné pour cette charge. À ${c.nom}, les ${c.menuisiersRGE || 3} menuisiers RGE du secteur pratiquent systématiquement la dépose totale, ce qui garantit un ancrage sûr et l'élimination des ponts thermiques périphériques.`
      },
      {
        q: "Le triple vitrage améliore-t-il l'isolation phonique à {VILLE} ?",
        a: `${urban === 'dense_urban' || urban === 'periurbain' ? 'À ' + c.nom + ', l\'isolation phonique est souvent aussi importante que l\'isolation thermique en raison du bruit de circulation.' : 'Même en zone calme à ' + c.nom + ', l\'isolation phonique est un bonus appréciable.'} Le triple vitrage offre un affaiblissement acoustique Rw de 35 à 40 dB, contre 30-32 dB pour le double. Pour une isolation phonique maximale, les menuisiers recommandent un vitrage asymétrique (ex: 6/14/4/14/4 mm) qui brise les fréquences de résonance.`
      }
    ],
    specialiste: [
      {
        q: "Comment vérifier qu'un menuisier de {VILLE} est bien certifié RGE ?",
        a: `Consultez l'annuaire officiel France Rénov' (france-renov.gouv.fr) ou le site Qualibat. La certification RGE de votre menuisier à ${c.nom} doit être active dans le domaine « Menuiserie extérieure - Isolation thermique » à la date de signature du devis. Demandez une copie du certificat et vérifiez sa validité. ${epci === 'metro_grenoble' ? 'Les conseillers de l\'ALEC peuvent confirmer la qualification des artisans partenaires du programme Mur Mur.' : 'L\'AGEDEN tient une liste actualisée des artisans RGE par secteur géographique en Isère.'}`
      },
      {
        q: "Quelles aides locales existent pour les fenêtres à {VILLE} ?",
        a: getEPCISubsidiesAnswer(c)
      },
      {
        q: "Quel est le délai d'intervention pour un chantier de fenêtres à {VILLE} ?",
        a: `Après la visite technique et la prise de cotes à ${c.nom}, la fabrication sur mesure en usine prend ${alt > 600 ? '6 à 10 semaines (délai allongé pour les profilés renforcés montagne)' : '4 à 8 semaines'}. La pose dure ${housing === 'collectif' ? '2 à 4 jours pour un appartement complet, en coordination avec le syndic de copropriété' : '1 à 2 jours pour une maison individuelle standard de 5 à 8 fenêtres'}. ${alt > 600 ? 'Attention : en période hivernale, les délais peuvent être allongés en raison des conditions d\'accès.' : ''}`
      },
      {
        q: "Comment se déroule la visite technique du menuisier à {VILLE} ?",
        a: `Le menuisier RGE se déplace gratuitement à ${c.nom} pour : mesurer chaque ouverture au millimètre (hauteur, largeur, allège, feuillure), vérifier l'état de la maçonnerie et du dormant existant, évaluer les contraintes d'accès ${alt > 500 ? '(important en zone montagne pour la logistique de livraison)' : ''}, et recommander le type de vitrage adapté à chaque orientation. ${housing === 'collectif' ? 'En copropriété, il vérifie aussi la compatibilité avec le cahier des charges de l\'immeuble.' : 'Pour les maisons anciennes, il inspecte les linteaux et les appuis de fenêtre pour anticiper d\'éventuels travaux de maçonnerie.'}`
      },
      {
        q: "Faut-il comparer plusieurs devis à {VILLE} ?",
        a: `Oui, c'est indispensable. Avec ${c.menuisiersRGE || 3} artisans RGE actifs dans le secteur de ${c.nom}, comparer au minimum 3 devis vous permet d'identifier le meilleur rapport qualité/prix. Les écarts de tarif pour un même chantier peuvent atteindre 25 à 35 %. Vérifiez que chaque devis détaille : le coefficient Uw, le type de gaz isolant, la technique de dépose, et le montant de la garantie décennale.`
      },
      {
        q: "La TVA réduite s'applique-t-elle à {VILLE} ?",
        a: `Oui, le remplacement de fenêtres à ${c.nom} (${c.codePostal}) bénéficie de la TVA à 5,5 % (au lieu de 20 %) à condition que le logement ait plus de 2 ans et que les travaux soient réalisés par un professionnel. Cette TVA réduite s'applique à la fourniture ET à la pose, et se cumule avec MaPrimeRénov' et les primes CEE.`
      },
      {
        q: "Quel est le montant de l'éco-PTZ pour des fenêtres à {VILLE} ?",
        a: `L'éco-prêt à taux zéro est accessible sans conditions de revenus à ${c.nom}. Pour le seul remplacement de fenêtres, le plafond est de 15 000 € remboursables sur 15 ans. Si vous combinez les fenêtres avec d'autres travaux (isolation murs, chauffage), le plafond monte à 50 000 €. ${epci === 'metro_grenoble' ? 'La métropole grenobloise propose également des prêts bonifié pour les rénovations globales.' : 'Certaines banques partenaires de France Rénov\' proposent des taux préférentiels pour les travaux en zone H1c.'}`
      },
      {
        q: "Les menuisiers RGE de {VILLE} posent-ils aussi les volets ?",
        a: `Oui, les artisans certifiés RGE de ${c.nom} proposent généralement une prestation complète : fenêtres, portes-fenêtres, baies vitrées et volets roulants isolants (${prices.voletIsolant.min}-${prices.voletIsolant.max} € TTC posé). L'installation conjointe fenêtres + volets est recommandée car elle permet une économie de 10 à 15 % sur la main-d'œuvre et optimise l'étanchéité de l'ensemble.`
      },
      {
        q: "Quelle garantie offre un menuisier RGE à {VILLE} ?",
        a: `Un menuisier RGE intervenant à ${c.nom} doit fournir : une garantie décennale couvrant les défauts de pose pendant 10 ans, une garantie biennale sur les mécanismes (quincaillerie, joints), et la garantie fabricant sur les vitrages (10 à 15 ans selon les marques). ${housing === 'collectif' ? 'En copropriété, la garantie engage le menuisier vis-à-vis du syndicat des copropriétaires.' : 'Conservez précieusement les attestations et factures pour faire valoir ces garanties.'}`
      },
      {
        q: "Un menuisier RGE peut-il refuser un chantier à {VILLE} ?",
        a: `Un artisan peut refuser si les conditions d'accès sont incompatibles avec ses moyens logistiques ${alt > 600 ? '(fréquent en altitude à ' + c.nom + ' pendant l\'hiver)' : ''}, si la maçonnerie présente des désordres nécessitant des travaux préalables, ou si le délai demandé est irréaliste. Dans ce cas, nous vous orientons vers d'autres menuisiers RGE du secteur de ${c.canton || c.nom}.`
      }
    ]
  };

  const pool = allFaqs[pageType] || allFaqs.performance;

  // Filter by conditions
  const eligible = pool.filter(faq => {
    if (!faq.conditions) return true;
    const cond = faq.conditions;
    if (cond.altMin && alt < cond.altMin) return false;
    if (cond.altMax && alt > cond.altMax) return false;
    if (cond.urban && !cond.urban.includes(urban)) return false;
    if (cond.epci && !cond.epci.includes(epci)) return false;
    if (cond.housing && !cond.housing.includes(housing)) return false;
    return true;
  });

  // Select 5-6 FAQs deterministically
  const count = 5 + (hashMulti(c.slug, 700) % 2); // 5 or 6
  const selected = pickN(eligible, c.slug, 800 + (pageType === 'triple' ? 100 : pageType === 'specialiste' ? 200 : 0), count);

  return selected.map(faq => ({
    question: replaceTokens(faq.q, c, getDynamicPrices(c), pageType),
    answer: faq.a // Already computed with commune data inline
  }));
}

function getEPCISubsidiesAnswer(c: Commune): string {
  const epci = getEPCIKey(c);
  const base = `À ${c.nom} (${c.codePostal}), vous pouvez cumuler les aides nationales (MaPrimeRénov', CEE, éco-PTZ, TVA 5,5 %).`;
  const specifics: Record<string, string> = {
    metro_grenoble: `${base} La métropole grenobloise ajoute le dispositif Mur Mur 3 qui subventionne les rénovations globales incluant les fenêtres, avec un accompagnement gratuit par l'ALEC pour le montage du dossier.`,
    gresivaudan: `${base} La communauté du Grésivaudan propose des permanences AGEDEN gratuites pour optimiser votre plan de financement et identifier d'éventuelles aides régionales Auvergne-Rhône-Alpes.`,
    voironnais: `${base} Le Pays Voironnais organise des ateliers collectifs de conseil en rénovation et l'AGEDEN assure des permanences bimensuelles pour accompagner les propriétaires.`,
    capi: `${base} La CAPI (Porte de l'Isère) propose une aide complémentaire pouvant couvrir 15 % du reste à charge pour les ménages modestes, en plus des aides nationales.`,
    vienne_condrieu: `${base} L'agglomération Vienne Condrieu dispose d'un Espace Info Énergie qui aide à identifier les aides départementales et régionales cumulables.`,
    bievre_rhone: `${base} L'AGEDEN intervient dans le secteur Bièvre-Rhône avec des permanences mensuelles de conseil gratuit en rénovation thermique.`,
    est_lyonnais: `${base} Les communes isèroises proches de Lyon peuvent bénéficier des programmes de rénovation de la métropole lyonnaise via l'ALEC Lyon.`,
    oisans_smvic: `${base} L'AGEDEN assure des permanences itinérantes dans les territoires de montagne et les vallées, adaptant ses conseils aux contraintes spécifiques d'altitude.`
  };
  return specifics[epci] || specifics.oisans_smvic;
}

// ============================================================================
// DYNAMIC POSE STEPS — altitude/housing-type adaptive
// ============================================================================

function getDynamicPoseSteps(c: Commune): { title: string; description: string }[] {
  const alt = c.altitude || 240;
  const urban = getUrbanType(c);
  const housing = getHousingType(c);

  const steps: { title: string; description: string }[] = [];

  // Step 1: Visite technique (always, but content varies)
  if (urban === 'dense_urban' || housing === 'collectif') {
    steps.push({
      title: "Visite technique et diagnostic en copropriété",
      description: `Un menuisier RGE du secteur de ${c.nom} se déplace pour mesurer au millimètre chaque ouverture (hauteur, largeur, allège, profondeur de feuillure). En copropriété, il vérifie la compatibilité avec le règlement de l'immeuble et les éventuelles prescriptions des ABF.`
    });
  } else if (urban === 'montagne_rural') {
    steps.push({
      title: "Reconnaissance du site et prise de cotes en altitude",
      description: `Le menuisier se déplace à ${c.nom} (${alt} m) pour mesurer vos ouvertures, évaluer les conditions d'accès au chantier (véhicule, portage, étages) et vérifier la résistance de la maçonnerie d'appui. En montagne, cette visite préalable est cruciale pour anticiper la logistique de livraison des menuiseries.`
    });
  } else {
    steps.push({
      title: "Visite technique et prise de cotes à domicile",
      description: `Un menuisier RGE de ${c.nom} se déplace gratuitement pour mesurer au millimètre les dimensions de vos ouvertures (hauteur, largeur, allège, profondeur de feuillure) et vérifier l'état de la maçonnerie existante avant de lancer la fabrication sur mesure.`
    });
  }

  // Step 2: Access/prep (altitude-specific)
  if (alt > 600) {
    steps.push({
      title: "Logistique montagne et préparation du chantier",
      description: `Organisation de la livraison des menuiseries sur le site à ${alt} m d'altitude : vérification des accès routiers, réservation du camion-grue si nécessaire, et planification des jours de pose en fonction de la météo alpine. Protection des sols et des murs intérieurs avant le début de la dépose.`
    });
  } else if (housing === 'collectif') {
    steps.push({
      title: "Coordination syndic et mise en sécurité",
      description: `Information des copropriétaires voisins, mise en place des protections dans les parties communes de l'immeuble (hall, escalier), et installation du balisage de sécurité en pied de façade à ${c.nom}. Le menuisier coordonne les horaires d'intervention avec le syndic.`
    });
  } else {
    steps.push({
      title: "Préparation du chantier et protection",
      description: `Protection des sols, des meubles et des murs intérieurs adjacents aux fenêtres. Mise en place d'un espace de travail propre et sécurisé pour la dépose et la pose des nouvelles menuiseries à ${c.nom}.`
    });
  }

  // Step 3: Dépose totale (always, but content varies by housing type)
  steps.push({
    title: "Dépose totale de l'ancien dormant",
    description: housing === 'collectif'
      ? `Retrait complet des anciens cadres en bois ou aluminium d'origine. En copropriété à ${c.nom}, cette opération est réalisée fenêtre par fenêtre pour limiter l'ouverture simultanée de plusieurs baies. La maçonnerie est nettoyée et les anciens scellements sont retirés pour recevoir le nouveau dormant.`
      : urban === 'montagne_rural'
        ? `Retrait intégral de l'ancien dormant pour exposer la maçonnerie brute (pierre, béton ou bois structurel). À ${alt} m d'altitude, cette étape inclut la vérification de l'absence de fissures de gel dans les linteaux et les appuis, qui pourraient compromettre l'étanchéité de la nouvelle pose.`
        : `Retrait complet des anciens dormants en bois ou PVC pour nettoyer la maçonnerie, supprimer les ponts thermiques à l'interface et préparer les surfaces pour recevoir les nouvelles fixations. Cette technique garantit 100 % d'étanchéité à l'air.`
  });

  // Step 4: Fixation et isolation
  steps.push({
    title: "Fixation du nouveau dormant et isolation périphérique",
    description: alt > 600
      ? `Fixation du nouveau cadre avec chevilles chimiques adaptées à la pierre de montagne, mise en place de joints d'étanchéité EPDM périphériques et injection de mousse PU expansive pour combler les jeux. À ${alt} m, un cordon de mastic silicone classe F25 est ajouté en extérieur pour résister aux cycles gel-dégel intenses.`
      : `Fixation du nouveau dormant avec chevilles appropriées au support (béton, brique, parpaing), mise en place de joints d'étanchéité EPDM sur tout le périmètre et injection de mousse polyuréthane isolante pour éliminer tout passage d'air. Un pare-pluie est posé en extérieur pour protéger l'interface maçonnerie/menuiserie.`
  });

  // Step 5: Pose des ouvrants et réglages
  steps.push({
    title: "Pose des ouvrants, vitrage et réglages de quincaillerie",
    description: alt > 500
      ? `Installation des vantaux et des vitrages ${alt > 700 ? 'triple couche' : 'isolants'} dans les châssis, réglage micrométrique de la quincaillerie oscillo-battante pour garantir une fermeture sans jeu. Les paumelles renforcées acier inoxydable sont calibrées pour supporter le poids du ${alt > 700 ? 'triple vitrage (30 kg/m²)' : 'vitrage isolant'} et les contraintes de dilatation thermique en altitude.`
      : `Ajustement des ouvrants dans les cadres, installation des vitrages isolants, et réglage précis de la quincaillerie oscillo-battante. Le menuisier vérifie la symétrie de fermeture, le bon fonctionnement de la poignée et l'absence de frottement sur l'ensemble du périmètre de l'ouvrant.`
  });

  // Step 6: Finitions et nettoyage
  steps.push({
    title: "Finitions, joints de finition et nettoyage",
    description: housing === 'collectif'
      ? `Pose des habillages intérieurs (tapées, couvre-joints), application du mastic silicone de finition sur le pourtour extérieur, nettoyage des vitrages et du chantier. En copropriété à ${c.nom}, le menuisier remet les parties communes en état et procède à un contrôle final d'étanchéité avec le propriétaire.`
      : `Fixation des parcloses, pose des couvre-joints intérieurs et des habillages de finition, application du mastic silicone extérieur. Nettoyage complet des vitrages, des profilés et du chantier. Le menuisier procède à une démonstration du fonctionnement oscillo-battant et remet la fiche de réception au propriétaire.`
  });

  return steps;
}

// ============================================================================
// DYNAMIC EXPERT TIPS — 12+ variants keyed on altitude + housing
// ============================================================================

function getDynamicExpertTip(c: Commune, pageType: string): string {
  const alt = c.altitude || 240;
  const housing = getHousingType(c);
  const altZone = getAltitudeZone(c);
  const seed = c.slug + '-tip-' + pageType;

  const tips: Record<AltitudeZone, Record<HousingType, string[]>> = {
    montagne: {
      collectif: [
        `En copropriété de montagne à ${c.nom}, privilégiez les volets roulants en aluminium double paroi à commande centralisée. La fermeture automatique programmée la nuit réduit les pertes thermiques de 30 % supplémentaires.`,
        `Pour les immeubles de ${c.nom} situés à ${alt} m, exigez des menuiseries avec classement AEV A*4 E*8 V*C3 minimum. Cette classification garantit la résistance aux vents d'altitude et aux pluies battantes de montagne.`
      ],
      mixte: [
        `À ${alt} m d'altitude à ${c.nom}, associez vos nouvelles fenêtres triple vitrage à des volets roulants isolants motorisés. Ce bouclier thermique double fermeture conserve la chaleur en hiver et protège les vitrages de la grêle de montagne.`,
        `Les menuiseries posées à ${c.nom} doivent intégrer des joints de frappe triples et une quincaillerie inoxydable 316L pour résister aux cycles gel-dégel répétés de la montagne iséroise.`
      ],
      pavillonnaire: [
        `Pour les maisons individuelles de ${c.nom} à ${alt} m, installez des bavettes aluminium renforcées sous chaque appui de fenêtre pour dévier la neige et l'eau de fonte, évitant ainsi les infiltrations en pied de menuiserie.`,
        `En montagne à ${c.nom}, veillez à poser des entrées d'air hygro B à débit régulé sur vos nouvelles fenêtres. Elles garantissent la ventilation nécessaire sans créer de déperdition excessive par grand froid.`
      ],
      tres_residentiel: [
        `Pour les chalets et maisons d'altitude de ${c.nom}, optez pour des menuiseries bois-alu : l'intérieur bois offre la chaleur esthétique adaptée au style montagnard, tandis que le capotage aluminium extérieur résiste sans entretien aux intempéries alpines.`,
        `À ${alt} m d'altitude, le choix du verre est aussi important que le châssis : exigez un vitrage 4/16/4/16/4 avec double lame argon et couche Low-E sur les faces 2 et 5 pour une performance Ug ≤ 0.6.`
      ]
    },
    piemont: {
      collectif: [
        `En piémont isérois, les copropriétés de ${c.nom} gagnent à remplacer simultanément fenêtres et volets dans le cadre d'un vote en AG unique. Cette approche globale réduit les coûts de main-d'œuvre et améliore l'esthétique de la façade.`,
        `Pour les appartements de ${c.nom}, demandez des menuiseries avec vitrage phonique asymétrique (ex: 44.2/16/4) si votre logement donne sur une rue passante. Le gain en décibels est aussi significatif que le gain thermique.`
      ],
      mixte: [
        `À ${c.nom} (${alt} m), la pose de stores intégrés au caisson de volet roulant permet de combiner isolation thermique nocturne et protection solaire estivale, réduisant la surchauffe sans recourir à la climatisation.`,
        `En zone de piémont comme ${c.nom}, le facteur solaire Sw du vitrage doit être soigneusement calibré : Sw ≥ 0.45 au nord pour maximiser la lumière, et Sw ≤ 0.35 au sud/ouest pour limiter la surchauffe estivale.`
      ],
      pavillonnaire: [
        `Pour les maisons de piémont à ${c.nom}, n'oubliez pas les fenêtres de toit (Velux) : en altitude intermédiaire, elles sont souvent les plus exposées au froid et au vent. Un Velux triple vitrage (${getDynamicPrices(c).veluxTriple.min}-${getDynamicPrices(c).veluxTriple.max} €) est un investissement stratégique.`,
        `Lors du remplacement de fenêtres dans votre maison à ${c.nom}, faites vérifier l'isolation des caissons de volets existants. Ces caissons sont souvent des « ponts thermiques cachés » qui annulent une partie des gains apportés par les nouveaux vitrages.`
      ],
      tres_residentiel: [
        `Dans les quartiers résidentiels de ${c.nom}, le remplacement des portes-fenêtres par des modèles à seuil plat (PMR) et triple vitrage améliore à la fois l'accessibilité, l'esthétique et la performance énergétique de votre logement.`,
        `Pour les grandes propriétés de ${c.nom}, pensez aux baies coulissantes à levant coulissant (HST) : ces systèmes haut de gamme combinent de grandes surfaces vitrées avec d'excellentes performances Uw (≤ 1.3 en double, ≤ 0.9 en triple).`
      ]
    },
    colline: {
      collectif: [
        `Pour les résidences de ${c.nom}, le remplacement groupé de fenêtres par bâtiment permet de négocier des remises de volume de 8 à 12 % auprès des menuisiers RGE et de mutualiser les coûts d'échafaudage.`,
        `En copropriété à ${c.nom}, faites réaliser un audit énergétique global avant le remplacement de fenêtres. Cela ouvre l'accès à MaPrimeRénov' Copropriétés et permet souvent de révéler d'autres postes d'isolation rentables.`
      ],
      mixte: [
        `À ${c.nom}, associez vos nouvelles fenêtres à un système de ventilation mécanique contrôlée (VMC) hygroréglable. Les entrées d'air intégrées aux menuiseries modernes régulent automatiquement le débit en fonction du taux d'humidité.`,
        `Pour optimiser le rendement thermique à ${c.nom}, veillez à faire poser des appuis de fenêtre isolés en aluminium avec coupure thermique, et non de simples rejingots en béton qui créent un pont thermique sous la menuiserie.`
      ],
      pavillonnaire: [
        `Pour les maisons individuelles de ${c.nom}, le remplacement de la porte d'entrée par un modèle à âme isolante (Ud ≤ 1.2) complète idéalement la rénovation des fenêtres. Les menuisiers RGE proposent souvent un forfait porte + fenêtres avec une remise de 5 à 10 %.`,
        `Lors du changement de fenêtres dans votre pavillon à ${c.nom}, profitez de la dépose pour faire isoler les coffres de volets roulants existants avec de la laine de roche ou du polystyrène extrudé. Ce geste simple élimine un pont thermique majeur.`
      ],
      tres_residentiel: [
        `Dans les villas résidentielles de ${c.nom}, les grandes baies coulissantes (galandage ou coulissant levant) méritent un vitrage à contrôle solaire sélectif : apports solaires en hiver (Sw > 0.40) et protection contre la surchauffe en été (Sw < 0.35 avec store intégré).`,
        `Pour les résidences haut de gamme de ${c.nom}, le mixte bois-alu (${getDynamicPrices(c).mixteTriple.min}-${getDynamicPrices(c).mixteTriple.max} €) offre le meilleur compromis entre esthétique intérieure chaleureuse et durabilité extérieure sans entretien.`
      ]
    },
    plaine: {
      collectif: [
        `En plaine à ${c.nom}, les copropriétés des années 1960-1975 sont la cible prioritaire : leurs menuiseries d'origine (simple vitrage bois ou aluminium sans rupture de pont thermique) sont responsables de 25 % des déperditions. Le remplacement par du double vitrage renforcé divise ces pertes par 4.`,
        `Pour les résidences collectives de ${c.nom}, demandez à votre menuisier des fenêtres avec ouvrant caché (aspect vitrage plein) qui maximisent la surface vitrée et la luminosité dans les appartements, tout en offrant d'excellentes performances Uw ≤ 1.2.`
      ],
      mixte: [
        `À ${c.nom}, le double vitrage à isolation renforcée (VIR) avec gaz argon et intercalaire Warm Edge est le standard optimal : il offre un Uw de 1.1-1.3 W/m².K à un coût maîtrisé. Le triple vitrage se justifie principalement sur les ouvertures nord.`,
        `Pour votre logement à ${c.nom}, demandez des menuiseries PVC 5 chambres avec double joint de frappe. Ce niveau d'étanchéité A*4 est le minimum pour un confort optimal en zone climatique H1c de l'Isère.`
      ],
      pavillonnaire: [
        `Pour les pavillons de ${c.nom}, le remplacement de la porte de garage par un modèle isolé (Up ≤ 1.5) est un complément souvent négligé. Les menuisiers RGE peuvent le proposer en même temps que les fenêtres, avec un gain thermique global significatif.`,
        `Lors de la rénovation de votre maison à ${c.nom}, faites poser des volets roulants en aluminium double paroi injectés de mousse PU isolante. Ce bouclier thermique additionnel fermé la nuit permet de conserver la chaleur en hiver et de bloquer la chaleur radiative en été.`
      ],
      tres_residentiel: [
        `Pour les propriétés résidentielles de ${c.nom}, la domotique associée aux fenêtres (volets motorisés avec programmation horaire, détection de vent) optimise automatiquement les apports solaires et l'isolation nocturne, réduisant de 10 à 15 % la consommation de chauffage.`,
        `Dans le secteur résidentiel de ${c.nom}, les menuiseries en aluminium laqué (RAL sur mesure) permettent de personnaliser l'esthétique extérieure tout en bénéficiant des performances thermiques de pointe : Uw ≤ 1.0 en double vitrage, ≤ 0.9 en triple.`
      ]
    }
  };

  const tipPool = tips[altZone]?.[housing] || tips.colline.mixte;
  return pick(tipPool, c.slug, 600 + (pageType === 'triple' ? 50 : pageType === 'specialiste' ? 100 : 0));
}

// ============================================================================
// DYNAMIC SAVINGS — data-driven estimates varying by commune
// ============================================================================

function getDynamicSavings(c: Commune): string {
  const alt = c.altitude || 240;
  const housing = getHousingType(c);
  const prix = c.prixM2Moyen || 2800;

  // Higher altitude = higher heating costs = higher savings
  const savingsAppart = alt > 600 ? 380 : alt > 400 ? 320 : alt > 250 ? 290 : 260;
  const savingsMaison = alt > 600 ? 820 : alt > 400 ? 700 : alt > 250 ? 620 : 550;

  // Housing-type specific framing
  if (housing === 'collectif' || housing === 'mixte') {
    return `En passant de vitrages anciens à des fenêtres haute performance à ${c.nom}, l'économie moyenne de chauffage estimée s'élève à ${savingsAppart} € par an pour un appartement de 70 m² chauffé à l'électricité. ${alt > 500 ? `L'altitude de ${alt} m augmente les besoins de chauffage d'environ ${Math.round((alt - 200) * 0.15)} % par rapport à la plaine, ce qui amplifie les économies réalisées.` : `À l'échelle de la copropriété, le remplacement collectif des menuiseries peut représenter une économie globale de ${Math.round(savingsAppart * 0.7 * ((c.logements || 100) * (1 - (c.logementsMaison || 50) / 100)))} € par an.`}`;
  }

  return `En remplaçant vos anciennes fenêtres par des menuiseries haute performance à ${c.nom}, l'économie annuelle de chauffage est estimée à ${savingsMaison} € pour une maison individuelle de 100 m² chauffée au gaz ou au fioul. ${prix > 3500 ? `Avec un marché immobilier à ${c.prixM2Moyen?.toLocaleString('fr-FR')} €/m², l'amélioration du DPE valorise votre bien de 8 000 à 20 000 € à la revente.` : `Sur 15 ans, ces économies représentent un gain cumulé de ${(savingsMaison * 15).toLocaleString('fr-FR')} €, largement supérieur au coût résiduel des fenêtres après déduction des aides.`}`;
}

// ============================================================================
// DYNAMIC CALENDAR — altitude-aware seasonal advice
// ============================================================================

function getDynamicCalendar(c: Commune): string {
  const alt = c.altitude || 240;

  if (alt > 700) {
    return `À ${c.nom} (${alt} m), la fenêtre de travaux optimale se situe entre juin et septembre. Les conditions d'accès hivernal (routes enneigées, gel prolongé) et les températures négatives empêchent une pose de qualité entre novembre et avril. Anticipez votre projet dès le printemps pour que la fabrication sur mesure (6-8 semaines) soit achevée avant la belle saison.`;
  }
  if (alt > 400) {
    return `Le calendrier des travaux à ${c.nom} (${alt} m) doit tenir compte des gelées précoces d'automne et tardives de printemps. La période idéale de pose s'étend de mai à octobre. Le mastic d'étanchéité extérieur nécessite une température minimale de 5°C pour une polymérisation optimale. Planifiez votre visite technique dès mars pour des travaux au printemps.`;
  }
  if (alt > 250) {
    return `À ${c.nom}, la pose de fenêtres peut être réalisée d'avril à novembre. Cependant, la période d'avril à juin est la plus recommandée : les températures sont clémentes pour les mastics, les artisans RGE du secteur sont moins sollicités qu'en automne (pic de demande avant l'hiver), et vous bénéficiez de vos nouvelles fenêtres dès le début de la saison de chauffe.`;
  }

  return `En plaine à ${c.nom} (${alt} m), le remplacement de fenêtres est possible quasiment toute l'année, sauf en cas de gel. Les mois d'avril à juin offrent le meilleur compromis : conditions météo favorables, disponibilité des artisans et possibilité de profiter des nouvelles menuiseries avant les chaleurs estivales. Réservez votre créneau 2 à 3 mois à l'avance.`;
}

// ============================================================================
// DYNAMIC DIAGNOSTIC — housing-age-aware DPE advice
// ============================================================================

function getDynamicDiagnostic(c: Commune): string {
  const urban = getUrbanType(c);
  const housing = getHousingType(c);
  const alt = c.altitude || 240;

  if (urban === 'dense_urban') {
    return `Dans le parc immobilier dense de ${c.nom}, les copropriétés construites avant la RT 1974 affichent souvent des DPE de classe E, F ou G. Le remplacement des menuiseries d'origine par des fenêtres Uw ≤ 1.3 permet un gain moyen de 1,5 classe DPE et une réduction de 20 à 30 % de la consommation de chauffage, rendant ces logements conformes aux exigences de la loi Climat et Résilience.`;
  }
  if (urban === 'montagne_rural') {
    return `Les habitations de montagne de ${c.nom} (${alt} m) ont des besoins de chauffage ${Math.round((alt - 200) * 0.15)} % supérieurs à la plaine. Le DPE de ces logements est fortement pénalisé par les vitrages anciens soumis aux températures extrêmes. Le remplacement par du triple vitrage (Uw ≤ 0.8) réduit de 25 à 35 % la consommation énergétique et peut faire passer un logement de classe F à D, voire C.`;
  }
  if (housing === 'pavillonnaire' || housing === 'tres_residentiel') {
    return `Les maisons individuelles de ${c.nom}, souvent construites entre 1970 et 2000 avec des fenêtres de première génération, affichent un bilan DPE pénalisé par les déperditions vitrées (20-25 % des pertes totales). Le remplacement intégral des menuiseries par des modèles Uw ≤ 1.3 améliore le DPE de 1 à 2 classes et réduit la facture de chauffage annuelle de 15 à 25 %.`;
  }

  return `Le parc immobilier mixte de ${c.nom} offre un potentiel de rénovation thermique significatif. Les logements équipés de fenêtres antérieures à 2005 (simple vitrage ou double vitrage sans gaz isolant) peuvent améliorer leur DPE de 1 à 2 classes grâce au seul remplacement des menuiseries. Ce gain se traduit par une réduction de 15 à 25 % de la consommation annuelle de chauffage.`;
}

// ============================================================================
// DYNAMIC HOUSING INSIGHT — unique per urbanisation category
// ============================================================================

function getDynamicHousingInsight(c: Commune): string {
  const urban = getUrbanType(c);
  const housing = getHousingType(c);
  const pctMaison = c.logementsMaison || 50;
  const logements = c.logements || 5000;
  const renovCount = Math.round(logements * parseFloat(c.tauxRenovation || '2.2') / 100);

  const blocks: Record<UrbanType, string[]> = {
    dense_urban: [
      `Le tissu urbain dense de ${c.nom} (${logements.toLocaleString('fr-FR')} logements, ${pctMaison} % de maisons) est marqué par les grands ensembles des années 1960-1970 et les immeubles haussmanniens de centre-ville. Les ${renovCount} remplacements de fenêtres estimés chaque année portent majoritairement sur des copropriétés, où la décision se prend en AG avec un vote à la majorité.`,
      `Avec ${logements.toLocaleString('fr-FR')} logements dont seulement ${pctMaison} % de maisons individuelles, ${c.nom} concentre un parc collectif important. Les immeubles des Trente Glorieuses (menuiseries bois simple vitrage) et les résidences des années 1980 (PVC première génération) constituent les deux cibles prioritaires de rénovation des ouvertures.`
    ],
    periurbain: [
      `Le développement périurbain de ${c.nom} a généré environ ${logements.toLocaleString('fr-FR')} logements, répartis entre ${pctMaison} % de maisons individuelles et des petits collectifs. Les lotissements des années 1980-2000, avec leurs menuiseries PVC blanc standard vieillissantes, représentent le gros du marché de remplacement (environ ${renovCount} fenêtres/an dans le secteur).`,
      `Zone périurbaine en croissance, ${c.nom} dispose de ${logements.toLocaleString('fr-FR')} logements dont ${pctMaison} % de maisons. Le vieillissement naturel des menuiseries d'origine (25-30 ans) dans les pavillons des années 1990-2005 génère une demande croissante de remplacement, estimée à ${renovCount} chantiers par an sur le canton.`
    ],
    rural_residentiel: [
      `Le bâti de ${c.nom} (${logements.toLocaleString('fr-FR')} logements, ${pctMaison} % de maisons) combine des constructions traditionnelles dauphinoises en pierre ou pisé et des pavillons plus récents. Le taux de rénovation de ${c.tauxRenovation || '2.2'} % génère environ ${renovCount} chantiers de menuiserie par an. Les maisons anciennes présentent souvent des ouvertures aux dimensions non standard, nécessitant une fabrication sur mesure.`,
      `Avec un patrimoine de ${logements.toLocaleString('fr-FR')} logements majoritairement individuels (${pctMaison} %), ${c.nom} se caractérise par un habitat résidentiel de qualité où la rénovation des fenêtres est perçue comme un investissement patrimonial autant que thermique. Les artisans du canton traitent environ ${renovCount} remplacements par an, avec une demande croissante pour le triple vitrage.`
    ],
    montagne_rural: [
      `L'habitat de montagne de ${c.nom} (${logements.toLocaleString('fr-FR')} logements à ${c.altitude || 500} m) comprend des chalets traditionnels en bois, des fermes rénovées et des résidences contemporaines. Les menuiseries y subissent un vieillissement accéléré (durée de vie réduite de 20-25 % par rapport à la plaine) dû aux cycles gel-dégel, ce qui alimente un marché de remplacement régulier de ${renovCount} chantiers par an.`,
      `À ${c.altitude || 500} m d'altitude, les ${logements.toLocaleString('fr-FR')} logements de ${c.nom} (${pctMaison} % de maisons) sont soumis à des conditions climatiques qui usent prématurément les joints, les quincailleries et les vitrages. Le renouvellement des menuiseries est plus fréquent qu'en plaine, avec un cycle moyen de 20 ans contre 30 en vallée.`
    ]
  };

  return pick(blocks[urban], c.slug, 550);
}

// ============================================================================
// EPCI-SPECIFIC SUBSIDIES DETAIL
// ============================================================================

function getLocalSubsidiesDetail(c: Commune): string {
  const epci = getEPCIKey(c);
  const agency = getLocalAgency(c.slug, c);

  const details: Record<string, string> = {
    metro_grenoble: `Grâce à la zone climatique H1c, les propriétaires de ${c.nom} bénéficient des plafonds MaPrimeRénov' les plus élevés de France pour le remplacement de fenêtres. En tant que commune de Grenoble-Alpes Métropole, vous pouvez en plus accéder au dispositif Mur Mur 3 qui offre un accompagnement gratuit par l'ALEC et des primes complémentaires pour les rénovations globales. Le cumul MaPrimeRénov' + CEE + Mur Mur + TVA 5,5 % + éco-PTZ peut couvrir 50 à 70 % du coût total des travaux selon vos revenus.`,
    gresivaudan: `Les habitants de ${c.nom} dans le Grésivaudan bénéficient des aides nationales MaPrimeRénov' 2026 majorées en zone H1c, cumulables avec les primes CEE, l'éco-PTZ et la TVA à 5,5 %. L'AGEDEN — antenne du Grésivaudan — assure des permanences de conseil gratuit pour optimiser votre plan de financement. La communauté de communes finance également des audits énergétiques subventionnés qui identifient les postes de rénovation prioritaires.`,
    voironnais: `À ${c.nom}, dans le Pays Voironnais, le cumul des aides 2026 comprend : MaPrimeRénov' zone H1c (plafonds maximaux), les primes CEE bonifiées, l'éco-PTZ jusqu'à 50 000 € et la TVA réduite à 5,5 %. Le Pays Voironnais, engagé dans un contrat de transition écologique, propose des ateliers collectifs de conseil en rénovation et l'AGEDEN assure des permanences bimensuelles d'accompagnement technique et financier.`,
    capi: `Les propriétaires de ${c.nom}, au sein de la CAPI, accèdent à un dispositif d'aide complémentaire aux subventions nationales. La CAPI peut couvrir jusqu'à 15 % du reste à charge pour les ménages modestes, en plus de MaPrimeRénov', des CEE et de l'éco-PTZ. L'Espace France Rénov' de Bourgoin-Jallieu accompagne les dossiers de A à Z, de l'audit thermique au suivi des travaux.`,
    vienne_condrieu: `À ${c.nom}, dans l'agglomération Vienne Condrieu, les aides au remplacement de fenêtres comprennent MaPrimeRénov' zone H1c (subventions majorées), les primes CEE, l'éco-PTZ et la TVA à 5,5 %. L'Espace Info Énergie de Vienne aide les propriétaires à identifier les dispositifs régionaux Auvergne-Rhône-Alpes et les fonds européens FEDER parfois mobilisables pour les rénovations d'envergure.`,
    bievre_rhone: `Les propriétaires de ${c.nom}, dans le territoire Bièvre-Rhône, bénéficient des aides nationales en zone H1c : MaPrimeRénov' 2026, primes CEE, éco-PTZ et TVA 5,5 %. L'AGEDEN assure des permanences mensuelles dans le secteur pour accompagner les ménages dans le montage de leur dossier de financement. Le territoire rural de Bièvre-Rhône est éligible à des dispositifs spécifiques de soutien à la rénovation de l'habitat ancien.`,
    est_lyonnais: `À ${c.nom}, commune iséroise proche de la métropole lyonnaise, les aides disponibles comprennent MaPrimeRénov' zone H1c, les CEE, l'éco-PTZ et la TVA réduite. L'ALEC Lyon Métropole assure les permanences France Rénov' pour le secteur Est lyonnais et accompagne les copropriétés dans leurs projets de rénovation des menuiseries, avec une expertise particulière sur les immeubles des années 1960-1980.`,
    oisans_smvic: `Les propriétaires de ${c.nom} bénéficient des aides nationales MaPrimeRénov' 2026 en zone climatique H1c (plafonds les plus élevés de France), cumulables avec les primes CEE, l'éco-PTZ jusqu'à 50 000 € et la TVA réduite à 5,5 %. L'AGEDEN, via ses permanences itinérantes dans les territoires ruraux et de montagne, accompagne gratuitement les ménages dans le montage de leur dossier de subvention.`
  };

  return details[epci] || details.oisans_smvic;
}

// ============================================================================
// CLIMATE CONTEXT — expanded to 8+ variants
// ============================================================================

function getDynamicClimateContext(c: Commune): string {
  const alt = c.altitude || 240;
  const altZone = getAltitudeZone(c);
  const massif = getMassifRef(c);
  const epci = getEPCIKey(c);

  if (altZone === 'montagne') {
    return pick([
      `Perchée à ${alt} m d'altitude sur les pentes du ${massif}, ${c.nom} subit un climat alpin rigoureux avec des températures régulièrement inférieures à -10°C en hiver, un enneigement de 3 à 5 mois par an et des vents de couloir violents. Les fenêtres doivent résister à des écarts thermiques de 40 à 50°C entre intérieur et extérieur, ce qui impose des vitrages à triple couche et des profilés à haute inertie.`,
      `Le climat de montagne à ${c.nom} (${alt} m, versant ${massif}) se caractérise par des hivers longs et froids avec des gelées nocturnes de novembre à avril, un ensoleillement variable selon l'exposition et des précipitations abondantes (neige et pluie). Ces conditions extrêmes classent la commune dans les besoins de chauffage les plus élevés de l'Isère, rendant la qualité des menuiseries absolument critique pour le confort et la facture énergétique.`
    ], c.slug, 250);
  }

  if (altZone === 'piemont') {
    return pick([
      `Située à ${alt} m d'altitude sur les premiers reliefs du ${massif}, ${c.nom} connaît un microclimat de piémont montagnard marqué par des hivers froids (30 à 50 jours de gel/an), des écarts thermiques jour-nuit importants et une humidité élevée propice à la condensation sur les vitrages mal isolés. Le classement AEV des fenêtres doit être maximal pour résister aux vents d'altitude.`,
      `Le piémont isérois de ${c.nom} (${alt} m) combine les rigueurs du froid alpin et les amplitudes thermiques des vallées. Les phénomènes de foehn descendant du ${massif} peuvent provoquer des chutes brutales de température de 10 à 15°C en quelques heures, soumettant les joints de fenêtres à des contraintes de dilatation-contraction intenses. Des menuiseries de classe AEV A*4 E*7B V*C3 sont le minimum requis.`
    ], c.slug, 260);
  }

  if (epci === 'metro_grenoble') {
    return pick([
      `${c.nom}, dans la cuvette grenobloise, subit le climat spécifique des vallées alpines encaissées : inversions thermiques hivernales avec froid stagnant en fond de vallée (températures ressenties 3 à 5°C inférieures aux plateaux environnants), brouillards givrants fréquents et pics de pollution aux particules fines. Les fenêtres performantes à haute étanchéité (classe AEV A*4) filtrent les polluants et maintiennent une qualité d'air intérieur supérieure.`,
      `La position de ${c.nom} au cœur du Y grenoblois — entre Vercors, Chartreuse et Belledonne — crée un microclimat de cuvette propice aux inversions thermiques hivernales. Le froid dense reste piégé en fond de vallée pendant des jours, faisant descendre le thermomètre 3 à 5°C en dessous des communes environnantes de piémont. Ces conditions justifient pleinement l'investissement dans des vitrages à faible coefficient Uw.`
    ], c.slug, 270);
  }

  if (altZone === 'colline') {
    return pick([
      `À ${alt} m d'altitude, ${c.nom} se situe dans la zone de collines de l'Isère où le climat semi-continental de la zone H1c se manifeste par des hivers froids et humides (25 à 40 jours de gel/an) et des étés chauds. Les fenêtres doivent assurer une double fonction : bloquer le froid hivernal (Uw ≤ 1.3) et limiter les surchauffes estivales grâce à un facteur solaire maîtrisé sur les façades sud et ouest.`,
      `Le relief vallonné du secteur de ${c.nom} (${alt} m) crée des microclimats de versant avec des expositions contrastées. Les façades nord, rarement réchauffées par le soleil d'hiver, nécessitent un vitrage plus isolant (triple recommandé, Uw ≤ 0.9) que les façades sud qui bénéficient des apports solaires gratuits (double VIR suffisant, Uw ≤ 1.2 avec Sw ≥ 0.45).`,
      `Le climat de ${c.nom}, dans la zone des collines isèroises à ${alt} m, est classé H1c — la zone climatique la plus froide de France métropolitaine. Les besoins de chauffage y dépassent 2 500 degrés-jours unifiés (DJU), ce qui signifie que chaque amélioration du coefficient Uw des fenêtres se traduit directement en économies mesurables sur la facture de chauffage.`
    ], c.slug, 280);
  }

  // plaine
  return pick([
    `Malgré son altitude modérée de ${alt} m, ${c.nom} n'échappe pas aux rigueurs du climat isérois classé H1c. Les hivers sont froids et humides (20 à 30 jours de gel/an) avec des brouillards persistants en fond de vallée, tandis que les étés connaissent des épisodes de forte chaleur. Les fenêtres à isolation renforcée (Uw ≤ 1.3) avec contrôle solaire constituent la solution équilibrée pour un confort toute l'année.`,
    `La plaine iséroise autour de ${c.nom} (${alt} m) connaît un climat semi-continental classé H1c, avec des hivers marqués par le gel et l'humidité et des étés ponctuellement caniculaires. Ce contraste thermique saisonnier impose des menuiseries polyvalentes : haute isolation en hiver (Uw ≤ 1.3), et protection solaire en été (Sw ajusté par orientation). Le double vitrage à isolation renforcée avec gaz argon répond à cette double exigence.`,
    `En plaine à ${c.nom} (${alt} m), le climat H1c de l'Isère génère des besoins de chauffage parmi les plus élevés de France, avec plus de 2 400 DJU annuels. Même en zone basse du département, le remplacement de simples vitrages ou de double vitrages anciens (années 1980-1990, Ug > 2.5) par des vitrages modernes (Ug ≤ 1.1) divise par 3 les déperditions thermiques des ouvertures.`
  ], c.slug, 290);
}

// ============================================================================
// ABF REGULATIONS — zone-aware
// ============================================================================

function getDynamicABFRegulations(c: Commune): string {
  const housing = getHousingType(c);
  const urban = getUrbanType(c);
  const alt = c.altitude || 240;

  if (urban === 'dense_urban') {
    return pick([
      `${c.nom} dispose d'un PLU métropolitain qui encadre l'aspect extérieur des menuiseries, notamment dans les secteurs protégés et le centre historique. Les Architectes des Bâtiments de France (ABF) peuvent imposer des châssis en bois à moulurations traditionnelles ou en aluminium laqué à teintes mates reproduisant l'aspect du bois ancien. Les copropriétés doivent obtenir l'accord du syndic et éventuellement des ABF avant tout remplacement de fenêtre.`,
      `Le règlement d'urbanisme de ${c.nom} encadre strictement les modifications de façade en centre-ville. Pour les immeubles situés dans le périmètre d'un monument historique ou en secteur sauvegardé, les fenêtres de remplacement doivent reproduire les proportions et les divisions d'origine (petits bois, impostes). Les menuiseries PVC blanc standard y sont généralement refusées au profit du bois peint ou de l'aluminium à profil mince.`
    ], c.slug, 350);
  }

  if (urban === 'montagne_rural') {
    return pick([
      `À ${alt} m d'altitude, les règles d'urbanisme de ${c.nom} intègrent des prescriptions liées au patrimoine montagnard. Les chalets et fermes rénovées doivent conserver l'harmonie architecturale locale : le bois (mélèze, épicéa) est souvent privilégié ou imposé pour les menuiseries. Les menuiseries mixtes bois-alu offrent un compromis accepté par la plupart des PLU de montagne : l'aspect bois intérieur est conforme et le capotage alu extérieur garantit la durabilité sans entretien.`,
      `Le PLU de ${c.nom} tient compte de l'identité architecturale de montagne. Les menuiseries de remplacement doivent généralement s'intégrer au style local : coloris sobres (gris anthracite, marron, vert sapin), proportions cohérentes avec l'existant, et matériaux nobles ou d'aspect noble. Le PVC blanc standard peut être refusé dans certains secteurs protégés du village ancien.`
    ], c.slug, 360);
  }

  if (housing === 'pavillonnaire' || housing === 'tres_residentiel') {
    return pick([
      `Le PLU de ${c.nom} autorise généralement une grande liberté de choix pour les menuiseries des maisons individuelles en zone pavillonnaire : PVC, aluminium ou bois dans les coloris standards (blanc, gris anthracite, gris quartz). Une déclaration préalable de travaux est nécessaire si vous modifiez les dimensions, la couleur ou le matériau des fenêtres par rapport à l'existant.`,
      `En zone résidentielle de ${c.nom}, le remplacement de fenêtres à l'identique (mêmes dimensions, même aspect) ne nécessite généralement pas de déclaration préalable. En revanche, tout changement de matériau (passage du bois au PVC par exemple) ou de couleur nécessite une déclaration auprès du service urbanisme de la mairie. Les teintes RAL 7016 (gris anthracite) et 9016 (blanc) sont les plus couramment acceptées.`
    ], c.slug, 370);
  }

  return pick([
    `${c.nom} applique un PLU qui encadre l'aspect extérieur des constructions. Pour le remplacement de fenêtres, vérifiez auprès du service urbanisme de la mairie les éventuelles restrictions de couleur, de matériau ou de division des ouvrants. Dans les secteurs proches du patrimoine ou en zone de protection, les ABF peuvent imposer des prescriptions architecturales spécifiques.`,
    `Le règlement d'urbanisme de ${c.nom} peut imposer des contraintes sur les menuiseries extérieures, particulièrement en centre-bourg ou à proximité d'édifices protégés. Pour les bâtiments courants, le PVC et l'aluminium dans les coloris standards sont généralement acceptés. Consultez le PLU de votre commune avant de valider le choix du matériau et de la couleur avec votre menuisier.`
  ], c.slug, 380);
}

// ============================================================================
// VITRAGE RECOMMENDATION — altitude-adaptive
// ============================================================================

function getDynamicVitrageRecommendation(c: Commune): string {
  const alt = c.altitude || 240;

  if (alt > 800) {
    return `À ${alt} m d'altitude, ${c.nom} est en zone de montagne où le triple vitrage (Uw ≤ 0.8, argon ou krypton avec intercalaire Swisspacer) est fortement préconisé sur toutes les façades. Les températures descendent régulièrement sous -10°C, ce qui rend le double vitrage standard insuffisant pour éviter les parois froides et la condensation. Le surcoût du triple se rentabilise en moins de 5 ans grâce aux besoins de chauffage très élevés.`;
  }
  if (alt > 500) {
    return `Compte tenu de l'altitude de ${alt} m de ${c.nom}, le triple vitrage est recommandé sur les façades nord et est exposées au froid, et le double vitrage à isolation renforcée (Uw ≤ 1.1) sur les façades sud et ouest pour maximiser les apports solaires d'hiver. Cette combinaison « mixte » offre le meilleur compromis performance/budget dans la tranche d'altitude de votre commune.`;
  }
  if (alt > 300) {
    return `Pour ${c.nom} à ${alt} m d'altitude, le double vitrage à isolation renforcée (VIR, Uw ≤ 1.2) constitue le standard performant sur les orientations sud et ouest. Sur la façade nord, le passage au triple vitrage (Uw ≤ 0.9) est conseillé pour éliminer l'effet de paroi froide et la condensation hivernale, très fréquente à cette altitude intermédiaire en Isère.`;
  }

  return `À ${c.nom} (${alt} m d'altitude, plaine iséroise), le double vitrage à isolation renforcée (VIR avec gaz argon, Uw 1.1-1.3) est le standard adapté pour la majorité des ouvertures. Le triple vitrage peut être envisagé ponctuellement sur les fenêtres nord ou les pièces de vie orientées au vent dominant pour optimiser le confort thermique et phonique.`;
}

// ============================================================================
// ENERGY PROFILE (NEW v2) — for performance pages
// ============================================================================

function getEnergyProfileText(c: Commune): string {
  const alt = c.altitude || 240;
  const housing = getHousingType(c);
  const logements = c.logements || 5000;
  const pctMaison = c.logementsMaison || 50;

  // Estimate dominant heating mode based on urban type and altitude
  const heatingMode = alt > 600
    ? 'bois et électricité (radiateurs à accumulation et poêles à bois)'
    : housing === 'collectif'
      ? 'chauffage collectif gaz et chauffage individuel électrique'
      : 'gaz individuel, fioul domestique et pompes à chaleur air-eau';

  const dpeEstimate = alt > 500
    ? 'D à F en raison des besoins de chauffage élevés en altitude'
    : housing === 'collectif'
      ? 'D à E pour les copropriétés antérieures à 1990, C à D pour les résidences plus récentes'
      : 'D à E pour les maisons antérieures à 2000, C à D pour les constructions plus récentes';

  const urgencyScore = alt > 700
    ? 'très élevé — les déperditions vitrées représentent jusqu\'à 30 % des pertes totales'
    : alt > 400
      ? 'élevé — les fenêtres comptent pour 22 à 25 % des déperditions thermiques'
      : 'modéré à élevé — les ouvertures constituent 18 à 22 % des pertes de chaleur';

  return `Le profil énergétique de ${c.nom} (${logements.toLocaleString('fr-FR')} logements, ${pctMaison} % de maisons) est caractérisé par un mode de chauffage dominé par le ${heatingMode}. Les diagnostics DPE moyens du parc existant se situent en classe ${dpeEstimate}. Le degré d'urgence de rénovation des fenêtres est ${urgencyScore}. En zone H1c à ${alt} m d'altitude, chaque point de Uw gagné sur les menuiseries se traduit par une réduction directe et mesurable de la facture énergétique.`;
}

// ============================================================================
// DOUBLE vs TRIPLE VERDICT (NEW v2) — for triple vitrage pages
// ============================================================================

function getDoubleTripleVerdict(c: Commune): string {
  const alt = c.altitude || 240;
  const prix = c.prixM2Moyen || 2800;
  const prices = getDynamicPrices(c);

  const pvcDoubleMid = Math.round((prices.pvcDouble.min + prices.pvcDouble.max) / 2);
  const pvcTripleMid = Math.round((prices.pvcTriple.min + prices.pvcTriple.max) / 2);
  const surcoat = Math.round((pvcTripleMid / pvcDoubleMid - 1) * 100);

  if (alt > 700) {
    return `**Verdict pour ${c.nom} (${alt} m) : Triple vitrage fortement recommandé sur toutes les façades.** À cette altitude, les besoins de chauffage sont ${Math.round((alt - 200) * 0.15)} % supérieurs à la plaine grenobloise. Le surcoût moyen de ${surcoat} % (soit environ ${pvcTripleMid - pvcDoubleMid} € par fenêtre) se rentabilise en 4 à 5 ans. Les températures extérieures descendent régulièrement sous -10°C, rendant le double vitrage insuffisant pour éviter les parois froides et maintenir un confort intérieur optimal.`;
  }
  if (alt > 400) {
    return `**Verdict pour ${c.nom} (${alt} m) : Triple vitrage recommandé au nord/est, double VIR au sud/ouest.** L'altitude intermédiaire de votre commune justifie une approche mixte : le triple vitrage (Uw 0.8) sur les façades froides élimine les parois froides et la condensation, tandis que le double VIR (Uw 1.1-1.2) au sud maximise les apports solaires d'hiver. Le surcoût moyen est de ${surcoat} % (environ ${pvcTripleMid - pvcDoubleMid} € par fenêtre), rentabilisé en 6 à 7 ans.`;
  }
  if (alt > 250) {
    return `**Verdict pour ${c.nom} (${alt} m) : Double VIR en standard, triple en option sur le nord.** En zone de collines, le double vitrage à isolation renforcée (Uw 1.1-1.3) offre un excellent rapport performance/prix pour la majorité des ouvertures. Le triple vitrage est pertinent sur les fenêtres nord de grande dimension ou les pièces de vie principales. Le surcoût de ${surcoat} % se justifie si vous visez un label BBC Rénovation ou Passivhaus.`;
  }

  return `**Verdict pour ${c.nom} (${alt} m, plaine) : Double VIR recommandé, triple optionnel.** En plaine iséroise, le double vitrage à isolation renforcée (VIR, Uw ≤ 1.2) avec gaz argon constitue le standard optimal en rapport qualité/prix. Le triple vitrage (surcoût de ${surcoat} %) se justifie pour les grandes baies nord ou les logements visant un DPE classe A/B. ${prix > 3500 ? `Avec un marché immobilier à ${c.prixM2Moyen?.toLocaleString('fr-FR')} €/m², le triple vitrage contribue à la valorisation premium de votre bien.` : 'Pour un budget maîtrisé, concentrez le triple sur les 2-3 ouvertures les plus exposées au froid.'}`;
}

// ============================================================================
// CONTRACTOR CHECKLIST (NEW v2) — for specialist pages
// ============================================================================

function getContractorChecklist(c: Commune): { label: string; detail: string }[] {
  const urban = getUrbanType(c);
  const alt = c.altitude || 240;
  const housing = getHousingType(c);

  const checklist: { label: string; detail: string }[] = [
    {
      label: "Certification RGE en cours de validité",
      detail: `Vérifiez sur france-renov.gouv.fr que l'artisan est certifié Qualibat RGE dans le domaine « Menuiserie extérieure » à la date de votre devis. À ${c.nom}, ${c.menuisiersRGE || 3} entreprises détiennent cette qualification.`
    },
    {
      label: "Garantie décennale et assurance RC Pro",
      detail: `Exigez une attestation d'assurance décennale couvrant la pose de menuiseries extérieures. Cette garantie protège le propriétaire pendant 10 ans contre tout défaut de pose compromettant la solidité ou l'étanchéité.`
    }
  ];

  // Altitude-specific criteria
  if (alt > 500) {
    checklist.push({
      label: "Expérience en pose d'altitude",
      detail: `À ${alt} m, les contraintes de montagne (gel, neige, accès) nécessitent un menuisier expérimenté dans la pose en altitude. Demandez des références de chantiers réalisés à des altitudes similaires dans le secteur de ${c.canton || c.nom}.`
    });
  }

  // Urban-specific criteria
  if (housing === 'collectif' || housing === 'mixte') {
    checklist.push({
      label: "Expérience en copropriété",
      detail: `En immeuble collectif à ${c.nom}, le menuisier doit savoir coordonner son intervention avec le syndic, respecter les horaires de chantier et protéger les parties communes. Vérifiez qu'il a déjà réalisé des chantiers en copropriété.`
    });
  }

  checklist.push({
    label: "Devis détaillé avec coefficient Uw",
    detail: `Le devis doit obligatoirement mentionner le coefficient thermique Uw de chaque menuiserie, le type de gaz isolant (argon, krypton), la technique de dépose (totale recommandée) et le montant détaillé fourniture/pose. Un devis vague est un signal d'alerte.`
  });

  checklist.push({
    label: "Visite technique préalable obligatoire",
    detail: `Refusez tout devis établi sans visite technique. Le menuisier doit venir à ${c.nom} mesurer chaque ouverture au millimètre, vérifier l'état de la maçonnerie et évaluer les contraintes d'accès. Un devis sur plan est insuffisant pour une pose de qualité.`
  });

  if (urban === 'dense_urban' || urban === 'periurbain') {
    checklist.push({
      label: "Gestion des déchets et recyclage",
      detail: `Le menuisier doit assurer l'enlèvement et le recyclage des anciennes fenêtres dans une filière agréée. À ${c.nom}, la déchetterie accepte les menuiseries PVC et bois, mais le verre et l'aluminium nécessitent des filières spécialisées.`
    });
  }

  checklist.push({
    label: "Délai de livraison et planning de pose",
    detail: `Le devis doit préciser le délai de fabrication (${alt > 600 ? '6 à 10 semaines en montagne' : '4 à 8 semaines'}), la date prévisionnelle de pose et la durée du chantier. Un engagement calendaire écrit vous protège contre les reports abusifs.`
  });

  return checklist;
}

// ============================================================================
// MARKET DATA — made unique
// ============================================================================

function getDynamicMarketData(c: Commune): string {
  const logements = c.logements || 5000;
  const taux = parseFloat(c.tauxRenovation || '2.2');
  const renovCount = Math.round(logements * taux / 100);
  const urban = getUrbanType(c);

  return pick([
    `Le marché de la menuiserie à ${c.nom} (${c.codePostal}) dénombre environ ${c.menuisiersRGE || 3} entreprises labellisées RGE qualifiées pour l'isolation de l'enveloppe bâtie. Le taux annuel de rénovation thermique dans le canton de ${c.canton || c.nom} s'élève à ${c.tauxRenovation || '2.2'} %, ce qui représente environ ${renovCount} remplacements de fenêtres par an sur le parc de ${logements.toLocaleString('fr-FR')} logements.`,
    `Avec ${c.menuisiersRGE || 3} artisans certifiés RGE actifs sur le secteur de ${c.nom}, le marché local de la menuiserie extérieure génère environ ${renovCount} chantiers de remplacement de fenêtres par an (taux de rénovation de ${c.tauxRenovation || '2.2'} % sur ${logements.toLocaleString('fr-FR')} logements). ${urban === 'dense_urban' ? 'Les copropriétés représentent la majorité de la demande.' : urban === 'montagne_rural' ? 'Les contraintes d\'accès en altitude concentrent la demande sur la saison estivale.' : 'La demande est répartie entre maisons individuelles et petits collectifs.'}`,
    `Le secteur de ${c.nom} (${c.codePostal}) compte ${c.menuisiersRGE || 3} menuiseries certifiées RGE pour la pose d'ouvertures isolantes. Sur un parc de ${logements.toLocaleString('fr-FR')} logements, le taux de renouvellement de ${c.tauxRenovation || '2.2'} % par an traduit une dynamique de rénovation ${taux > 2.5 ? 'soutenue, supérieure à la moyenne départementale' : taux > 2.0 ? 'dans la moyenne départementale' : 'en progression, avec un potentiel de rattrapage significatif'}.`
  ], c.slug, 450);
}

// ============================================================================
// REAL ESTATE INSIGHT — price-segment adaptive
// ============================================================================

function getDynamicRealEstateInsight(c: Commune): string {
  const prix = c.prixM2Moyen || 2800;
  const priceSegment = getPriceSegmentKey(c);
  const housing = getHousingType(c);

  const insights: Record<PriceSegment, string[]> = {
    premium: [
      `Avec un marché immobilier à ${prix.toLocaleString('fr-FR')} €/m², ${c.nom} fait partie des communes les plus valorisées de l'Isère. L'équipement en menuiseries haute performance (Uw ≤ 1.0) est un critère déterminant pour les acquéreurs exigeants de ce segment. Une amélioration du DPE de 2 classes par le remplacement des fenêtres peut valoriser un bien de 15 000 à 25 000 € sur un appartement de 80 m².`,
      `Le positionnement immobilier premium de ${c.nom} (${prix.toLocaleString('fr-FR')} €/m²) rend la rénovation des fenêtres particulièrement rentable. Les acquéreurs de ce marché sont sensibles au DPE et à la qualité des menuiseries : des fenêtres triple vitrage ou des châssis mixtes bois-alu constituent un argument de vente décisif et justifient l'investissement.`
    ],
    dynamique: [
      `Le marché immobilier dynamique de ${c.nom} (${prix.toLocaleString('fr-FR')} €/m²), soutenu par la proximité des pôles économiques grenoblois, rend l'investissement dans des fenêtres performantes économiquement pertinent. Le gain de 1 à 2 classes DPE se traduit par une plus-value de 8 à 12 % sur la valeur du bien, soit 8 000 à 15 000 € pour un logement de 70 m².`,
      `À ${prix.toLocaleString('fr-FR')} €/m² en moyenne, le marché de ${c.nom} est suffisamment dynamique pour que la rénovation des menuiseries constitue un investissement rentable à la revente. Les acheteurs sont de plus en plus attentifs au DPE depuis la loi Climat et Résilience, qui interdit la location des passoires thermiques.`
    ],
    equilibre: [
      `Avec un marché immobilier à ${prix.toLocaleString('fr-FR')} €/m², ${c.nom} se situe dans la moyenne iséroise. Le remplacement de fenêtres améliore le DPE et la facture énergétique sans surcoût disproportionné par rapport à la valeur du bien. L'investissement se rentabilise principalement par les économies de chauffage (300 à 700 € par an) plutôt que par la plus-value immobilière.`,
      `Le positionnement immobilier équilibré de ${c.nom} (${prix.toLocaleString('fr-FR')} €/m²) rend le remplacement de fenêtres pertinent surtout pour le confort et les économies d'énergie. Le coût résiduel après déduction des aides (MaPrimeRénov' + CEE + TVA 5,5 %) représente en moyenne 4 à 6 ans d'économies de chauffage.`
    ],
    accessible: [
      `Le marché immobilier accessible de ${c.nom} (${prix.toLocaleString('fr-FR')} €/m²) offre d'excellentes opportunités de valorisation patrimoniale par la rénovation thermique. Le remplacement de fenêtres, qui fait gagner 1 à 2 classes DPE, peut représenter une plus-value de 5 à 8 % — un ratio très favorable par rapport au coût des travaux après aides.`,
      `À ${prix.toLocaleString('fr-FR')} €/m², ${c.nom} propose un foncier accessible où la rénovation des fenêtres constitue le levier de valorisation le plus rentable. Les aides MaPrimeRénov' en zone H1c couvrent une part significative du budget, rendant l'investissement particulièrement attractif pour les propriétaires occupants.`
    ]
  };

  return pick(insights[priceSegment], c.slug, 520);
}

// ============================================================================
// MAIN EXPORTED FUNCTION
// ============================================================================

export function generateCommuneContent(commune: Commune, pageType: 'performance' | 'triple' | 'specialiste'): LocalContent {
  const seed = commune.slug + '-' + pageType;
  const prices = getDynamicPrices(commune);
  const agency = getLocalAgency(commune.slug, commune);

  // INTRO paragraph — resolve tokens first, then process spintax
  const rawIntro = INTRO_POOLS[pageType][getVariantIndex(commune.slug, 10 + (pageType === 'triple' ? 100 : pageType === 'specialiste' ? 200 : 0), INTRO_POOLS[pageType].length)];
  const introParagraph = spin(replaceTokens(rawIntro, commune, prices, pageType), seed);

  // TABLE INTRO — resolve tokens first, then process spintax
  const rawTableIntro = TABLE_INTRO_POOLS[getVariantIndex(commune.slug, 20, TABLE_INTRO_POOLS.length)];
  const tableIntro = spin(replaceTokens(rawTableIntro, commune, prices, pageType), seed + '-table');

  // Dynamic content blocks
  const marketDataText = getDynamicMarketData(commune);
  const realEstateInsight = getDynamicRealEstateInsight(commune);
  const abfRegulations = getDynamicABFRegulations(commune);
  const climateContext = getDynamicClimateContext(commune);
  const poseSteps = getDynamicPoseSteps(commune);
  const diagnosticEnergetique = getDynamicDiagnostic(commune);
  const vitrageRecommendation = getDynamicVitrageRecommendation(commune);
  const calendrierRenovation = getDynamicCalendar(commune);
  const faqItems = getDynamicFAQ(commune, pageType);
  const conseilAides = getLocalSubsidiesDetail(commune);
  const expertTip = getDynamicExpertTip(commune, pageType);
  const savingsEstimate = getDynamicSavings(commune);
  const localProfileParagraph = getZonedProfileContent(commune, pageType);
  const housingTypologyInsight = getDynamicHousingInsight(commune);
  const energyProfileText = getEnergyProfileText(commune);
  const doubleTripleVerdict = getDoubleTripleVerdict(commune);
  const contractorChecklist = getContractorChecklist(commune);
  const subsidiesDetail = getLocalSubsidiesDetail(commune);

  return {
    introParagraph,
    tableIntro,
    marketDataText,
    realEstateInsight,
    abfRegulations,
    climateContext,
    poseSteps,
    diagnosticEnergetique,
    vitrageRecommendation,
    calendrierRenovation,
    faqItems,
    sourcesCitation: `Sources : Barèmes ANAH 2026 Zone H1c Isère (${commune.codePostal}), Certifications Qualibat RGE canton de ${commune.canton || commune.nom}, DTU 36.5 Menuiserie Extérieure, Données Météo-France station ${commune.nom}, INSEE ${commune.codeInsee}.`,
    conseilAides,
    localAgencyName: agency.name,
    localAgencyDetail: agency.detail,
    guideLinks: getGuideLinks(commune.slug, pageType),
    expertTip,
    savingsEstimate,
    localProfileParagraph,
    housingTypologyInsight,
    energyProfileText,
    doubleTripleVerdict,
    contractorChecklist,
    subsidiesDetail
  };
}
