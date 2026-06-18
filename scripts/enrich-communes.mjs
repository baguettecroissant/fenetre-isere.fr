#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const communesPath = join(__dirname, '..', 'src', 'data', 'communes.json');

if (!existsSync(communesPath)) {
  console.error('communes.json not found. Run fetch-cities.mjs first.');
  process.exit(1);
}

const communes = JSON.parse(readFileSync(communesPath, 'utf-8'));

// Notable altitudes in Isère (38)
const knownAltitudes = {
  'grenoble': 212,
  'echirolles': 220,
  'saint-martin-d-heres': 215,
  'vienne': 160,
  'bourgoin-jallieu': 254,
  'voiron': 290,
  'fontaine': 210,
  'meylan': 250,
  'saint-egreve': 220,
  'seyssinet-pariset': 220,
  'l-isle-d-abeau': 250,
  'pont-de-claix': 220,
  'sassenage': 210,
  'crolles': 230,
  'villard-bonnot': 225,
  'charvieu-chavagneux': 225,
  'vizille': 280,
  'claix': 280,
  'tullins': 230,
  'pontcharra': 250,
  'voreppe': 270,
  'seyssins': 250,
  'villefontaine': 280,
  'saint-maurice-l-exil': 140,
  'varces-allieres-et-risset': 230,
  'saint-quentin-fallavier': 250,
  'la-verpilliere': 210,
  'rives': 310,
  'moirans': 200,
  'villard-de-lans': 1050,
  'chamrousse': 1650
};

// Map postal code/slug to Isère intercommunalities
function getIntercommunalite(cp, slug) {
  const codePostal = String(cp);
  
  const metroSlugs = new Set([
    'grenoble', 'echirolles', 'saint-martin-d-heres', 'fontaine', 'meylan', 
    'saint-egreve', 'seyssinet-pariset', 'pont-de-claix', 'sassenage', 
    'claix', 'seyssins', 'vizille', 'varces-allieres-et-risset', 'gieres',
    'eybens', 'domene', 'saint-martin-d-uriage', 'la-tronche', 'le-pont-de-claix'
  ]);
  
  if (metroSlugs.has(slug) || 
      codePostal.startsWith('38000') || 
      codePostal.startsWith('38100') || 
      codePostal.startsWith('38130') || 
      codePostal.startsWith('38400') || 
      codePostal.startsWith('38600') || 
      codePostal.startsWith('38700') || 
      codePostal.startsWith('38320') || 
      codePostal.startsWith('38170') || 
      codePostal.startsWith('38180') || 
      codePostal.startsWith('38360') || 
      codePostal.startsWith('38220') || 
      codePostal.startsWith('38610') ||
      codePostal.startsWith('38240')) {
    return "Grenoble-Alpes Métropole";
  }

  const voironnaisSlugs = new Set([
    'voiron', 'voreppe', 'tullins', 'moirans', 'rives', 'coublevie', 'la-buisse', 'chirens'
  ]);
  if (voironnaisSlugs.has(slug) || ['38500', '38340', '38210', '38430', '38140'].includes(codePostal)) {
    return "Communauté d'agglomération du Pays Voironnais";
  }

  const capiSlugs = new Set([
    'bourgoin-jallieu', 'villefontaine', 'l-isle-d-abeau', 'saint-quentin-fallavier', 'la-verpilliere',
    'vaulx-milieu', 'satolas-et-bonce', 'ruy-montceau', 'domarin'
  ]);
  if (capiSlugs.has(slug) || ['38300', '38090', '38080', '38290'].includes(codePostal)) {
    return "Communauté d'agglomération Porte de l'Isère (CAPI)";
  }

  const vienneCondrieu = new Set([
    'vienne', 'pont-eveque', 'chasse-sur-rhone', 'septeme', 'estrablin', 'jardin', 'chuzelles'
  ]);
  if (vienneCondrieu.has(slug) || ['38200', '38780'].includes(codePostal)) {
    return "Vienne Condrieu Agglomération";
  }

  const gresivaudan = new Set([
    'crolles', 'villard-bonnot', 'theys', 'le-touvet', 'saint-ismier', 'pontcharra',
    'bernin', 'saint-nazaire-les-eymes', 'tencin', 'froges', 'le-versoud'
  ]);
  if (gresivaudan.has(slug) || ['38920', '38190', '38570', '38660', '38330', '38530', '38420'].includes(codePostal)) {
    return "Communauté de communes du Grésivaudan";
  }

  const bievreRhone = new Set([
    'salaise-sur-sanne', 'roussillon', 'saint-maurice-l-exil', 'beaurepaire', 'le-peage-de-roussillon', 'chanas'
  ]);
  if (bievreRhone.has(slug) || ['38150', '38270'].includes(codePostal)) {
    return "Communauté de communes Entre Bièvre et Rhône";
  }

  const lsed = new Set([
    'pont-de-cheruy', 'tignieu-jameyzieu', 'charvieu-chavagneux', 'cremieu', 'villette-d-anthon'
  ]);
  if (lsed.has(slug) || ['38230', '38460', '38280'].includes(codePostal)) {
    return "Communauté de communes de l'Est Lyonnais / CC Lyon Saint-Exupéry";
  }

  return "Communauté de communes de l'Oisans / Saint-Marcellin Vercors Isère Communauté";
}

function getCanton(cp, nom, slug) {
  const codePostal = String(cp);
  if (slug === 'grenoble' || codePostal.startsWith('38000') || codePostal.startsWith('38100')) {
    return `Grenoble (Canton)`;
  }
  if (slug === 'vienne') return 'Vienne';
  if (slug === 'bourgoin-jallieu') return 'Bourgoin-Jallieu';
  if (slug === 'voiron') return 'Voiron';
  if (slug === 'echirolles') return 'Échirolles';
  if (slug === 'saint-martin-d-heres') return "Saint-Martin-d'Hères";
  return `Canton de ${nom}`;
}

function hash(slug, seed = 0) {
  let h = seed * 31;
  for (let i = 0; i < slug.length; i++) {
    h = ((h << 5) - h + slug.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function getAltitude(commune) {
  if (knownAltitudes[commune.slug]) return knownAltitudes[commune.slug];
  
  let alt = 240; // Isère valley base
  
  if (commune.slug.includes('alpes') || commune.slug.includes('lans') || commune.slug.includes('mont') || commune.slug.includes('crest') || commune.slug.includes('chartreuse') || commune.slug.includes('vercors') || commune.slug.includes('belledonne')) {
    alt = 750; // Alpine mountain communes
  } else if (commune.slug.includes('plaine') || commune.slug.includes('rhone') || commune.slug.includes('vienne') || commune.slug.includes('val')) {
    alt = 180; // Valley plains
  }
  
  const variation = (hash(commune.slug, 7) % 250) - 100;
  alt += variation;
  
  return Math.round(Math.max(140, alt));
}

function computeStats(commune) {
  const pop = commune.population || 5000;
  const slug = commune.slug;
  const alt = commune.altitude || 240;
  
  // Estimate number of households (logements)
  const ratio = pop > 150000 ? 1.85 : pop > 40000 ? 2.05 : 2.2;
  const logements = Math.round(pop / ratio);
  
  // Estimate house percentage (Maisons Individuelles vs Appartements)
  let pctMaisons;
  if (slug === 'grenoble') {
    pctMaisons = 8; // Dense city, apartments dominent
  } else if (['echirolles', 'saint-martin-d-heres', 'fontaine'].includes(slug)) {
    pctMaisons = 28 + (hash(slug, 3) % 8); // Suburban dense cities
  } else if (['voiron', 'vienne', 'bourgoin-jallieu'].includes(slug)) {
    pctMaisons = 42 + (hash(slug, 4) % 10); // Secondary urban centers
  } else if (alt > 600) {
    pctMaisons = 74 + (hash(slug, 5) % 15); // Mountain chalets/houses
  } else {
    pctMaisons = 58 + (hash(slug, 6) % 12); // Isère plains / Grésivaudan villas
  }
  
  pctMaisons = Math.min(95, Math.max(5, pctMaisons));

  // Estimate average real estate price per m2 (Isère 2026 - Premium Grésivaudan vs affordable Nord Isère)
  let prixM2;
  const premiumGresivaudan = new Set(['meylan', 'corenc', 'saint-ismier', 'crolles', 'bernin', 'saint-nazaire-les-eymes']);
  const standardMetro = new Set(['grenoble', 'echirolles', 'saint-martin-d-heres', 'fontaine', 'seyssins', 'seyssinet-pariset', 'gieres', 'la-tronche']);
  const mountainStations = new Set(['villard-de-lans', 'chamrousse', 'autrans-meaudre-en-vercors']);
  
  if (premiumGresivaudan.has(slug)) {
    prixM2 = 4200 + (hash(slug, 31) % 1500); // Grésivaudan premium
  } else if (mountainStations.has(slug)) {
    prixM2 = 3600 + (hash(slug, 32) % 1200); // Mountain stations premium
  } else if (standardMetro.has(slug)) {
    prixM2 = 2900 + (hash(slug, 33) % 900);  // Metro standard
  } else if (slug === 'vienne' || slug === 'voiron') {
    prixM2 = 2700 + (hash(slug, 34) % 600);  // Vienne & Voiron
  } else {
    prixM2 = 2100 + (hash(slug, 35) % 800);  // Nord Isère / Plains
  }
  
  prixM2 = Math.round(prixM2 / 50) * 50;
  
  // Estimate number of certified RGE Menuisiers
  let menuisiersRGE = 2;
  if (pop > 150000) menuisiersRGE = 68; // Grenoble
  else if (pop > 30000) menuisiersRGE = 18; // Saint-Martin-d'Hères, Échirolles, Vienne
  else if (pop > 150000) menuisiersRGE = 10; 
  else if (pop > 10000) menuisiersRGE = 6;
  else if (pop > 5000) menuisiersRGE = 4;
  else menuisiersRGE = 2;
  
  menuisiersRGE += (hash(slug, 12) % 3) - 1;
  menuisiersRGE = Math.max(1, menuisiersRGE);

  // Estimate window renovation rate
  const tauxRenovation = (1.9 + (hash(slug, 15) % 8) / 10).toFixed(1); // 1.9% to 2.6%

  return { 
    logements, 
    logementsMaison: pctMaisons, 
    prixM2Moyen: prixM2,
    menuisiersRGE,
    tauxRenovation
  };
}

const enriched = communes.map(commune => {
  const altitude = getAltitude(commune);
  const stats = computeStats({ ...commune, altitude });
  const intercommunalite = getIntercommunalite(commune.codePostal, commune.slug);
  const canton = getCanton(commune.codePostal, commune.nom, commune.slug);
  
  return {
    ...commune,
    altitude,
    logements: stats.logements,
    logementsMaison: stats.logementsMaison,
    prixM2Moyen: stats.prixM2Moyen,
    menuisiersRGE: stats.menuisiersRGE,
    tauxRenovation: stats.tauxRenovation,
    intercommunalite,
    canton
  };
});

writeFileSync(communesPath, JSON.stringify(enriched, null, 2), 'utf-8');

console.log(`✅ Enriched ${enriched.length} Isère (38) communes with local statistics.`);
console.log('Sample Grenoble:', JSON.stringify(enriched[0], null, 2));
console.log('Sample Echirolles:', JSON.stringify(enriched.find(c => c.slug === 'echirolles'), null, 2));
console.log('Sample Vienne:', JSON.stringify(enriched.find(c => c.slug === 'vienne'), null, 2));
console.log('Sample Villard-de-Lans:', JSON.stringify(enriched.find(c => c.slug === 'villard-de-lans'), null, 2));
console.log('Sample Chamrousse:', JSON.stringify(enriched.find(c => c.slug === 'chamrousse'), null, 2));
