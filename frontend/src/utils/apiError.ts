export interface ParsedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  isSessionExpired: boolean;
  isForbidden: boolean;
}

const INTERNAL_ERROR_PATTERNS = [
  /system\./i,
  /npgsql/i,
  /sqlexception/i,
  /stacktrace/i,
  /at\s+[a-z0-9_.]+\(/i,
  /microsoft\.entityframeworkcore/i,
  /postgres/i,
  /<!doctype html/i,
  /<html/i
];

function isSensitiveOrTechnical(text: string): boolean {
  return INTERNAL_ERROR_PATTERNS.some(pattern => pattern.test(text));
}

function normalizeFieldKey(rawKey: string): string {
  const leaf = rawKey.split('.').pop() || rawKey;
  if (!leaf) return '';
  return leaf.charAt(0).toLowerCase() + leaf.slice(1);
}

export async function parseApiError(
  res: Response,
  fallback = 'Something went wrong. Please try again.'
): Promise<ParsedApiError> {
  const status = res.status;
  const fieldErrors: Record<string, string> = {};

  if (status === 401) {
    return {
      message: 'Your session has expired. Please sign in again.',
      fieldErrors,
      isSessionExpired: true,
      isForbidden: false
    };
  }

  if (status === 403) {
    return {
      message: 'You do not have permission to perform this action.',
      fieldErrors,
      isSessionExpired: false,
      isForbidden: true
    };
  }

  let rawText = '';
  try {
    rawText = await res.text();
  } catch {
    rawText = '';
  }

  if (rawText) {
    try {
      const parsed = JSON.parse(rawText);

      if (parsed?.errors && typeof parsed.errors === 'object') {
        const collected: string[] = [];
        for (const [key, val] of Object.entries(parsed.errors)) {
          const msg = Array.isArray(val) ? String(val[0] || '') : String(val || '');
          if (msg) {
            fieldErrors[normalizeFieldKey(key)] = msg;
            collected.push(msg);
          }
        }
        if (collected.length > 0) {
          return {
            message: collected[0],
            fieldErrors,
            isSessionExpired: false,
            isForbidden: false
          };
        }
      }

      const candidateMsg = parsed?.message || parsed?.title || parsed?.error;
      if (typeof candidateMsg === 'string' && candidateMsg.trim()) {
        const cleanMsg = candidateMsg.trim();
        if (status >= 500 && isSensitiveOrTechnical(cleanMsg)) {
          return {
            message: 'We encountered a temporary server issue. Please try again shortly.',
            fieldErrors,
            isSessionExpired: false,
            isForbidden: false
          };
        }
        return {
          message: cleanMsg,
          fieldErrors,
          isSessionExpired: false,
          isForbidden: false
        };
      }
    } catch {
      const trimmed = rawText.trim();
      if (trimmed && !isSensitiveOrTechnical(trimmed) && trimmed.length <= 220 && status < 500) {
        return {
          message: trimmed,
          fieldErrors,
          isSessionExpired: false,
          isForbidden: false
        };
      }
    }
  }

  if (status === 404) {
    return {
      message: 'The requested item could not be found.',
      fieldErrors,
      isSessionExpired: false,
      isForbidden: false
    };
  }

  if (status >= 500) {
    return {
      message: 'We encountered a temporary server issue. Please try again shortly.',
      fieldErrors,
      isSessionExpired: false,
      isForbidden: false
    };
  }

  return {
    message: fallback,
    fieldErrors,
    isSessionExpired: false,
    isForbidden: false
  };
}

export function formatNetworkError(
  err: unknown,
  fallback = 'Unable to connect to the server. Please check your connection.'
): string {
  if (err instanceof TypeError) {
    return 'Unable to connect to the server. Please check your internet connection.';
  }
  if (err instanceof Error && err.message) {
    if (isSensitiveOrTechnical(err.message) || /failed to fetch|networkerror/i.test(err.message)) {
      return 'Unable to connect to the server. Please check your internet connection.';
    }
    return err.message;
  }
  return fallback;
}
