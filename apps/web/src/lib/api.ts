export const API_BASE_URL =
  typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL
    : '';

export interface ExecutedResponse {
  status: number;
  statusText: string;
  durationMs: number;
  sizeBytes: number;
  headers: Record<string, string>;
  body: string;
  parsedJson: unknown | null;
  error?: string;
}

export async function executeApiRequest(params: {
  method: string;
  urlOrPath: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}): Promise<ExecutedResponse> {
  const fullUrl = params.urlOrPath.startsWith('http')
    ? params.urlOrPath
    : `${API_BASE_URL}${params.urlOrPath.startsWith('/') ? '' : '/'}${params.urlOrPath}`;

  const start = performance.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 8000);
    if (params.signal) {
      params.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    const upperMethod = params.method.toUpperCase();
    const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(upperMethod) && params.body && params.body.trim().length > 0;
    const mergedHeaders: Record<string, string> = { ...(params.headers ?? {}) };
    if (hasBody && !Object.keys(mergedHeaders).some((k) => k.toLowerCase() === 'content-type')) {
      mergedHeaders['Content-Type'] = 'application/json';
    }

    const res = await fetch(fullUrl, {
      method: upperMethod,
      headers: mergedHeaders,
      body: hasBody ? params.body : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = upperMethod === 'HEAD' ? '' : await res.text();
    const durationMs = Number((performance.now() - start).toFixed(2));
    const respHeaders: Record<string, string> = {};
    res.headers.forEach((v, k) => {
      respHeaders[k] = v;
    });

    let parsedJson: unknown | null = null;
    try {
      parsedJson = text ? JSON.parse(text) : null;
    } catch {
      parsedJson = null;
    }

    return {
      status: res.status,
      statusText: res.statusText,
      durationMs,
      sizeBytes: new TextEncoder().encode(text).length,
      headers: respHeaders,
      body: text,
      parsedJson,
    };
  } catch (err) {
    return {
      status: 0,
      statusText: 'Network / Timeout Error',
      durationMs: Number((performance.now() - start).toFixed(2)),
      sizeBytes: 0,
      headers: {},
      body: '',
      parsedJson: null,
      error: err instanceof Error ? err.message : 'Request failed or aborted',
    };
  }
}
