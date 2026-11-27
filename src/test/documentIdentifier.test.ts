import { beforeEach, describe, expect, it } from 'vitest';
import { useSanitizerStore } from '../store/useSanitizerStore';
import { identifyDocumentContent } from '../utils/documentIdentifier';
import { NOISY_SAMPLE_TEXT } from '../utils/sampleData';

describe('documentIdentifier & Document Intelligence Acceptance Tests', () => {
  beforeEach(() => {
    useSanitizerStore.getState().resetSession();
  });

  it('TEST 1: classifies a synthetic Resume / CV TXT document accurately', () => {
    const resumeText = [
      'CURRICULUM VITAE',
      'Name: Ananya Verma',
      'Email: ananya.verma@example.com',
      'Professional Summary: Full-stack privacy engineer.',
      'Work Experience: Senior Engineer at Acme Corp.',
      'Education: B.Tech Computer Science.',
      'Skills: TypeScript, React, Security.',
    ].join('\n');

    const result = identifyDocumentContent({
      text: resumeText,
      fileFormat: 'txt',
      selectedFile: { name: 'ananya_resume.txt', sizeBytes: resumeText.length, format: 'txt' },
    });

    expect(result.technicalFormat).toBe('TXT');
    expect(result.category).toBe('RESUME_CV');
    expect(result.confidence).toBe('High');
    expect(result.reasons.length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(result.reasons)).not.toContain('ananya.verma@example.com');
  });

  it('does not falsely classify a plain text note as a Resume just because it contains a name or email', () => {
    const note = 'Please forward the meeting agenda to rahul@example.com before Friday afternoon.';
    const result = identifyDocumentContent({
      text: note,
      fileFormat: 'text',
      selectedFile: null,
    });

    expect(result.category).toBe('GENERAL_TEXT');
  });

  it('TEST 2: classifies a Customer Support Ticket (including NOISY_SAMPLE_TEXT)', () => {
    const result = identifyDocumentContent({
      text: NOISY_SAMPLE_TEXT,
      fileFormat: 'text',
      selectedFile: null,
    });

    expect(result.technicalFormat).toBe('PASTED_TEXT');
    expect(result.category).toBe('CUSTOMER_SUPPORT_TICKET');
    expect(result.confidence).toBe('High');
  });

  it('TEST 3: classifies a System / Application Log accurately', () => {
    const logText = [
      '2026-11-27T10:15:02Z INFO [request_id=req-441] User login from 192.0.2.10 status=200',
      '2026-11-27T10:15:05Z ERROR [pid=982] Exception in AuthHandler at processToken(auth.ts:44)',
      '2026-11-27T10:15:06Z WARN Retry scheduled for event_id=778',
    ].join('\n');

    const result = identifyDocumentContent({
      text: logText,
      fileFormat: 'txt',
      selectedFile: { name: 'app.log.txt', sizeBytes: logText.length, format: 'txt' },
    });

    expect(result.technicalFormat).toBe('TXT');
    expect(result.category).toBe('SYSTEM_LOG');
    expect(result.confidence).toBe('High');
  });

  it('TEST 4: classifies synthetic Clinical / Medical Notes accurately', () => {
    const clinicalText = [
      'CLINICAL NOTES',
      'Patient Record ID: PT-9012',
      'Medical History: Mild seasonal allergies.',
      'Symptoms: Persistent headache for 3 days.',
      'Diagnosis: Tension-type headache.',
      'Treatment Plan: Rest and hydration.',
    ].join('\n');

    const result = identifyDocumentContent({
      text: clinicalText,
      fileFormat: 'txt',
      selectedFile: { name: 'clinical_note.txt', sizeBytes: clinicalText.length, format: 'txt' },
    });

    expect(result.category).toBe('CLINICAL_NOTES');
    expect(result.confidence).toBe('High');
  });

  it('TEST 5: classifies General Text vs Unknown Document on short/empty/binary inputs', () => {
    const empty = identifyDocumentContent({
      text: '',
      fileFormat: 'text',
      selectedFile: null,
    });
    expect(empty.category).toBe('UNKNOWN');
    expect(empty.confidence).toBe('Low');

    const short = identifyDocumentContent({
      text: 'Hi there',
      fileFormat: 'text',
      selectedFile: null,
    });
    expect(short.category).toBe('UNKNOWN');

    const general = identifyDocumentContent({
      text: 'This quarterly memorandum summarizes regional logistics updates and warehouse capacity across three distribution hubs.',
      fileFormat: 'text',
      selectedFile: null,
    });
    expect(general.category).toBe('GENERAL_TEXT');
  });

  it('TEST 6: identifies CSV format and sensitive columns (email, phone, customer_id, pan)', async () => {
    const csvContent = [
      'email,phone,customer_id,pan',
      'rahul@example.com,9876543210,CUST-001,ABCDE1234F',
      'sumit@example.com,+91 91234 56789,CUST-002,XYZAB5678K',
    ].join('\n');

    const file = new File([csvContent], 'customers.csv', { type: 'text/csv' });
    await useSanitizerStore.getState().loadFile(file);

    const state = useSanitizerStore.getState();
    expect(state.documentFormat).toBe('CSV');
    expect(state.documentCategory).toBe('CSV_DATASET');
    expect(state.classificationConfidence).toBe('High');
    expect(state.csvColumns.map((c) => c.normalizedHeader)).toEqual([
      'email',
      'phone',
      'customer_id',
      'pan',
    ]);
    expect(state.csvColumns[0].suspectedCategory).toBe('EMAIL');
    expect(state.csvColumns[1].suspectedCategory).toBe('PHONE');
    expect(state.csvColumns[3].suspectedCategory).toBe('PAN');
    expect(state.csvColumns[0].detectedEntityCount).toBe(2);
    // Column-level full masking is OFF by default so CUST-001 remains untouched
    expect(state.sanitizedText).toContain('CUST-001');
  });

  it('TEST 7-10: supports manual override, updates Prompt Log without raw PII, and preserves PII sanitization', () => {
    const store = useSanitizerStore.getState();
    store.loadSample();
    store.overrideDocumentCategory('CLINICAL_NOTES');

    const state = useSanitizerStore.getState();
    expect(state.documentCategory).toBe('CUSTOMER_SUPPORT_TICKET');
    expect(state.manualDocumentCategory).toBe('CLINICAL_NOTES');
    expect(state.totalEntities).toBe(8);
    expect(state.sanitizedText).toContain('[REDACTED]');

    const promptLogString = JSON.stringify(state.promptLogs);
    expect(promptLogString).toContain('Document Identification Completed');
    expect(promptLogString).toContain('Manual Category Override');
    expect(promptLogString).not.toContain('rahul@example.com');
    expect(promptLogString).not.toContain('ABCDE1234F');
  });

  it('does not misclassify multi-line prose containing commas as a CSV dataset', () => {
    const prose = 'Hello team, please review this note.\nBest regards, Rahul Sharma';
    const result = identifyDocumentContent({
      text: prose,
      fileFormat: 'text',
      selectedFile: null,
    });
    expect(result.technicalFormat).toBe('PASTED_TEXT');
    expect(result.category).toBe('GENERAL_TEXT');
  });
});
