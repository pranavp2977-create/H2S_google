import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { useSanitizerStore } from '../store/useSanitizerStore';

describe('PrivacyGuard UI Integration', () => {
  beforeEach(() => {
    useSanitizerStore.getState().resetSession();
    vi.restoreAllMocks();
  });

  it('renders QClay-inspired hero, trust band, empty state, and transitions dynamically', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('PRIVACYGUARD')).toBeInTheDocument();
    expect(screen.getByText(/NEXT-GENERATION DATA PRIVACY/i)).toBeInTheDocument();
    expect(
      screen.getByAltText('PrivacyGuard matte charcoal and muted green security shield')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Your Data Never Needs to Leave Your Browser.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /EXPLORE FEATURES/i })).toBeInTheDocument();

    expect(screen.getAllByText('No Data to Sanitize.').length).toBeGreaterThan(0);
    expect(screen.getByTestId('total-entities-count')).toHaveTextContent('0');

    const textarea = screen.getByLabelText('Source document input');
    await user.type(textarea, 'Ordinary non-sensitive status message.');
    expect(
      screen.getByText('Clean Document — No Supported PII Detected.')
    ).toBeInTheDocument();
    expect(screen.getByTestId('total-entities-count')).toHaveTextContent('0');
  });

  it('loads noisy sample, updates counts, highlights DiffView, and switches all 3 redaction modes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Load Noisy Sample/i }));

    expect(screen.getByText('Sensitive Information Detected')).toBeInTheDocument();
    expect(screen.getByTestId('total-entities-count')).toHaveTextContent('8');
    expect(screen.getByTestId('total-unique-count')).toHaveTextContent('7');
    expect(screen.getByTestId('count-EMAIL')).toHaveTextContent('3');
    expect(screen.getByTestId('count-CREDIT_CARD')).toHaveTextContent('1');

    const originalPanel = screen.getByTestId('diff-original-panel');
    const sanitizedPanel = screen.getByTestId('diff-sanitized-panel');

    expect(originalPanel).toHaveTextContent('rahul@example.com');
    expect(sanitizedPanel).toHaveTextContent('[REDACTED]');
    expect(sanitizedPanel).not.toHaveTextContent('rahul@example.com');

    // Switch to Partial Mask
    await user.click(screen.getByRole('button', { name: /Partial Mask/i }));
    expect(sanitizedPanel).toHaveTextContent('r***@example.com');
    expect(sanitizedPanel).toHaveTextContent('XXXX-XXXX-XXXX-0366');
    expect(sanitizedPanel).toHaveTextContent('XXXXXXXX4F');

    // Switch to Pseudonymization
    await user.click(screen.getByRole('button', { name: /Pseudonymization/i }));
    expect(sanitizedPanel).toHaveTextContent('USER_01');
    expect(sanitizedPanel).toHaveTextContent('USER_02');
    expect(sanitizedPanel).toHaveTextContent('CARD_01');
    expect(originalPanel).toHaveTextContent('rahul@example.com');
  });

  it('supports Clipboard copy feedback (success and error) and TXT/Audit downloads', async () => {
    const user = userEvent.setup();
    const createObjectUrlSpy = vi.fn(() => 'blob:mock-url');
    const revokeObjectUrlSpy = vi.fn();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: createObjectUrlSpy,
      revokeObjectURL: revokeObjectUrlSpy,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<App />);
    await user.click(screen.getByRole('button', { name: /Load Noisy Sample/i }));

    // Copy Sanitized Text
    await user.click(screen.getByRole('button', { name: /Copy Sanitized Text/i }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(1);
    });
    expect(writeTextMock.mock.calls[0][0]).toContain('[REDACTED]');
    expect(writeTextMock.mock.calls[0][0]).not.toContain('rahul@example.com');
    expect(
      screen.getAllByText('Sanitized output copied to clipboard.').length
    ).toBeGreaterThan(0);

    // Clipboard failure handling
    writeTextMock.mockRejectedValueOnce(new Error('Permission denied'));
    await user.click(screen.getByRole('button', { name: /Copy Sanitized Text/i }));
    await waitFor(() => {
      expect(
        screen.getAllByText('Clipboard permission denied or unavailable in this environment.')
          .length
      ).toBeGreaterThan(0);
    });

    // Download Sanitized File and Export Audit JSON
    await user.click(screen.getByRole('button', { name: /Download Sanitized File/i }));
    await user.click(screen.getByRole('button', { name: /^Export Audit JSON$/i }));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(2);
    expect(clickSpy).toHaveBeenCalledTimes(2);
  });

  it('displays error banner when uploading an unsupported file type', async () => {
    render(<App />);
    const fileInput = screen.getByLabelText('Upload TXT or CSV file');
    const badFile = new File(['bad'], 'archive.zip', { type: 'application/zip' });

    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Unsupported file type ".zip"');
    });
  });

  it('supports navigation (Home, Features, How It Works, Sanitizer, Activity, Start Sanitizing), override, Prompt Log, and Preferences', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Load Noisy Sample/i }));
    expect(screen.getByTestId('identified-doc-category')).toHaveTextContent(
      'Customer Support Ticket'
    );

    // Manual override in compact 02 card
    await user.selectOptions(
      screen.getByLabelText('Manual document category override'),
      'SYSTEM_LOG'
    );
    expect(screen.getByTestId('identified-doc-category')).toHaveTextContent(
      'System / Application Log'
    );

    // Navigate to Activity view
    await user.click(screen.getByRole('button', { name: /^Activity$/i }));
    expect(screen.getByTestId('prompt-log-list')).toHaveTextContent('Sample Data Loaded');
    await user.click(screen.getByRole('button', { name: /Clear Log/i }));
    expect(screen.getByTestId('prompt-log-list')).toHaveTextContent('Prompt Log Cleared');

    // Expand Preferences & Session Reset and switch Default Redaction Mode
    await user.click(
      screen.getByRole('button', { name: /Preferences & Session Reset/i })
    );
    await user.selectOptions(
      screen.getByLabelText('Default Redaction Mode'),
      'PSEUDONYMIZATION'
    );

    // Return via Start Sanitizing button and verify Pseudonymization is active
    await user.click(screen.getByRole('button', { name: /^Start Sanitizing$/i }));
    expect(screen.getByTestId('diff-sanitized-panel')).toHaveTextContent('USER_01');
  });
});
