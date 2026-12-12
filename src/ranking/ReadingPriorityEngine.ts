import { CRITERION_LABELS, DEFAULT_READING_POLICY, assertReadingPolicy } from './policy.ts';
import { readingGraphFor, type ReadingGraph } from './readingGraph.ts';
import type {
  Catalog,
  CatalogBook,
  CriterionId,
  CriterionResult,
  ReadingAudience,
  ReadingPriorityResult,
  ReadingRankingPolicy,
  ReadingRankingSnapshot,
  ReadinessLevel,
  SelectionCollection,
  SelectionGroup,
} from './types.ts';

const clamp = (value: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, value));
const round = (value: number, digits = 1) => Number(value.toFixed(digits));

type RawCriteria = Record<CriterionId, number>;

const AUDIENCES: readonly ReadingAudience[] = ['general', 'children'];

/** The reader a book is ranked for. Only the catalog category decides it. */
export function readingAudience(book: CatalogBook): ReadingAudience {
  return (book.categories ?? []).includes('children') ? 'children' : 'general';
}

interface RawAssessment {
  book: CatalogBook;
  raw: RawCriteria;
  confidence: Record<CriterionId, number>;
}

/** Catalog-derived facts. The engine has no personal input: purchases,
 * wishlists, reading states, reading records and the personal queue are
 * records kept for the reader and never change a score, rank or maturity. */
export class CatalogReadingProfile {
  private readonly graph: ReadingGraph;
  private readonly maxSources: number;
  private readonly maxLeverage: number;
  private readonly referenceYear: number;
  private readonly collections: ReadonlyMap<string, SelectionCollection>;
  private readonly groups: ReadonlyMap<string, SelectionGroup>;
  private readonly focus: Readonly<Record<string, number>> | undefined;
  private readonly categoryLabels: ReadonlyMap<string, string>;

  constructor(catalog: Catalog, referenceYear = DEFAULT_READING_POLICY.referenceYear) {
    this.graph = readingGraphFor(catalog);
    this.referenceYear = referenceYear;
    this.collections = new Map((catalog.collections ?? []).map((item) => [item.id, item]));
    this.groups = new Map((catalog.groups ?? []).map((item) => [item.id, item]));
    this.focus = catalog.learningFocus?.categories;
    this.categoryLabels = new Map((catalog.categories ?? []).map((item) => [item.id, item.label]));
    this.maxSources = Math.max(1, ...catalog.books.map((book) => this.sources(book).size));
    this.maxLeverage = Math.max(1, ...catalog.books.map((book) => this.leverage(book.id)));
  }

  assess(book: CatalogBook): RawAssessment {
    return {
      book,
      raw: {
        goalFit: this.goalFit(book),
        editorialConsensus: this.editorialConsensus(book),
        learningLeverage: this.leverage(book.id) / this.maxLeverage,
        preparationFit: this.preparationFit(book),
        difficultyFit: this.difficultyFit(book),
        durability: this.durability(book),
      },
      confidence: this.criterionConfidence(book),
    };
  }

  evidence(
    id: CriterionId,
    assessment: RawAssessment,
    normalized: number,
  ): string {
    const { book } = assessment;
    const percent = Math.round(normalized * 100);
    const children = readingAudience(book) === 'children';

    switch (id) {
      case 'goalFit': {
        if (children) return 'Çocuk kitabı. Çocuk kitapları kendi aralarında sıralanır. Yetişkin öğrenme hedefi bu kitaplara uygulanmaz.';
        if (!this.focus) return 'Katalogda bir öğrenme hedefi yok. Bu ölçüt sıralamayı değiştirmez.';
        const best = this.focusCategory(book);
        if (!best) return 'Kitabın konusu öğrenme hedefinizin dışında.';
        const label = this.categoryLabels.get(best.id) ?? best.id;
        return best.weight >= 1
          ? `${label} öğrenme hedefinizde. Uyum %${percent}.`
          : `${label} öğrenme hedefinize yakın bir alan. Uyum %${percent}.`;
      }
      case 'editorialConsensus':
        return `${this.sources(book).size} bağımsız kaynak öneriyor; ${children ? 'çocuk kitapları arasında' : 'güncel kataloğa göre'} %${percent}.`;
      case 'learningLeverage':
        return `${this.graph.unlockCount(book.id)} devam kitabı ve ${this.graph.companionCount(book.id)} eşlikçiyle bağlantılı; ${children ? 'çocuk kitapları arasında' : 'güncel ilişki ağına göre'} %${percent}.`;
      case 'preparationFit': {
        const required = this.graph.requiredCount(book.id);
        const optional = this.graph.prerequisiteCount(book.id);
        if (required) return `${required} zorunlu hazırlık okuması var; hazırlık yükü puana yansıtıldı.`;
        return optional === 0
          ? 'Bu kitap için ayrıca bir hazırlık okuması önerilmiyor.'
          : `${optional} isteğe bağlı hazırlık okuması var; puanı düşürmez.`;
      }
      case 'difficultyFit':
        return children
          ? `Çocuk kitabı; genç okurun eşiğine göre değerlendirildi, uyum %${percent}.`
          : `Konudan ve sayfa sayısından türetilmiş zorluk ${String(this.difficulty(book)).replace('.', ',')}/5; sürdürülebilir okuma eşiğine uyum %${percent}.`;
      case 'durability':
        return (book.years?.length ?? 0) > 0
          ? `Güncellik ve kalıcı ilke dengesi %${percent}.`
          : `Yayın yılı katalogda yok; kalıcılık tahmini %${percent}.`;
    }
  }

  /** The book's category that serves the learning goal most. */
  private focusCategory(book: CatalogBook): { id: string; weight: number } | undefined {
    let best: { id: string; weight: number } | undefined;
    for (const id of book.categories ?? []) {
      const weight = this.focus?.[id] ?? 0;
      if (weight > 0 && (!best || weight > best.weight)) best = { id, weight };
    }
    return best;
  }

  /** 1 when a category is the goal itself, 0.5 for a related field, 0 otherwise.
   * Children's books are ranked among themselves, so the adult goal does not apply;
   * without a goal in the catalog every book scores the same and the order is unchanged. */
  private goalFit(book: CatalogBook): number {
    if (!this.focus || readingAudience(book) === 'children') return 1;
    return clamp(this.focusCategory(book)?.weight ?? 0);
  }

  private leverage(bookId: string): number {
    return this.graph.unlockCount(bookId) + this.graph.companionCount(bookId);
  }

  /** The independent sources that recommend the book. Sections of one source
   * count once; a list on which a book merely appears, such as a shelf photo
   * or a desk seen in a video, is not a recommendation. Without collection
   * records (a bare catalog) every list is its own source. */
  private sources(book: CatalogBook): Set<string> {
    if (!this.collections.size) return new Set(book.collectionIds ?? []);
    const sources = new Set<string>();
    const entries = book.memberships?.length
      ? book.memberships
      : (book.collectionIds ?? []).map((collectionId) => ({ collectionId, groupId: undefined }));
    for (const entry of entries) {
      const collection = this.collections.get(entry.collectionId);
      if (!collection || collection.countsAsSelection === false) continue;
      if (entry.groupId && this.groups.get(entry.groupId)?.recommendation === false) continue;
      sources.add(collection.selectionSource ?? collection.id);
    }
    return sources;
  }

  private editorialConsensus(book: CatalogBook): number {
    return Math.log2(1 + this.sources(book).size) / Math.log2(1 + this.maxSources);
  }

  /** Only a required prerequisite is a load; a suggested one costs nothing. */
  private preparationFit(book: CatalogBook): number {
    return 1 / (1 + this.graph.requiredCount(book.id) * 0.35);
  }

  /** 1 (easy) to 5 (hard): the field, and the length when a page count is known. */
  private difficulty(book: CatalogBook): number {
    const hard = new Set(['finance', 'economy', 'science', 'technology', 'philosophy', 'systems']);
    const easy = new Set(['children', 'literature', 'biography', 'productivity']);
    let field = 3;
    if ((book.categories ?? []).some((id) => hard.has(id))) field += 1;
    if ((book.categories ?? []).some((id) => easy.has(id))) field -= 1;
    if ((book.collectionIds ?? []).includes('mit')) field += 1;
    field = Math.max(1, Math.min(5, field));
    const counts = Object.values(book.pageCounts ?? {}).map((record) => record.pages).filter((pages) => pages > 0);
    if (!counts.length) return field;
    const pages = counts.reduce((sum, value) => sum + value, 0) / counts.length;
    const length = pages <= 200 ? 2 : pages <= 400 ? 3 : pages <= 650 ? 4 : 5;
    return (field + length) / 2;
  }

  /** An easy book is within reach; only a book harder than the sustainable threshold loses fit. */
  private difficultyFit(book: CatalogBook): number {
    // Children's books are measured against a young reader, not an adult one.
    if ((book.categories ?? []).includes('children')) return 1;
    return 1 - Math.max(0, this.difficulty(book) - 3) / 4;
  }

  /** A work still read long after it first appeared has proved it lasts (fifty years and more count fully).
   * In a fast-moving field a newer book is the more current one. A year before the common era is negative. */
  private durability(book: CatalogBook): number {
    const years = book.years ?? [];
    if (!years.length) return 0.55;
    const tactical = (book.categories ?? [])
      .some((id) => ['technology', 'marketing'].includes(id));
    if (tactical) return clamp(0.35 + (Math.max(...years) - 1990) / 60);
    const age = Math.max(0, this.referenceYear - Math.min(...years));
    return clamp(0.6 + 0.4 * Math.min(1, age / 50));
  }

  private criterionConfidence(book: CatalogBook): Record<CriterionId, number> {
    const hasCategories = (book.categories?.length ?? 0) > 0;
    const hasCollections = (book.collectionIds?.length ?? 0) > 0;
    const hasYear = (book.years?.length ?? 0) > 0;

    return {
      goalFit: hasCategories ? 0.85 : 0.4,
      editorialConsensus: hasCollections ? 1 : 0.55,
      learningLeverage: 0.9,
      preparationFit: 0.9,
      difficultyFit: hasCategories ? 0.8 : 0.5,
      durability: hasYear ? 0.9 : 0.5,
    };
  }
}

/** Min-max normalization is recomputed for the books in every rank call, so
 * additions, removals and relationship changes re-rank the whole catalog. */
export class CatalogNormalizer {
  normalize(assessments: readonly RawAssessment[], ids: readonly CriterionId[]): Map<string, RawCriteria> {
    const result = new Map<string, RawCriteria>();
    for (const assessment of assessments) {
      result.set(assessment.book.id, {} as RawCriteria);
    }

    for (const id of ids) {
      const values = assessments.map((assessment) => assessment.raw[id]);
      const min = Math.min(...values);
      const max = Math.max(...values);
      for (const assessment of assessments) {
        result.get(assessment.book.id)![id] = max === min
          ? clamp(assessment.raw[id])
          : clamp((assessment.raw[id] - min) / (max - min));
      }
    }

    return result;
  }
}

export class ReadingPriorityEngine {
  private readonly catalog: Catalog;
  private readonly policy: ReadingRankingPolicy;
  private readonly profile: CatalogReadingProfile;
  private readonly normalizer = new CatalogNormalizer();

  constructor(catalog: Catalog, policy: ReadingRankingPolicy = DEFAULT_READING_POLICY) {
    assertReadingPolicy(policy);
    this.catalog = catalog;
    this.policy = policy;
    this.profile = new CatalogReadingProfile(catalog, policy.referenceYear);
  }

  /** Ranks the catalog. There is deliberately no user context parameter.
   * Each audience is normalised and ranked on its own; general books take the
   * first catalog positions and children's books follow. */
  rank(): ReadingPriorityResult[] {
    if (this.catalog.books.length === 0) return [];

    const ids = Object.keys(this.policy.weights) as CriterionId[];
    const assessments = this.catalog.books.map((book) => this.profile.assess(book));
    const ranked: ReadingPriorityResult[] = [];

    for (const audience of AUDIENCES) {
      const group = assessments.filter((assessment) => readingAudience(assessment.book) === audience);
      if (!group.length) continue;
      const normalized = this.normalizer.normalize(group, ids);
      const scored = group.map((assessment) =>
        this.score(assessment, normalized.get(assessment.book.id)!, ids, audience),
      );

      scored.sort((a, b) =>
        b.score - a.score
        || b.confidence - a.confidence
        || (a.bookId < b.bookId ? -1 : a.bookId > b.bookId ? 1 : 0),
      );

      let denseRank = 0;
      let previousKey = '';
      for (const result of scored) {
        const key = `${result.score}`;
        if (key !== previousKey) {
          denseRank += 1;
          previousKey = key;
        }
        ranked.push({ ...result, rank: denseRank, ordinal: ranked.length + 1 });
      }
    }

    return ranked;
  }

  private score(
    assessment: RawAssessment,
    normalized: RawCriteria,
    ids: readonly CriterionId[],
    audience: ReadingAudience,
  ): ReadingPriorityResult {
    const criteria = ids.map((id): CriterionResult => {
      const weight = this.policy.weights[id];
      return {
        id,
        label: CRITERION_LABELS[id],
        raw: round(assessment.raw[id], 3),
        normalized: round(normalized[id], 3),
        weight,
        points: round(normalized[id] * weight * 100, 2),
        confidence: round(assessment.confidence[id] * 100, 0),
        evidence: this.profile.evidence(id, assessment, normalized[id]),
      };
    });

    const score = ids.reduce((sum, id) => sum + normalized[id] * this.policy.weights[id] * 100, 0);
    const confidence = criteria.reduce(
      (sum, criterion) => sum + criterion.confidence * criterion.weight,
      0,
    );
    const readiness = this.readiness(score);
    const reasons = [...criteria]
      .sort((a, b) => b.points - a.points)
      .slice(0, 3)
      .map((criterion) =>
        `${criterion.label}: ${criterion.points.toFixed(2)} puan. ${criterion.evidence}`,
      );

    return {
      bookId: assessment.book.id,
      audience,
      rank: 0,
      ordinal: 0,
      score: round(score, 2),
      confidence: round(confidence, 0),
      maturity: readiness.level,
      maturityLabel: readiness.label,
      criteria,
      reasons,
      policyVersion: this.policy.version,
    };
  }

  private readiness(score: number): { level: ReadinessLevel; label: string } {
    const threshold = this.policy.maturity.find((item) => score >= item.minScore)
      ?? this.policy.maturity[this.policy.maturity.length - 1];
    return { level: threshold.level, label: threshold.label };
  }
}

export class ReadingRankingViewModel {
  private readonly engine: ReadingPriorityEngine;
  private readonly now: () => Date;

  constructor(engine: ReadingPriorityEngine, now: () => Date = () => new Date()) {
    this.engine = engine;
    this.now = now;
  }

  build(): ReadingRankingSnapshot {
    const ordered = this.engine.rank();
    return {
      version: ordered[0]?.policyVersion ?? DEFAULT_READING_POLICY.version,
      generatedAt: this.now().toISOString(),
      ordered,
      byId: Object.fromEntries(
        ordered.map((item) => [item.bookId, item]),
      ),
    };
  }
}
