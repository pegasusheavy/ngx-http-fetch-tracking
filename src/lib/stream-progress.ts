/**
 * Progress callback type for tracking upload progress
 */
export type ProgressCallback = (loaded: number, total: number) => void;

/**
 * Converts various body types to a Uint8Array for streaming
 */
async function bodyToUint8Array(body: BodyInit): Promise<Uint8Array> {
  if (body instanceof Uint8Array) {
    return body;
  }

  if (body instanceof ArrayBuffer) {
    return new Uint8Array(body);
  }

  if (ArrayBuffer.isView(body)) {
    return new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
  }

  if (body instanceof Blob) {
    const buffer = await body.arrayBuffer();
    return new Uint8Array(buffer);
  }

  if (body instanceof FormData) {
    // FormData needs special handling - convert to blob first
    const response = new Response(body);
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  }

  if (body instanceof URLSearchParams) {
    const encoder = new TextEncoder();
    return encoder.encode(body.toString());
  }

  if (typeof body === 'string') {
    const encoder = new TextEncoder();
    return encoder.encode(body);
  }

  if (body instanceof ReadableStream) {
    // Read the entire stream into a buffer
    const reader = body.getReader();
    const chunks: Uint8Array[] = [];
    let totalLength = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      totalLength += value.length;
    }

    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    return result;
  }

  throw new Error(`Unsupported body type: ${typeof body}`);
}

/**
 * Calculates the total size of a body for progress tracking
 */
export async function getBodySize(body: BodyInit | null): Promise<number> {
  if (body === null || body === undefined) {
    return 0;
  }

  if (body instanceof Blob) {
    return body.size;
  }

  if (body instanceof ArrayBuffer) {
    return body.byteLength;
  }

  if (ArrayBuffer.isView(body)) {
    return body.byteLength;
  }

  if (typeof body === 'string') {
    return new TextEncoder().encode(body).length;
  }

  if (body instanceof URLSearchParams) {
    return new TextEncoder().encode(body.toString()).length;
  }

  if (body instanceof FormData) {
    // FormData size requires serialization
    const response = new Response(body);
    const buffer = await response.arrayBuffer();
    return buffer.byteLength;
  }

  if (body instanceof ReadableStream) {
    // Cannot determine size without consuming the stream
    // Return -1 to indicate unknown size
    return -1;
  }

  return -1;
}

/**
 * Configuration options for the progress stream
 */
export interface StreamProgressOptions {
  /** Size of each chunk to emit (default: 64KB) */
  chunkSize?: number;
}

const DEFAULT_CHUNK_SIZE = 64 * 1024; // 64KB

/**
 * Wraps a body in a ReadableStream that tracks upload progress
 *
 * @param body - The request body to wrap
 * @param total - Total size of the body in bytes
 * @param onProgress - Callback invoked with progress updates
 * @param options - Optional configuration
 * @returns A ReadableStream that emits progress events as data flows through
 */
export async function createProgressStream(
  body: BodyInit,
  total: number,
  onProgress: ProgressCallback,
  options: StreamProgressOptions = {}
): Promise<ReadableStream<Uint8Array>> {
  const { chunkSize = DEFAULT_CHUNK_SIZE } = options;
  const data = await bodyToUint8Array(body);

  let offset = 0;

  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= data.length) {
        controller.close();
        // Final progress update
        onProgress(total, total);
        return;
      }

      const end = Math.min(offset + chunkSize, data.length);
      const chunk = data.slice(offset, end);
      controller.enqueue(chunk);

      offset = end;
      onProgress(offset, total);
    },

    cancel() {
      // Stream was cancelled, no more progress updates
    },
  });
}

/**
 * Wraps an existing ReadableStream with progress tracking
 * Use this when the body is already a stream and you want to track progress
 *
 * @param stream - The source stream to wrap
 * @param total - Total expected size (-1 if unknown)
 * @param onProgress - Callback invoked with progress updates
 * @returns A new ReadableStream that emits progress events
 */
export function wrapStreamWithProgress(
  stream: ReadableStream<Uint8Array>,
  total: number,
  onProgress: ProgressCallback
): ReadableStream<Uint8Array> {
  const reader = stream.getReader();
  let loaded = 0;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();

      if (done) {
        controller.close();
        // Final progress update with actual loaded size
        onProgress(loaded, total === -1 ? loaded : total);
        return;
      }

      loaded += value.length;
      controller.enqueue(value);
      onProgress(loaded, total === -1 ? loaded : total);
    },

    cancel(reason) {
      reader.cancel(reason);
    },
  });
}

