import { beforeEach, describe, expect, it } from 'vitest';
import { useSanitizerStore } from '../store/useSanitizerStore';
import { CsvParseError, parseCsv, processCsvDocument } from '../utils/csvProcessor';
import { LARGE_FILE_THRESHOLD_BYTES } from '../utils/fileProcessor';

describe('CSV processor & file handling', () => {
  beforeEach(() => {
    useSanitizerStore.getState().resetSession();
  });

  it('parses and sanitizes CSV with quoted commas, escaped quotes, multiline cells, and Unicode', () => {
    const csv = [
      'Name,Email,Notes,Phone',
      '"Sharma, Rahul",rahul@example.com,"Escaped ""quote""\nand second line +91 98765 43210",9123456789',
      '"Café 🚀",sumit@example.com,,',
    ].join('\n');

    const parsed = parseCsv(csv);
    expect(parsed.rows).toHaveLength(3);
    expect(parsed.rows[1][0].value).toBe('Sharma, Rahul');
    expect(parsed.rows[1][2].value).toBe('Escaped "quote"\nand second line +91 98765 43210');

    const bundle = processCsvDocument(csv, 'PSEUDONYMIZATION');
    expect(bundle.rowCount).toBe(3);
    expect(bundle.columnCount).toBe(4);
    expect(bundle.detection.entityCounts.EMAIL).toBe(2);
    expect(bundle.detection.entityCounts.PHONE).toBe(2);

    // Re-parse sanitized CSV to prove structural integrity is 100% preserved
    const reparsed = parseCsv(bundle.redaction.sanitizedText);
    expect(reparsed.rows).toHaveLength(3);
    expect(reparsed.rows[0].map((c) => c.value)).toEqual(['Name', 'Email', 'Notes', 'Phone']);
    expect(reparsed.rows[1][0].value).toBe('Sharma, Rahul');
    expect(reparsed.rows[1][1].value).toBe('USER_01');
    expect(reparsed.rows[1][2].value).toBe('Escaped "quote"\nand second line PHONE_01');
    expect(reparsed.rows[1][3].value).toBe('PHONE_02');
    expect(reparsed.rows[2][0].value).toBe('Café 🚀');
    expect(reparsed.rows[2][1].value).toBe('USER_02');
    expect(reparsed.rows[2][2].value).toBe('');
  });

  it('rejects malformed CSV with unclosed quotes safely', () => {
    const malformed = 'Name,Email\n"Unclosed,rahul@example.com';
    expect(() => parseCsv(malformed)).toThrow(CsvParseError);
  });

  it('uploads TXT and CSV files locally via store FileReader pipeline', async () => {
    const txtFile = new File(['User email: alice@example.com'], 'notes.txt', {
      type: 'text/plain',
    });
    await useSanitizerStore.getState().loadFile(txtFile);

    let state = useSanitizerStore.getState();
    expect(state.selectedFile?.name).toBe('notes.txt');
    expect(state.fileFormat).toBe('txt');
    expect(state.sanitizedText).toBe('User email: [REDACTED]');

    const csvFile = new File(['User,Email\n"Doe, Jane",jane@example.com'], 'users.csv', {
      type: 'text/csv',
    });
    await useSanitizerStore.getState().loadFile(csvFile);

    state = useSanitizerStore.getState();
    expect(state.selectedFile?.name).toBe('users.csv');
    expect(state.fileFormat).toBe('csv');
    expect(state.sanitizedText).toBe('User,Email\n"Doe, Jane",jane@example.com'.replace('jane@example.com', '[REDACTED]'));
  });

  it('rejects unsupported file extensions cleanly', async () => {
    const badFile = new File(['binary'], 'payload.pdf', { type: 'application/pdf' });
    await useSanitizerStore.getState().loadFile(badFile);

    const state = useSanitizerStore.getState();
    expect(state.errorMessage).toContain('Unsupported file type');
  });

  it('triggers 5 MB large-file warning and supports cancel and proceed', async () => {
    const oversized = new File(['a'], 'huge.txt', { type: 'text/plain' });
    Object.defineProperty(oversized, 'size', {
      value: LARGE_FILE_THRESHOLD_BYTES + 1024,
    });

    await useSanitizerStore.getState().loadFile(oversized);
    let state = useSanitizerStore.getState();
    expect(state.pendingLargeFile).not.toBeNull();
    expect(state.warningMessage).toContain('exceeds the recommended 5 MB threshold');

    useSanitizerStore.getState().cancelLargeFile();
    state = useSanitizerStore.getState();
    expect(state.pendingLargeFile).toBeNull();
    expect(state.originalText).toBe('');

    // Re-trigger and proceed
    await useSanitizerStore.getState().loadFile(oversized);
    await useSanitizerStore.getState().confirmLargeFile();
    state = useSanitizerStore.getState();
    expect(state.pendingLargeFile).toBeNull();
    expect(state.selectedFile?.name).toBe('huge.txt');
    expect(state.originalText).toBe('a');
  });

  it('resets pseudonym mappings and warnings when source text is manually cleared to empty', () => {
    const store = useSanitizerStore.getState();
    store.setRedactionMode('PSEUDONYMIZATION');
    store.setOriginalText('Email: alice@example.com');
    expect(useSanitizerStore.getState().sanitizedText).toBe('Email: USER_01');

    // Clear manually by setting empty text
    store.setOriginalText('');
    expect(useSanitizerStore.getState().pseudonymMapping.EMAIL).toEqual({});

    // Next document should start numbering fresh at USER_01
    store.setOriginalText('Email: bob@example.com');
    expect(useSanitizerStore.getState().sanitizedText).toBe('Email: USER_01');
  });
});
