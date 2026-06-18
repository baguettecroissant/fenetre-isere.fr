#!/usr/bin/env node
// Script to verify content uniqueness across generated pages
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = fs.existsSync(path.join(__dirname, '..', 'dist', 'client'))
  ? path.join(__dirname, '..', 'dist', 'client')
  : path.join(__dirname, '..', 'dist');

function stripHtml(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractMainContent(html) {
  // Extract main element or fallback to section/body if needed
  const match = html.match(/<main[^>]*>([\s\S]*?)<\/main>/) || html.match(/<body[^>]*>([\s\S]*?)<\/body>/);
  return match ? stripHtml(match[1]) : stripHtml(html);
}

function getTextFingerprint(text) {
  // Extract sentences (ignoring very short ones)
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 40);
  return sentences.map(s => s.trim().toLowerCase().substring(0, 80));
}

function jaccard(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return union.size > 0 ? intersection.size / union.size : 0;
}

const templates = ['fenetre-performance-', 'triple-vitrage-', 'specialiste-fenetre-'];

for (const template of templates) {
  console.log(`\n========== TEMPLATE: ${template} ==========`);
  
  if (!fs.existsSync(distDir)) {
    console.error(`Dist directory ${distDir} not found. Please run a production build first (npm run build).`);
    process.exit(1);
  }

  const dirs = fs.readdirSync(distDir, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.startsWith(template))
    .map(d => d.name);
  
  const pages = [];
  for (const dir of dirs.slice(0, 30)) { // Check first 30 pages
    const htmlPath = path.join(distDir, dir, 'index.html');
    if (fs.existsSync(htmlPath)) {
      const html = fs.readFileSync(htmlPath, 'utf-8');
      const content = extractMainContent(html);
      const fingerprint = getTextFingerprint(content);
      pages.push({ name: dir, fingerprint, contentLength: content.length });
    }
  }

  if (pages.length === 0) {
    console.log(`No built pages found for template "${template}" in ${distDir}`);
    continue;
  }

  // Check pairwise similarity
  let highSimilarityCount = 0;
  let totalComparisons = 0;
  let maxSimilarity = 0;
  let maxPair = ['', ''];
  
  for (let i = 0; i < pages.length; i++) {
    for (let j = i + 1; j < pages.length; j++) {
      const sim = jaccard(pages[i].fingerprint, pages[j].fingerprint);
      totalComparisons++;
      if (sim > 0.6) {
        highSimilarityCount++;
        if (sim > maxSimilarity) {
          maxSimilarity = sim;
          maxPair = [pages[i].name, pages[j].name];
        }
      }
    }
  }

  console.log(`Pages analyzed: ${pages.length}`);
  console.log(`Avg content length: ${Math.round(pages.reduce((s, p) => s + p.contentLength, 0) / pages.length)} chars`);
  console.log(`Total pairwise comparisons: ${totalComparisons}`);
  console.log(`High similarity pairs (>60%): ${highSimilarityCount} (${totalComparisons > 0 ? (highSimilarityCount / totalComparisons * 100).toFixed(1) : 0}%)`);
  if (maxSimilarity > 0) {
    console.log(`Max similarity: ${(maxSimilarity * 100).toFixed(1)}% between ${maxPair[0]} and ${maxPair[1]}`);
  }
  
  if (highSimilarityCount === 0) {
    console.log('✅ PASS: No duplicate content detected!');
  } else if (highSimilarityCount / totalComparisons < 0.05) {
    console.log('⚠️ WARN: Minor duplicate content found but acceptable.');
  } else {
    console.log('🔴 FAIL: Significant duplicate content detected!');
  }
}
