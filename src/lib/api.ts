import { reviewResponseSchema } from './reviewSchema';
import type { ReviewResponse } from './types';
import type { ProjectDomain } from './types';

export class ReviewApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly timedOut = false
  ) {
    super(message);
    this.name = 'ReviewApiError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function analyse(
  text: string,
  signal?: AbortSignal,
  domain: ProjectDomain = 'website'
): Promise<ReviewResponse> {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 7000);
  const abortFromCaller = () => controller.abort();

  if (signal?.aborted) controller.abort();
  else signal?.addEventListener('abort', abortFromCaller, { once: true });

  try {
    const response = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(domain === 'website' ? { text } : { text, domain }),
      signal: controller.signal,
    });

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new ReviewApiError('The review service returned an invalid response.', response.status);
    }

    if (!response.ok) {
      const message =
        isRecord(data) && typeof data.message === 'string'
          ? data.message
          : `Review request failed (${response.status})`;
      throw new ReviewApiError(message, response.status);
    }

    const parsedReview = isRecord(data) ? reviewResponseSchema.safeParse(data.review) : null;
    if (!parsedReview?.success) {
      throw new ReviewApiError('The review service returned an invalid review.', response.status);
    }
    return parsedReview.data as ReviewResponse;
  } catch (error) {
    if (error instanceof ReviewApiError) throw error;
    if (timedOut) {
      throw new ReviewApiError('The review request timed out.', undefined, true);
    }
    throw new ReviewApiError(error instanceof Error ? error.message : 'The review request failed.');
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromCaller);
  }
}

export const requestReview = analyse;
