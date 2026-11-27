import {
  PII_CATEGORIES,
  PSEUDONYM_PREFIXES,
  type DetectedEntity,
  type PIICategory,
  type PseudonymMapping,
  type RedactedSegment,
  type RedactionMode,
  type RedactionResult,
} from '../types/privacy';

export function createEmptyPseudonymMapping(): PseudonymMapping {
  return {
    EMAIL: {},
    PHONE: {},
    IPV4: {},
    PAN: {},
    AADHAAR: {},
    CREDIT_CARD: {},
  };
}

export function clonePseudonymMapping(mapping: PseudonymMapping): PseudonymMapping {
  const copy = createEmptyPseudonymMapping();
  for (const cat of PII_CATEGORIES) {
    copy[cat] = { ...mapping[cat] };
  }
  return copy;
}

/**
 * Generates a partial mask preserving only safe contextual characters per PII category.
 */
export function applyPartialMask(type: PIICategory, value: string): string {
  switch (type) {
    case 'EMAIL': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) return '[REDACTED]';
      const local = value.slice(0, atIdx);
      const domain = value.slice(atIdx + 1);
      if (local.length <= 1) {
        return `*@${domain}`;
      }
      return `${local[0]}***@${domain}`;
    }

    case 'PHONE': {
      const digits = value.replace(/\D/g, '');
      if (digits.length < 4) return 'XXXX';
      const last4 = digits.slice(-4);
      const hasPlus91 = /^\s*\+91/.test(value);
      return hasPlus91 ? `+91 XXXXXX${last4}` : `XXXXXX${last4}`;
    }

    case 'CREDIT_CARD': {
      const digits = value.replace(/\D/g, '');
      if (digits.length < 4) return 'XXXX';
      const last4 = digits.slice(-4);
      const maskedPrefixCount = digits.length - 4;
      const groups: string[] = [];
      let remaining = maskedPrefixCount;
      while (remaining > 0) {
        const chunk = Math.min(4, remaining);
        groups.push('X'.repeat(chunk));
        remaining -= chunk;
      }
      groups.push(last4);
      return groups.join('-');
    }

    case 'AADHAAR': {
      const digits = value.replace(/\D/g, '');
      if (digits.length !== 12) return 'XXXX XXXX XXXX';
      return `XXXX XXXX ${digits.slice(-4)}`;
    }

    case 'PAN': {
      if (value.length !== 10) return 'XXXXXXXXXX';
      return `XXXXXXXX${value.slice(-2).toUpperCase()}`;
    }

    case 'IPV4': {
      const parts = value.split('.');
      if (parts.length !== 4) return 'XXX.XXX.XXX.XXX';
      return `XXX.XXX.${parts[2]}.${parts[3]}`;
    }

    default:
      return '[REDACTED]';
  }
}

function getOrAssignPseudonym(
  type: PIICategory,
  normalizedKey: string,
  mapping: PseudonymMapping
): string {
  const categoryMap = mapping[type];
  if (categoryMap[normalizedKey]) {
    return categoryMap[normalizedKey];
  }
  const nextIndex = Object.keys(categoryMap).length + 1;
  const padded = String(nextIndex).padStart(2, '0');
  const token = `${PSEUDONYM_PREFIXES[type]}_${padded}`;
  categoryMap[normalizedKey] = token;
  return token;
}

/**
 * Sanitizes text using validated non-overlapping entities and the selected redaction mode.
 * Applies replacements from right to left using original offsets to prevent index shifting,
 * while computing exact sanitized offsets in left-to-right order for safe UI diff highlighting.
 */
export function redactText(
  originalText: string,
  entities: DetectedEntity[],
  mode: RedactionMode,
  existingMapping?: PseudonymMapping
): RedactionResult {
  const workingMapping = existingMapping
    ? clonePseudonymMapping(existingMapping)
    : createEmptyPseudonymMapping();

  if (!originalText || entities.length === 0) {
    return {
      sanitizedText: originalText,
      segments: [],
      pseudonymMapping: workingMapping,
      mode,
    };
  }

  // Ensure entities are sorted left-to-right for deterministic first-occurrence pseudonym numbering
  const sortedAsc = [...entities].sort((a, b) => a.startIndex - b.startIndex);

  const replacements = sortedAsc.map((entity) => {
    let replacement: string;
    if (mode === 'FULL_MASK') {
      replacement = '[REDACTED]';
    } else if (mode === 'PARTIAL_MASK') {
      replacement = applyPartialMask(entity.type, entity.value);
    } else {
      replacement = getOrAssignPseudonym(entity.type, entity.normalizedValue, workingMapping);
    }
    return { entity, replacement };
  });

  // Apply replacements from right to left using original character offsets
  let sanitizedText = originalText;
  for (let i = replacements.length - 1; i >= 0; i -= 1) {
    const { entity, replacement } = replacements[i];
    sanitizedText =
      sanitizedText.slice(0, entity.startIndex) +
      replacement +
      sanitizedText.slice(entity.endIndex);
  }

  // Compute sanitized segment positions left-to-right for DiffView highlighting
  const segments: RedactedSegment[] = [];
  let cumulativeDelta = 0;
  for (let i = 0; i < replacements.length; i += 1) {
    const { entity, replacement } = replacements[i];
    const sanitizedStart = entity.startIndex + cumulativeDelta;
    const sanitizedEnd = sanitizedStart + replacement.length;
    cumulativeDelta += replacement.length - (entity.endIndex - entity.startIndex);

    segments.push({
      id: `seg_${i + 1}_${entity.type}_${sanitizedStart}`,
      entityId: entity.id,
      type: entity.type,
      originalStart: entity.startIndex,
      originalEnd: entity.endIndex,
      sanitizedStart,
      sanitizedEnd,
      replacement,
      validation: entity.validation,
    });
  }

  return {
    sanitizedText,
    segments,
    pseudonymMapping: workingMapping,
    mode,
  };
}
