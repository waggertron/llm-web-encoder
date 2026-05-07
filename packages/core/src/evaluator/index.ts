import type { FileTree, QualityScore, QualityWeights } from '../types.js';

const DEFAULT_WEIGHTS: QualityWeights = { visual: 0.33, functional: 0.33, structural: 0.34 };

function contentSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  let matches = 0;
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) matches++;
  }
  return matches / longer.length;
}

export function evaluateStructural(original: FileTree, reconstructed: FileTree): number {
  const origKeys = Object.keys(original);
  if (origKeys.length === 0) return 0;

  let totalScore = 0;
  for (const key of origKeys) {
    if (key in reconstructed) {
      totalScore += 0.6 + 0.4 * contentSimilarity(original[key], reconstructed[key]);
    }
  }

  return Math.min(1, totalScore / origKeys.length);
}

export function computeCompositeScore(
  scores: { visual: number; functional: number; structural: number },
  weights: QualityWeights = DEFAULT_WEIGHTS
): number {
  const raw =
    scores.visual * weights.visual +
    scores.functional * weights.functional +
    scores.structural * weights.structural;
  return Math.min(1, Math.max(0, raw));
}

export interface EvaluatorInput {
  originalFiles: FileTree;
  reconstructedFiles: FileTree;
  visualScore?: number;
  functionalScore?: number;
  weights?: QualityWeights;
}

export async function evaluateQuality(input: EvaluatorInput): Promise<QualityScore> {
  const structural = evaluateStructural(input.originalFiles, input.reconstructedFiles);
  const visual = input.visualScore ?? 0;
  const functional = input.functionalScore ?? 0;
  const composite = computeCompositeScore({ visual, functional, structural }, input.weights);
  return { visual, functional, structural, composite };
}

export async function captureVisualScore(
  originalUrl: string,
  reconstructedUrl: string,
  routes: string[] = ['/']
): Promise<number> {
  const { chromium } = await import('playwright');
  const { PNG } = await import('pngjs');
  const pixelmatch = (await import('pixelmatch')).default;

  const browser = await chromium.launch();
  let totalScore = 0;

  try {
    for (const route of routes) {
      const [pageA, pageB] = await Promise.all([
        browser.newPage(),
        browser.newPage(),
      ]);
      await Promise.all([
        pageA.goto(originalUrl + route),
        pageB.goto(reconstructedUrl + route),
      ]);
      const [bufA, bufB] = await Promise.all([
        pageA.screenshot({ fullPage: true }),
        pageB.screenshot({ fullPage: true }),
      ]);

      const imgA = PNG.sync.read(bufA);
      const imgB = PNG.sync.read(bufB);
      const width = Math.min(imgA.width, imgB.width);
      const height = Math.min(imgA.height, imgB.height);
      const diff = new PNG({ width, height });
      const numDiff = pixelmatch(imgA.data, imgB.data, diff.data, width, height, { threshold: 0.1 });
      const totalPixels = width * height;
      totalScore += 1 - numDiff / totalPixels;

      await Promise.all([pageA.close(), pageB.close()]);
    }
  } finally {
    await browser.close();
  }

  return totalScore / routes.length;
}
