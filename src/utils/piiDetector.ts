import {
  PII_CATEGORIES,
  type CategoryCounts,
  type DetectedEntity,
  type DetectionResult,
  type PIICategory,
  type ValidationResult,
  type ValidationSummary,
} from '../types/privacy';
import {
  validateAadhaarCandidate,
  validateEmailStructure,
  validateIPv4,
  validateIndianPhone,
  validateLuhn,
  validatePAN,
} from './validators';

interface CandidateSpan {
  type: PIICategory;
  value: string;
  normalizedValue: string;
  startIndex: number;
  endIndex: number;
  validation: ValidationResult;
}

interface BlockedSpan {
  startIndex: number;
  endIndex: number;
}

const CATEGORY_PRIORITY: Record<PIICategory, number> = {
  EMAIL: 6,
  CREDIT_CARD: 5,
  AADHAAR: 4,
  IPV4: 3,
  PAN: 2,
  PHONE: 1,
};

export function createEmptyCounts(): CategoryCounts {
  return {
    EMAIL: 0,
    PHONE: 0,
    IPV4: 0,
    PAN: 0,
    AADHAAR: 0,
    CREDIT_CARD: 0,
  };
}

function spansOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Detects and validates all supported PII entities in a text document,
 * resolving overlapping candidates deterministically.
 */
export function detectPII(text: string): DetectionResult {
  if (!text) {
    return {
      entities: [],
      entityCounts: createEmptyCounts(),
      uniqueEntityCounts: createEmptyCounts(),
      totalEntities: 0,
      totalUniqueEntities: 0,
      validationSummary: {
        totalCandidatesChecked: 0,
        validCount: 0,
        rejectedCount: 0,
        luhnPassed: 0,
        luhnRejected: 0,
        ipv4Passed: 0,
        ipv4Rejected: 0,
        rejectedByCategory: {},
        notes: [],
      },
    };
  }

  const candidates: CandidateSpan[] = [];
  const blockedNumericSpans: BlockedSpan[] = [];
  const rejectedByCategory: Partial<Record<PIICategory, number>> = {};

  let totalCandidatesChecked = 0;
  let luhnPassed = 0;
  let luhnRejected = 0;
  let ipv4Passed = 0;
  let ipv4Rejected = 0;

  const recordRejection = (category: PIICategory) => {
    rejectedByCategory[category] = (rejectedByCategory[category] ?? 0) + 1;
  };

  // 1. EMAIL candidates
  const emailRegex =
    /(?<![A-Za-z0-9._%+-])([A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9])?@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,24})(?![A-Za-z0-9_%+-]|\.[A-Za-z0-9])/g;
  for (const match of text.matchAll(emailRegex)) {
    const value = match[1];
    const startIndex = match.index ?? 0;
    const endIndex = startIndex + value.length;
    totalCandidatesChecked += 1;
    const outcome = validateEmailStructure(value);
    if (outcome.isValid) {
      candidates.push({
        type: 'EMAIL',
        value,
        normalizedValue: outcome.normalizedValue,
        startIndex,
        endIndex,
        validation: outcome.validation,
      });
    } else {
      recordRejection('EMAIL');
    }
  }

  // 2. CREDIT_CARD candidates (13-19 digits, Luhn verified)
  // Any 13-19 digit sequence that fails Luhn is blocked from triggering sub-matches (like Aadhaar or Phone).
  const creditCardRegex =
    /(?<![\dA-Za-z]|\d[-.])((?:\d[\s-]?){12,18}\d)(?![\dA-Za-z]|[-.]\d)/g;
  for (const match of text.matchAll(creditCardRegex)) {
    const value = match[1];
    const startIndex = match.index ?? 0;
    const endIndex = startIndex + value.length;
    const digitsCount = value.replace(/[\s-]/g, '').length;
    if (digitsCount < 13 || digitsCount > 19) {
      continue;
    }
    totalCandidatesChecked += 1;
    const outcome = validateLuhn(value);
    if (outcome.isValid) {
      luhnPassed += 1;
      candidates.push({
        type: 'CREDIT_CARD',
        value,
        normalizedValue: outcome.normalizedValue,
        startIndex,
        endIndex,
        validation: outcome.validation,
      });
    } else {
      luhnRejected += 1;
      recordRejection('CREDIT_CARD');
      blockedNumericSpans.push({ startIndex, endIndex });
    }
  }

  // 3. IPV4 candidates (avoid version prefixes like v1.2.3.4; allow trailing sentence punctuation unless followed by digit/letter/octet)
  const ipv4Regex = /(?<![\dA-Za-z]|\d\.)(\d{1,3}(?:\.\d{1,3}){3})(?![\dA-Za-z]|\.\d)/g;
  for (const match of text.matchAll(ipv4Regex)) {
    const value = match[1];
    const startIndex = match.index ?? 0;
    const endIndex = startIndex + value.length;
    totalCandidatesChecked += 1;
    const outcome = validateIPv4(value);
    if (outcome.isValid) {
      ipv4Passed += 1;
      candidates.push({
        type: 'IPV4',
        value,
        normalizedValue: outcome.normalizedValue,
        startIndex,
        endIndex,
        validation: outcome.validation,
      });
    } else {
      ipv4Rejected += 1;
      recordRejection('IPV4');
    }
  }

  // 4. AADHAAR-like 12-digit candidates (continuous, space-separated, or hyphenated)
  const aadhaarRegex =
    /(?<![\d+]|\d[-.])(\d{4}(?:[\s-]?)\d{4}(?:[\s-]?)\d{4})(?!\d|[-.]\d)/g;
  for (const match of text.matchAll(aadhaarRegex)) {
    const value = match[1];
    const startIndex = match.index ?? 0;
    const endIndex = startIndex + value.length;
    const overlapsBlocked = blockedNumericSpans.some((b) =>
      spansOverlap(startIndex, endIndex, b.startIndex, b.endIndex)
    );
    if (overlapsBlocked) {
      continue;
    }
    totalCandidatesChecked += 1;
    const outcome = validateAadhaarCandidate(value);
    if (outcome.isValid) {
      candidates.push({
        type: 'AADHAAR',
        value,
        normalizedValue: outcome.normalizedValue,
        startIndex,
        endIndex,
        validation: outcome.validation,
      });
    } else {
      recordRejection('AADHAAR');
    }
  }

  // 5. Indian PAN candidates ([A-Z]{5}[0-9]{4}[A-Z], case-insensitive)
  const panRegex = /(?<![A-Za-z0-9])([A-Za-z]{5}[0-9]{4}[A-Za-z])(?![A-Za-z0-9])/g;
  for (const match of text.matchAll(panRegex)) {
    const value = match[1];
    const startIndex = match.index ?? 0;
    const endIndex = startIndex + value.length;
    totalCandidatesChecked += 1;
    const outcome = validatePAN(value);
    if (outcome.isValid) {
      candidates.push({
        type: 'PAN',
        value,
        normalizedValue: outcome.normalizedValue,
        startIndex,
        endIndex,
        validation: outcome.validation,
      });
    } else {
      recordRejection('PAN');
    }
  }

  // 6. Indian Phone candidates (+91 / 0 prefixed or 10-digit mobile starting 6-9)
  const phoneRegex =
    /(?<![\dA-Za-z]|\d[-.])((?:\+91[\s-]?|0[\s-]?)?[6-9](?:[\s-]?\d){9})(?![\dA-Za-z]|[-.]\d)/g;
  for (const match of text.matchAll(phoneRegex)) {
    const value = match[1];
    const startIndex = match.index ?? 0;
    const endIndex = startIndex + value.length;
    const overlapsBlocked = blockedNumericSpans.some((b) =>
      spansOverlap(startIndex, endIndex, b.startIndex, b.endIndex)
    );
    if (overlapsBlocked) {
      continue;
    }
    totalCandidatesChecked += 1;
    const outcome = validateIndianPhone(value);
    if (outcome.isValid) {
      candidates.push({
        type: 'PHONE',
        value,
        normalizedValue: outcome.normalizedValue,
        startIndex,
        endIndex,
        validation: outcome.validation,
      });
    } else {
      recordRejection('PHONE');
    }
  }

  // Sort by highest priority first, then longest match, then earliest startIndex
  // so deterministic greedy non-overlapping selection keeps the best complete candidate.
  const ranked = [...candidates].sort((a, b) => {
    const prioDiff = CATEGORY_PRIORITY[b.type] - CATEGORY_PRIORITY[a.type];
    if (prioDiff !== 0) return prioDiff;
    const lenDiff = b.endIndex - b.startIndex - (a.endIndex - a.startIndex);
    if (lenDiff !== 0) return lenDiff;
    return a.startIndex - b.startIndex;
  });

  const accepted: CandidateSpan[] = [];
  for (const candidate of ranked) {
    const hasOverlap = accepted.some((existing) =>
      spansOverlap(candidate.startIndex, candidate.endIndex, existing.startIndex, existing.endIndex)
    );
    if (!hasOverlap) {
      accepted.push(candidate);
    }
  }

  // Re-sort accepted entities strictly in document order (startIndex ascending)
  accepted.sort((a, b) => a.startIndex - b.startIndex);

  const entities: DetectedEntity[] = accepted.map((item, idx) => ({
    id: `ent_${idx + 1}_${item.type}_${item.startIndex}`,
    type: item.type,
    value: item.value,
    normalizedValue: item.normalizedValue,
    startIndex: item.startIndex,
    endIndex: item.endIndex,
    validation: item.validation,
    status: 'VALIDATED',
  }));

  const entityCounts = createEmptyCounts();
  const uniqueSets: Record<PIICategory, Set<string>> = {
    EMAIL: new Set(),
    PHONE: new Set(),
    IPV4: new Set(),
    PAN: new Set(),
    AADHAAR: new Set(),
    CREDIT_CARD: new Set(),
  };

  for (const entity of entities) {
    entityCounts[entity.type] += 1;
    uniqueSets[entity.type].add(entity.normalizedValue);
  }

  const uniqueEntityCounts = createEmptyCounts();
  let totalUniqueEntities = 0;
  for (const cat of PII_CATEGORIES) {
    uniqueEntityCounts[cat] = uniqueSets[cat].size;
    totalUniqueEntities += uniqueEntityCounts[cat];
  }

  const rejectedCount = Object.values(rejectedByCategory).reduce(
    (acc, val) => acc + (val ?? 0),
    0
  );

  const notes: string[] = [];
  if (luhnRejected > 0) {
    notes.push(
      `${luhnRejected} credit-card numeric candidate(s) failed Luhn Mod-10 checksum and were excluded.`
    );
  }
  if (ipv4Rejected > 0) {
    notes.push(
      `${ipv4Rejected} IPv4 candidate(s) failed octet range (0-255) validation and were excluded.`
    );
  }

  const validationSummary: ValidationSummary = {
    totalCandidatesChecked,
    validCount: entities.length,
    rejectedCount,
    luhnPassed,
    luhnRejected,
    ipv4Passed,
    ipv4Rejected,
    rejectedByCategory,
    notes,
  };

  return {
    entities,
    entityCounts,
    uniqueEntityCounts,
    totalEntities: entities.length,
    totalUniqueEntities,
    validationSummary,
  };
}
