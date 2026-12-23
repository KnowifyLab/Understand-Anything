import MiniSearch from "minisearch";
import type { GraphNode } from "./types.js";
import { CJK, normalizeIdentifier, tokenize, tokenizeQuery } from "./search-tokenizer.js";

export interface SearchResult {
  nodeId: string;
  score: number; // 0 = perfect match, 1 = worst match
  rawScore?: number;
  matchedFields?: string[];
}

export interface SearchOptions {
  types?: GraphNode["type"][];
  limit?: number;
}

const BOOST = {
  name: 4, filePath: 3, id: 3, tags: 2.5,
  domainMeta: 2, knowledgeMeta: 2, figmaMeta: 2, summary: 1.5, languageNotes: 1,
};

// Structural node kinds win ties within a search tier; a file or class that
// owns a concept is usually the better landing spot than one of its methods.
const KIND_ADJUSTMENT: Partial<Record<GraphNode["type"], number>> = {
  file: -0.06,
  module: -0.045,
  class: -0.03,
};
const IDENTIFIER_FIELDS = new Set(["name", "filePath", "id"]);
const METADATA_FIELDS = new Set(["tags", "domainMeta", "knowledgeMeta", "figmaMeta"]);
const PROSE_FIELDS = new Set(["summary", "languageNotes"]);

/**
 * Ranking adjustment by strongest matched field group: identifier matches are
 * neutral, tags/metadata get a small lift over prose, and summary-only matches
 * are penalized so small helper summaries do not bury the file they belong to.
 */
function fieldAdjustment(matchedFields: string[]): number {
  if (matchedFields.some((field) => IDENTIFIER_FIELDS.has(field))) return 0;
  if (matchedFields.some((field) => METADATA_FIELDS.has(field))) return -0.02;
  if (matchedFields.some((field) => PROSE_FIELDS.has(field))) return 0.08;
  return 0;
}

function extractField(node: GraphNode, field: string): string {
  if (field === "domainMeta") {
    const meta = node.domainMeta;
    return [meta?.entities?.join(" "), meta?.businessRules?.join(" "),
      meta?.crossDomainInteractions?.join(" "), meta?.entryPoint, meta?.entryType].filter(Boolean).join(" ");
  }
  if (field === "knowledgeMeta") {
    const meta = node.knowledgeMeta;
    return [meta?.wikilinks?.join(" "), meta?.backlinks?.join(" "), meta?.category, meta?.content].filter(Boolean).join(" ");
  }
  if (field === "tags") return node.tags.join(" ");
  if (field === "figmaMeta") {
    const meta = node.figmaMeta;
    return [meta?.nodeId, meta?.figmaType, meta?.tokenKind, meta?.tokenValue,
      meta?.componentKey, meta?.prototypeTargets?.join(" ")].filter(Boolean).join(" ");
  }
  return String(node[field as keyof GraphNode] ?? "");
}

export class SearchEngine {
  private index!: MiniSearch<GraphNode>;
  private nodes = new Map<string, GraphNode>();

  constructor(nodes: GraphNode[]) {
    this.updateNodes(nodes);
  }

  search(query: string, options?: SearchOptions): SearchResult[] {
    if (!query.trim()) return [];
    const limit = options?.limit ?? 50;
    if (!Number.isInteger(limit) || limit < 0) throw new RangeError("limit must be a non-negative integer");
    if (limit === 0) return [];
    const exactQuery = normalizeIdentifier(query.trim());
    const results = this.index.search(query, {
      tokenize: tokenizeQuery,
      boost: BOOST,
      prefix: (term) => !CJK.test(term),
      fuzzy: (term) => !CJK.test(term) && term.length >= 4 ? 0.2 : false,
      filter: (result) => !options?.types?.length || options.types.includes(this.nodes.get(result.id)!.type),
    }).map((result) => {
      const node = this.nodes.get(result.id)!;
      const path = normalizeIdentifier(node.filePath ?? "");
      const identifiers = [normalizeIdentifier(node.id), normalizeIdentifier(node.name), path, path.split("/").at(-1) ?? ""];
      const exact = identifiers.includes(exactQuery);
      const prefix = identifiers.some((id) => id.startsWith(exactQuery));
      const matchedFields = [...new Set(Object.values(result.match).flat())].sort();
      return {
        result,
        tier: exact ? 2 : prefix ? 1 : 0,
        matchedFields,
        kindAdjustment: KIND_ADJUSTMENT[node.type] ?? 0,
        fieldAdjustment: fieldAdjustment(matchedFields),
      };
    });
    const topScore = results.reduce((top, { result }) => Math.max(top, result.score), 0);
    return results.map(({ result, tier, matchedFields, kindAdjustment, fieldAdjustment: fieldAdj }) => {
      // Separate exact/prefix tiers preserve symbol ranking and dashboard polarity.
      // Non-exact scores stay within [0.2, 1] so the three tiers never overlap.
      const quality = result.score / (result.score + 3);
      const relative = topScore ? result.score / topScore : 0;
      const score = tier === 2 ? 0 : tier === 1
        ? Math.max(0.01, 0.03 + 0.15 * (1 - relative * quality) + kindAdjustment * 0.25)
        : Math.min(1, Math.max(0.2, 0.26 + 0.66 * (1 - relative * quality) + fieldAdj + kindAdjustment));
      return {
        nodeId: String(result.id), score, rawScore: result.score, matchedFields,
      };
    }).sort((a, b) => a.score - b.score || b.rawScore - a.rawScore || a.nodeId.localeCompare(b.nodeId))
      .slice(0, limit);
  }

  updateNodes(nodes: GraphNode[]): void {
    const index = new MiniSearch<GraphNode>({
      fields: Object.keys(BOOST), extractField, tokenize,
      // MiniSearch uses BM25+; keep its documented scoring parameters explicit.
      searchOptions: { bm25: { k: 1.2, b: 0.7, d: 0.5 } },
    });
    index.addAll(nodes);
    this.nodes = new Map(nodes.map((node) => [node.id, node]));
    this.index = index;
  }
}
