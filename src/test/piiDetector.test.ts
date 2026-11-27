import { describe, expect, it } from 'vitest';
import { detectPII } from '../utils/piiDetector';
import { NOISY_SAMPLE_TEXT } from '../utils/sampleData';
import { validateLuhn } from '../utils/validators';

describe('piiDetector & validators', () => {
  it('returns zero counts for empty and clean inputs', () => {
    const empty = detectPII('');
    expect(empty.totalEntities).toBe(0);
    expect(empty.totalUniqueEntities).toBe(0);

    const clean = detectPII('Hello world! Meeting at 3 PM in conference room B.');
    expect(clean.totalEntities).toBe(0);
    expect(clean.totalUniqueEntities).toBe(0);
  });

  it('detects normal and repeated emails accurately without surrounding punctuation', () => {
    const text = 'Contact [rahul@example.com], again rahul@example.com. Backup: SUMIT@Example.ORG!';
    const result = detectPII(text);
    const emails = result.entities.filter((e) => e.type === 'EMAIL');

    expect(emails).toHaveLength(3);
    expect(emails.map((e) => e.value)).toEqual([
      'rahul@example.com',
      'rahul@example.com',
      'SUMIT@Example.ORG',
    ]);
    expect(result.entityCounts.EMAIL).toBe(3);
    expect(result.uniqueEntityCounts.EMAIL).toBe(2);
  });

  it('detects 10-digit, +91, and 0-prefixed Indian mobile numbers while avoiding invalid prefixes', () => {
    const text = 'Call 9876543210, +91 91234-56789, or 09988776655. Ignore 1234567890.';
    const result = detectPII(text);
    const phones = result.entities.filter((e) => e.type === 'PHONE');

    expect(phones.map((p) => p.value)).toEqual([
      '9876543210',
      '+91 91234-56789',
      '09988776655',
    ]);
  });

  it('validates IPv4 octets 0-255 and rejects out-of-range IPv4 candidates', () => {
    const text = 'Valid: 192.168.1.10 and 192.0.2.10. Invalid: 256.400.1.1.';
    const result = detectPII(text);
    const ips = result.entities.filter((e) => e.type === 'IPV4');

    expect(ips.map((ip) => ip.value)).toEqual(['192.168.1.10', '192.0.2.10']);
    expect(result.validationSummary.ipv4Passed).toBe(2);
    expect(result.validationSummary.ipv4Rejected).toBe(1);
  });

  it('detects PAN case-insensitively and preserves original casing', () => {
    const text = 'Primary PAN: ABCDE1234F, Secondary: abcde1234f, Bad: ABCD1234F';
    const result = detectPII(text);
    const pans = result.entities.filter((e) => e.type === 'PAN');

    expect(pans.map((p) => p.value)).toEqual(['ABCDE1234F', 'abcde1234f']);
    expect(result.entityCounts.PAN).toBe(2);
    expect(result.uniqueEntityCounts.PAN).toBe(1);
  });

  it('detects continuous, space-separated, and hyphenated Aadhaar-like candidates', () => {
    const text = 'A1: 234567890123 | A2: 2345 6789 0123 | A3: 2345-6789-0123';
    const result = detectPII(text);
    const aadhaars = result.entities.filter((e) => e.type === 'AADHAAR');

    expect(aadhaars).toHaveLength(3);
    expect(result.uniqueEntityCounts.AADHAAR).toBe(1);
  });

  it('validates credit card candidates with Luhn and rejects invalid 16-digit numbers without sub-matches', () => {
    expect(validateLuhn('4532015112830366').isValid).toBe(true);
    expect(validateLuhn('4532015112830367').isValid).toBe(false);

    const text =
      'Valid Card: 4532 0151 1283 0366 | Invalid Luhn: 4532015112830367 | Random 16-digit: 9876543210123456';
    const result = detectPII(text);

    expect(result.entities.filter((e) => e.type === 'CREDIT_CARD').map((c) => c.value)).toEqual([
      '4532 0151 1283 0366',
    ]);
    // Rejected 16-digit numbers must NOT be partially matched as Aadhaar or Phone
    expect(result.entities.filter((e) => e.type === 'AADHAAR')).toHaveLength(0);
    expect(result.entities.filter((e) => e.type === 'PHONE')).toHaveLength(0);
    expect(result.validationSummary.luhnPassed).toBe(1);
    expect(result.validationSummary.luhnRejected).toBe(2);
  });

  it('detects all 6 categories and rejects the invalid 16-digit candidate in NOISY_SAMPLE_TEXT', () => {
    const result = detectPII(NOISY_SAMPLE_TEXT);

    expect(result.entityCounts).toEqual({
      EMAIL: 3,
      PHONE: 1,
      IPV4: 1,
      PAN: 1,
      AADHAAR: 1,
      CREDIT_CARD: 1,
    });
    expect(result.uniqueEntityCounts).toEqual({
      EMAIL: 2,
      PHONE: 1,
      IPV4: 1,
      PAN: 1,
      AADHAAR: 1,
      CREDIT_CARD: 1,
    });
    expect(result.totalEntities).toBe(8);
    expect(result.totalUniqueEntities).toBe(7);
    expect(result.validationSummary.luhnRejected).toBe(1);
  });

  it('prevents overlapping phone detections inside IPv4 or Aadhaar spans', () => {
    const text = 'IP 192.168.1.10 and Aadhaar 987654321012 and +919876543210';
    const result = detectPII(text);
    expect(result.entities.map((e) => e.type)).toEqual(['IPV4', 'AADHAAR', 'PHONE']);
  });

  it('rejects hyphenated fragments inside 20-digit IDs and software version strings like v1.2.3.4', () => {
    const text =
      'Release v1.2.3.4 and build 1.2.3.4rc1. Long tracking ID: 4532-0151-1283-0366-9999 and 1234-5678-9012-3456-7890.';
    const result = detectPII(text);
    expect(result.entities).toHaveLength(0);
    expect(result.totalEntities).toBe(0);
  });
});
