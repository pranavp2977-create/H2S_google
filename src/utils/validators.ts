import type { ValidationResult } from '../types/privacy';

export interface CandidateValidationOutcome {
  isValid: boolean;
  normalizedValue: string;
  validation: ValidationResult;
}

/**
 * Validates a credit card number candidate using the Luhn Mod-10 checksum algorithm.
 * Note: A passing Luhn checksum only verifies mathematical format validity and never proves
 * that a card exists, is active, or is usable.
 */
export function validateLuhn(raw: string): CandidateValidationOutcome {
  const digitsOnly = raw.replace(/[\s-]/g, '');

  if (!/^\d{13,19}$/.test(digitsOnly)) {
    return {
      isValid: false,
      normalizedValue: digitsOnly,
      validation: {
        isValid: false,
        stage: 'PATTERN_MATCHED',
        method: 'Luhn Mod-10 Checksum',
        statusLabel: 'Rejected (Invalid Length)',
        disclaimer: 'Candidate length must be 13-19 digits before Luhn verification.',
      },
    };
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digitsOnly.length - 1; i >= 0; i -= 1) {
    let digit = Number(digitsOnly[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  const isValid = sum % 10 === 0;

  return {
    isValid,
    normalizedValue: digitsOnly,
    validation: {
      isValid,
      stage: 'CHECKSUM_VALIDATED',
      method: 'Luhn Mod-10 Checksum',
      statusLabel: isValid ? 'Luhn Validated' : 'Luhn Rejected',
      disclaimer:
        'Luhn checksum validates digit structure only; it does not verify card issuance or active status.',
    },
  };
}

/**
 * Validates an IPv4 address candidate (four octets, each 0..255).
 */
export function validateIPv4(raw: string): CandidateValidationOutcome {
  const parts = raw.split('.');
  if (parts.length !== 4) {
    return {
      isValid: false,
      normalizedValue: raw,
      validation: {
        isValid: false,
        stage: 'PATTERN_MATCHED',
        method: 'IPv4 Octet Range (0-255)',
        statusLabel: 'Rejected (Malformed Octets)',
        disclaimer: 'IPv4 requires exactly four numeric octets.',
      },
    };
  }

  const normalizedOctets: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      return {
        isValid: false,
        normalizedValue: raw,
        validation: {
          isValid: false,
          stage: 'PATTERN_MATCHED',
          method: 'IPv4 Octet Range (0-255)',
          statusLabel: 'Rejected (Non-Numeric Octet)',
          disclaimer: 'Each IPv4 octet must be a base-10 integer between 0 and 255.',
        },
      };
    }
    // Reject multi-digit octets with leading zeros like 01 or 001 to prevent octal ambiguity.
    if (part.length > 1 && part.startsWith('0')) {
      return {
        isValid: false,
        normalizedValue: raw,
        validation: {
          isValid: false,
          stage: 'PATTERN_MATCHED',
          method: 'IPv4 Octet Range (0-255)',
          statusLabel: 'Rejected (Leading Zero Octet)',
          disclaimer: 'Ambiguous leading-zero octets are rejected.',
        },
      };
    }
    const value = Number(part);
    if (value < 0 || value > 255) {
      return {
        isValid: false,
        normalizedValue: raw,
        validation: {
          isValid: false,
          stage: 'PATTERN_MATCHED',
          method: 'IPv4 Octet Range (0-255)',
          statusLabel: 'Rejected (Octet Out of Range)',
          disclaimer: 'Each IPv4 octet must be between 0 and 255.',
        },
      };
    }
    normalizedOctets.push(value);
  }

  return {
    isValid: true,
    normalizedValue: normalizedOctets.join('.'),
    validation: {
      isValid: true,
      stage: 'FORMAT_VALIDATED',
      method: 'IPv4 Octet Range (0-255)',
      statusLabel: 'Valid IPv4 Format',
      disclaimer: 'Validates IPv4 dotted-quad format only; does not verify active host reachability.',
    },
  };
}

/**
 * Validates Indian mobile numbers: 10 digits starting with 6-9, optionally prefixed by +91 or 0.
 */
export function validateIndianPhone(raw: string): CandidateValidationOutcome {
  const compact = raw.replace(/[\s-]/g, '');
  const match = /^(?:\+91|0)?([6-9]\d{9})$/.exec(compact);

  if (!match) {
    return {
      isValid: false,
      normalizedValue: compact,
      validation: {
        isValid: false,
        stage: 'PATTERN_MATCHED',
        method: 'Indian Mobile Prefix & Length',
        statusLabel: 'Rejected (Invalid Mobile Pattern)',
        disclaimer: 'Requires a 10-digit Indian mobile number starting with 6-9.',
      },
    };
  }

  const coreTenDigits = match[1];
  return {
    isValid: true,
    normalizedValue: `+91${coreTenDigits}`,
    validation: {
      isValid: true,
      stage: 'FORMAT_VALIDATED',
      method: 'Indian Mobile Prefix & Length',
      statusLabel: 'Valid Indian Mobile Format',
      disclaimer: 'Format validation only; does not verify subscriber registration.',
    },
  };
}

/**
 * Validates Indian PAN format: 5 letters + 4 digits + 1 letter (case-insensitive).
 */
export function validatePAN(raw: string): CandidateValidationOutcome {
  const upper = raw.toUpperCase();
  const isValid = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(upper);

  return {
    isValid,
    normalizedValue: upper,
    validation: {
      isValid,
      stage: 'FORMAT_VALIDATED',
      method: 'Indian PAN Format ([A-Z]{5}[0-9]{4}[A-Z])',
      statusLabel: isValid ? 'PAN Format Match' : 'Rejected (Invalid PAN Format)',
      disclaimer:
        'Pattern match only; does not confirm official PAN registration with tax authorities.',
    },
  };
}

/**
 * Validates a 12-digit Aadhaar-like numeric candidate (continuous, space-separated, or hyphenated).
 */
export function validateAadhaarCandidate(raw: string): CandidateValidationOutcome {
  const digitsOnly = raw.replace(/[\s-]/g, '');
  const isValid = /^\d{12}$/.test(digitsOnly);

  return {
    isValid,
    normalizedValue: digitsOnly,
    validation: {
      isValid,
      stage: 'FORMAT_VALIDATED',
      method: '12-Digit Aadhaar-Like Format',
      statusLabel: isValid ? 'Aadhaar-Like Format Match' : 'Rejected (Invalid Digit Count)',
      disclaimer:
        '12-digit format match only; does not perform official UIDAI identity verification.',
    },
  };
}

/**
 * Validates email structure (standards-aligned syntax checks without claiming full RFC 5322 coverage).
 */
export function validateEmailStructure(raw: string): CandidateValidationOutcome {
  const normalized = raw.trim().toLowerCase();
  const atIndex = normalized.indexOf('@');
  if (atIndex <= 0 || atIndex !== normalized.lastIndexOf('@') || normalized.length > 254) {
    return {
      isValid: false,
      normalizedValue: normalized,
      validation: {
        isValid: false,
        stage: 'PATTERN_MATCHED',
        method: 'Email Structure Check',
        statusLabel: 'Rejected (Malformed Email)',
        disclaimer: 'Email must contain a valid local part and domain.',
      },
    };
  }

  const localPart = normalized.slice(0, atIndex);
  const domainPart = normalized.slice(atIndex + 1);

  const validLocal =
    localPart.length >= 1 &&
    localPart.length <= 64 &&
    !localPart.startsWith('.') &&
    !localPart.endsWith('.') &&
    !localPart.includes('..') &&
    /^[a-z0-9._%+-]+$/.test(localPart);

  const domainLabels = domainPart.split('.');
  const tld = domainLabels[domainLabels.length - 1] ?? '';
  const validDomain =
    domainPart.length <= 253 &&
    domainLabels.length >= 2 &&
    /^[a-z]{2,24}$/.test(tld) &&
    domainLabels.every(
      (label) =>
        label.length >= 1 &&
        label.length <= 63 &&
        !label.startsWith('-') &&
        !label.endsWith('-') &&
        /^[a-z0-9-]+$/.test(label)
    );

  const isValid = validLocal && validDomain;

  return {
    isValid,
    normalizedValue: normalized,
    validation: {
      isValid,
      stage: 'FORMAT_VALIDATED',
      method: 'Email Structure Check',
      statusLabel: isValid ? 'Valid Email Structure' : 'Rejected (Invalid Email Structure)',
      disclaimer: 'Syntactic structure check only; does not verify mailbox deliverability.',
    },
  };
}
