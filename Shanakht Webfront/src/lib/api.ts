import type {
  AnalyzeResponse,
  ApiErrorBody,
  ApiMediaType,
  SampleType,
  SampleVault,
} from '../types/api';

/** Matches `MAX_BYTES` in `src/app/api/analyze/route.ts`. */
export const MAX_ANALYZE_BYTES = 8 * 1024 * 1024;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = 'UNKNOWN') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const NETWORK_MESSAGE =
  'Could not reach the Shanakht API. Run the Next.js server (`npm run dev` at the repo root) or deploy both services together.';

async function readError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ApiErrorBody;
    return new ApiError(
      body.error || `${response.status} ${response.statusText}`,
      response.status,
      body.code || 'UNKNOWN',
    );
  } catch {
    return new ApiError(`${response.status} ${response.statusText}`, response.status);
  }
}

async function request(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, { credentials: 'include', ...init });
  } catch {
    throw new ApiError(NETWORK_MESSAGE, 0, 'NETWORK');
  }
}

export function modalityFromFile(file: File): ApiMediaType | null {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(name)) return 'image';
  if (mime.startsWith('video/') || /\.(mp4|webm|mov|m4v|avi|mkv)$/.test(name)) return 'video';
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac|flac)$/.test(name)) return 'audio';
  return null;
}

export async function analyzeMediaFile(file: File, type?: ApiMediaType): Promise<AnalyzeResponse> {
  if (file.size > MAX_ANALYZE_BYTES) {
    throw new ApiError('The file exceeds the 8 MB analysis limit.', 413, 'BAD_INPUT');
  }

  const modality = type ?? modalityFromFile(file);
  if (!modality) {
    throw new ApiError('Unsupported file type. Upload an image or audio file.', 400, 'BAD_INPUT');
  }

  const form = new FormData();
  form.append('file', file);
  form.append('type', modality);

  const response = await request('/api/analyze', { method: 'POST', body: form });
  if (!response.ok) throw await readError(response);
  return (await response.json()) as AnalyzeResponse;
}

export async function listSamples(type?: SampleType): Promise<SampleVault> {
  const query = type ? `?type=${encodeURIComponent(type)}` : '';
  const response = await request(`/api/samples${query}`, { cache: 'no-store' });
  if (!response.ok) throw await readError(response);
  return (await response.json()) as SampleVault;
}

export async function uploadSample(
  file: File,
  type: SampleType,
  extra: { angle?: string; durationSec?: number } = {},
): Promise<void> {
  const form = new FormData();
  form.append('file', file);
  form.append('type', type);
  if (type === 'image' && extra.angle) form.append('angle', extra.angle);
  if (type === 'audio' && extra.durationSec) form.append('durationSec', String(extra.durationSec));

  const response = await request('/api/samples', { method: 'POST', body: form });
  if (!response.ok) throw await readError(response);
}

export async function deleteSample(id: string): Promise<void> {
  const response = await request(`/api/samples/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!response.ok) throw await readError(response);
}
