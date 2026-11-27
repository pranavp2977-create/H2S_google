export const LARGE_FILE_THRESHOLD_BYTES = 5 * 1024 * 1024; // 5 MB

export type SupportedExtension = 'txt' | 'csv';

export interface FileValidationResult {
  valid: boolean;
  format?: SupportedExtension;
  error?: string;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateUploadFile(file: File): FileValidationResult {
  const name = file.name.trim();
  const dotIndex = name.lastIndexOf('.');
  const ext = dotIndex >= 0 ? name.slice(dotIndex + 1).toLowerCase() : '';

  if (ext !== 'txt' && ext !== 'csv') {
    return {
      valid: false,
      error: `Unsupported file type ".${ext || 'unknown'}". Please upload a .txt or .csv file.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `The selected file "${name}" is empty (0 bytes).`,
    };
  }

  return {
    valid: true,
    format: ext,
  };
}

/**
 * Reads a File locally inside the browser using the native FileReader API.
 * Never uploads or transmits file contents over the network.
 */
export function readFileLocally(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Unable to read file as UTF-8 text.'));
        return;
      }
      // Reject likely binary content (null bytes)
      if (reader.result.includes('\u0000')) {
        reject(new Error('File appears to contain binary data rather than plain text or CSV.'));
        return;
      }
      resolve(reader.result);
    };

    reader.onerror = () => {
      reject(new Error('Failed to read the selected file locally in the browser.'));
    };

    reader.readAsText(file, 'UTF-8');
  });
}

/**
 * Triggers a client-side file download via Blob + URL.createObjectURL and revokes the URL safely.
 */
export function downloadTextBlob(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => {
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(url);
    }
  }, 1000);
}
