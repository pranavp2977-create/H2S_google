import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { useSanitizerStore } from '../store/useSanitizerStore';
import { NOISY_SAMPLE_TEXT } from '../utils/sampleData';

describe('Security & Privacy Safeguards', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    useSanitizerStore.getState().resetSession();
  });

  it('never writes raw PII values to processingLogs or default JSON audit exports', () => {
    const store = useSanitizerStore.getState();
    store.loadSample();
    store.setRedactionMode('PSEUDONYMIZATION');

    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:audit'),
      revokeObjectURL: vi.fn(),
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const jsonString = useSanitizerStore.getState().exportAuditLog(false);
    const parsed = JSON.parse(jsonString);
    const logsSerialized = JSON.stringify(useSanitizerStore.getState().processingLogs);
    const promptLogsSerialized = JSON.stringify(useSanitizerStore.getState().promptLogs);

    const sensitiveSamples = [
      'rahul@example.com',
      'sumit@example.com',
      '98765 43210',
      'ABCDE1234F',
      '234567890123',
      '4532015112830366',
      '192.0.2.10',
    ];

    for (const secret of sensitiveSamples) {
      expect(logsSerialized).not.toContain(secret);
      expect(promptLogsSerialized).not.toContain(secret);
      expect(jsonString).not.toContain(secret);
    }

    expect(parsed.pseudonymizationMappingIncluded).toBe(false);
    expect(parsed.pseudonymMapping).toBeUndefined();
    expect(parsed.processingEnvironment).toBe('CLIENT_SIDE_BROWSER_ONLY');
  });

  it('requires explicit confirmation modal in UI before exporting pseudonym mapping', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:audit'),
      revokeObjectURL: vi.fn(),
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<App />);
    await user.click(screen.getByRole('button', { name: /Load Noisy Sample/i }));
    await user.click(screen.getByRole('button', { name: /Pseudonymization/i }));
    await user.click(screen.getByRole('button', { name: /^Activity$/i }));

    await user.click(screen.getByRole('button', { name: /Export Audit \+ Mapping/i }));
    expect(
      screen.getByText('Re-Identification Risk Warning — Confirm Mapping Export')
    ).toBeInTheDocument();
    expect(clickSpy).not.toHaveBeenCalled();

    // Cancel keeps mapping private
    await user.click(screen.getByRole('button', { name: /Cancel \(Keep Mapping Private\)/i }));
    expect(clickSpy).not.toHaveBeenCalled();

    // Explicit confirm triggers export
    await user.click(screen.getByRole('button', { name: /Export Audit \+ Mapping/i }));
    await user.click(screen.getByRole('button', { name: /Confirm & Export With Mapping/i }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('keeps originalText unchanged and never persists pseudonym mappings to Web Storage', () => {
    const store = useSanitizerStore.getState();
    store.loadSample();
    store.setRedactionMode('FULL_MASK');
    store.setRedactionMode('PARTIAL_MASK');
    store.setRedactionMode('PSEUDONYMIZATION');

    expect(useSanitizerStore.getState().originalText).toBe(NOISY_SAMPLE_TEXT);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('contains no network transmission calls or dangerouslySetInnerHTML in application source', () => {
    const modules = import.meta.glob<string>(
      ['../**/*.ts', '../**/*.tsx', '!../test/**'],
      { query: '?raw', import: 'default', eager: true }
    );

    const entries = Object.entries(modules);
    expect(entries.length).toBeGreaterThan(5);
    for (const [, content] of entries) {
      expect(content).not.toMatch(/\bfetch\s*\(/);
      expect(content).not.toMatch(/\baxios\b/);
      expect(content).not.toMatch(/XMLHttpRequest/);
      expect(content).not.toContain('dangerouslySetInnerHTML');
      expect(content).not.toMatch(/localStorage|sessionStorage|indexedDB/);
    }
  });
});
