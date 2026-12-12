import type { CriterionId, ReadingRankingPolicy } from './types.ts';

// v2 removes the access and library-coverage criteria of v1: both were read
// from purchase state, and purchases, wishlists, reading activity and the
// personal queue are records, never ranking inputs. The five catalog criteria
// keep their v1 proportions, rounded to two decimals.
// v2.1 ranks children's books among themselves (see readingAudience); weights
// and thresholds are unchanged.
// v3 (owner's decision, 12 December 2026): consensus counts independent
// recommending sources; only a required prerequisite costs points, so the
// preparation weight shrinks and the rest keep their proportions; difficulty
// reads the page count; durability tells a lasting classic from a recent book.
// v4 (owner's decision, 12 December 2026): the owner reads to grow in strategy,
// corporate strategy, management, leadership, communication and relationships.
// goalFit measures how directly a book serves that goal and is the largest
// criterion; the other five keep their v3 proportions in the remaining 0.70.
export const DEFAULT_READING_POLICY: ReadingRankingPolicy = {
  version: 'reading-priority-v4.0.0',
  referenceYear: 2026,
  weights: {
    goalFit: 0.30,
    editorialConsensus: 0.14,
    learningLeverage: 0.24,
    preparationFit: 0.03,
    difficultyFit: 0.13,
    durability: 0.16,
  },
  // The v1 thresholds (72/58/43/28) expressed on the rescaled v2 score.
  maturity: [
    { level: 5, minScore: 76, label: 'Çok yüksek okuma önceliği' },
    { level: 4, minScore: 57.5, label: 'Yüksek okuma önceliği' },
    { level: 3, minScore: 38, label: 'Orta okuma önceliği' },
    { level: 2, minScore: 18, label: 'Bağlama bağlı' },
    { level: 1, minScore: 0, label: 'Düşük okuma önceliği' },
  ],
};

export const CRITERION_LABELS: Readonly<Record<CriterionId, string>> = {
  goalFit: 'Öğrenme hedefine uyum',
  editorialConsensus: 'Editoryal kesişim',
  learningLeverage: 'Öğrenme kaldıracı',
  preparationFit: 'Hazırlık uygunluğu',
  difficultyFit: 'Okuma eşiği',
  durability: 'Kalıcılık',
};

export function assertReadingPolicy(policy: ReadingRankingPolicy): void {
  const weightTotal = Object.values(policy.weights)
    .reduce((sum, value) => sum + value, 0);
  if (Math.abs(weightTotal - 1) > Number.EPSILON * 10) {
    throw new Error(`Reading ranking weights must total 1; received ${weightTotal}.`);
  }
  const thresholds = policy.maturity.map((item) => item.minScore);
  if (!thresholds.length || thresholds.some((value, index) => index > 0 && value >= thresholds[index - 1])
    || thresholds.at(-1) !== 0) {
    throw new Error('Maturity thresholds must descend strictly and end at 0.');
  }
}

assertReadingPolicy(DEFAULT_READING_POLICY);
