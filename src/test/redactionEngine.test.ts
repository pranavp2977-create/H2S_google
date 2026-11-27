import { describe, expect, it } from 'vitest';
import { detectPII } from '../utils/piiDetector';
import { createEmptyPseudonymMapping, redactText } from '../utils/redactionEngine';

const ALL_CATEGORIES_DOC = [
  'Email: rahul@example.com',
  'Phone: 9876543210',
  'Intl Phone: +91 98765 43210',
  'PAN: ABCDE1234F',
  'Aadhaar: 234567890123',
  'IP: 192.168.1.10',
  'Card: 4532015112830366',
  'Note: 🚀 Unicode café — punctuation!',
].join('\n');

describe('redactionEngine', () => {
  it('applies FULL_MASK to all categories while preserving structure and original input', () => {
    const snapshot = ALL_CATEGORIES_DOC;
    const { entities } = detectPII(ALL_CATEGORIES_DOC);
    const result = redactText(ALL_CATEGORIES_DOC, entities, 'FULL_MASK');

    expect(ALL_CATEGORIES_DOC).toBe(snapshot);
    expect(result.sanitizedText).toContain('Email: [REDACTED]');
    expect(result.sanitizedText).toContain('Phone: [REDACTED]');
    expect(result.sanitizedText).toContain('PAN: [REDACTED]');
    expect(result.sanitizedText).toContain('Aadhaar: [REDACTED]');
    expect(result.sanitizedText).toContain('IP: [REDACTED]');
    expect(result.sanitizedText).toContain('Card: [REDACTED]');
    expect(result.sanitizedText).toContain('Note: 🚀 Unicode café — punctuation!');
    expect(result.sanitizedText.split('\n')).toHaveLength(8);
  });

  it('applies category-specific PARTIAL_MASK policies accurately', () => {
    const { entities } = detectPII(ALL_CATEGORIES_DOC);
    const result = redactText(ALL_CATEGORIES_DOC, entities, 'PARTIAL_MASK');

    expect(result.sanitizedText).toContain('Email: r***@example.com');
    expect(result.sanitizedText).toContain('Phone: XXXXXX3210');
    expect(result.sanitizedText).toContain('Intl Phone: +91 XXXXXX3210');
    expect(result.sanitizedText).toContain('PAN: XXXXXXXX4F');
    expect(result.sanitizedText).toContain('Aadhaar: XXXX XXXX 0123');
    expect(result.sanitizedText).toContain('IP: XXX.XXX.1.10');
    expect(result.sanitizedText).toContain('Card: XXXX-XXXX-XXXX-0366');
  });

  it('assigns consistent pseudonyms for repeated emails and distinct placeholders for different values', () => {
    const doc = [
      '1: john@example.com',
      '2: john@example.com',
      '3: jane@example.com',
      '4: john@example.com',
      '5: john@example.com',
      '6: JOHN@example.com',
      'Phone: 9876543210',
      'PAN: ABCDE1234F',
      'Aadhaar: 234567890123',
      'IP: 192.0.2.10',
      'Card: 4532015112830366',
    ].join('\n');

    const { entities } = detectPII(doc);
    const result = redactText(doc, entities, 'PSEUDONYMIZATION');

    const lines = result.sanitizedText.split('\n');
    expect(lines[0]).toBe('1: USER_01');
    expect(lines[1]).toBe('2: USER_01');
    expect(lines[2]).toBe('3: USER_02');
    expect(lines[3]).toBe('4: USER_01');
    expect(lines[4]).toBe('5: USER_01');
    expect(lines[5]).toBe('6: USER_01');
    expect(lines[6]).toBe('Phone: PHONE_01');
    expect(lines[7]).toBe('PAN: PAN_01');
    expect(lines[8]).toBe('Aadhaar: AADHAAR_01');
    expect(lines[9]).toBe('IP: IP_01');
    expect(lines[10]).toBe('Card: CARD_01');

    // Every segment offset must match the exact slice in sanitizedText
    for (const seg of result.segments) {
      expect(result.sanitizedText.slice(seg.sanitizedStart, seg.sanitizedEnd)).toBe(
        seg.replacement
      );
    }
  });

  it('preserves session pseudonym mappings across repeated scans and resets when cleared', () => {
    const doc1 = 'Email: alice@example.com';
    const d1 = detectPII(doc1);
    const r1 = redactText(doc1, d1.entities, 'PSEUDONYMIZATION');
    expect(r1.sanitizedText).toBe('Email: USER_01');

    const doc2 = 'Email: bob@example.com and alice@example.com';
    const d2 = detectPII(doc2);
    const r2 = redactText(doc2, d2.entities, 'PSEUDONYMIZATION', r1.pseudonymMapping);
    expect(r2.sanitizedText).toBe('Email: USER_02 and USER_01');

    // After mapping reset, bob starts at USER_01
    const rReset = redactText(
      'Email: bob@example.com',
      detectPII('Email: bob@example.com').entities,
      'PSEUDONYMIZATION',
      createEmptyPseudonymMapping()
    );
    expect(rReset.sanitizedText).toBe('Email: USER_01');
  });

  it('supports instant mode switching without mutating original document', () => {
    const doc = 'Email: test@example.com | PAN: ABCDE1234F';
    const { entities } = detectPII(doc);

    const full = redactText(doc, entities, 'FULL_MASK');
    const partial = redactText(doc, entities, 'PARTIAL_MASK');
    const pseudo = redactText(doc, entities, 'PSEUDONYMIZATION');

    expect(full.sanitizedText).toBe('Email: [REDACTED] | PAN: [REDACTED]');
    expect(partial.sanitizedText).toBe('Email: t***@example.com | PAN: XXXXXXXX4F');
    expect(pseudo.sanitizedText).toBe('Email: USER_01 | PAN: PAN_01');
  });
});
