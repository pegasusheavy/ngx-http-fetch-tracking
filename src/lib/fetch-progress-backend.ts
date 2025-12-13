import { Injectable } from '@angular/core';
import {
  HttpBackend,
  HttpRequest,
  HttpEvent,
  HttpEventType,
  HttpResponse,
  HttpHeaders,
  HttpErrorResponse,
  HttpDownloadProgressEvent,
  HttpUploadProgressEvent,
  HttpHeaderResponse,
} from '@angular/common/http';
import { Observable, Observer } from 'rxjs';
import {
  createProgressStream,
  getBodySize,
  wrapStreamWithProgress,
} from './stream-progress';

/**
 * Configuration options for FetchProgressBackend
 */
export interface FetchProgressBackendConfig {
  /**
   * Whether to include credentials in requests (default: same-origin)
   */
  credentials?: RequestCredentials;

  /**
   * Chunk size for upload progress tracking in bytes (default: 64KB)
   */
  uploadChunkSize?: number;

  /**
   * Whether to track download progress (default: true)
   */
  trackDownloadProgress?: boolean;

  /**
   * Whether to track upload progress (default: true)
   */
  trackUploadProgress?: boolean;
}

const DEFAULT_CONFIG: Required<FetchProgressBackendConfig> = {
  credentials: 'same-origin',
  uploadChunkSize: 64 * 1024,
  trackDownloadProgress: true,
  trackUploadProgress: true,
};

/**
 * Custom HttpBackend that uses the Fetch API with upload and download progress tracking.
 *
 * This backend wraps request bodies in a ReadableStream to track bytes as they're
 * consumed by the Fetch API, emitting HttpUploadProgressEvent events.
 *
 * Note: Progress tracking measures when bytes are read from the stream, not when
 * they're actually transmitted over the network. The browser may buffer data.
 */
@Injectable()
export class FetchProgressBackend implements HttpBackend {
  private config: Required<FetchProgressBackendConfig>;

  constructor(config: FetchProgressBackendConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return new Observable((observer: Observer<HttpEvent<unknown>>) => {
      this.doFetch(request, observer).catch((error) => {
        observer.error(
          new HttpErrorResponse({
            error,
            status: 0,
            statusText: 'Unknown Error',
            url: request.url,
          })
        );
      });

      // Return cleanup function
      return () => {
        // AbortController would go here if we implement cancellation
      };
    });
  }

  private async doFetch(
    request: HttpRequest<unknown>,
    observer: Observer<HttpEvent<unknown>>
  ): Promise<void> {
    const headers = this.buildHeaders(request);
    const body = await this.prepareBody(request, observer);

    // Build fetch options
    const fetchOptions: RequestInit = {
      method: request.method,
      headers,
      credentials: this.config.credentials,
      // Required for streaming request bodies
      ...(body instanceof ReadableStream && { duplex: 'half' as const }),
    };

    // Only add body for methods that support it
    if (body !== null && !['GET', 'HEAD'].includes(request.method)) {
      fetchOptions.body = body;
    }

    // Perform the fetch
    const response = await fetch(request.url, fetchOptions);

    // Emit header response
    const responseHeaders = this.parseResponseHeaders(response.headers);

    observer.next({
      type: HttpEventType.ResponseHeader,
      headers: responseHeaders,
      status: response.status,
      statusText: response.statusText,
      url: response.url || request.url,
    } as HttpHeaderResponse);

    // Handle response body with download progress
    const responseBody = await this.handleResponseBody(
      request,
      response,
      observer
    );

    // Emit final response
    observer.next(
      new HttpResponse({
        body: responseBody,
        headers: responseHeaders,
        status: response.status,
        statusText: response.statusText,
        url: response.url || request.url,
      })
    );

    observer.complete();
  }

  private buildHeaders(request: HttpRequest<unknown>): Headers {
    const headers = new Headers();

    request.headers.keys().forEach((key) => {
      const values = request.headers.getAll(key);
      if (values) {
        values.forEach((value) => headers.append(key, value));
      }
    });

    return headers;
  }

  private async prepareBody(
    request: HttpRequest<unknown>,
    observer: Observer<HttpEvent<unknown>>
  ): Promise<BodyInit | ReadableStream<Uint8Array> | null> {
    const body = request.body;

    if (body === null || body === undefined) {
      return null;
    }

    // Check if progress tracking is requested and enabled
    const reportProgress = request.reportProgress;
    const trackUpload = this.config.trackUploadProgress && reportProgress;

    // Convert body to appropriate format
    const preparedBody = this.serializeBody(body);

    if (!trackUpload) {
      return preparedBody;
    }

    // Get body size for progress tracking
    const total = await getBodySize(preparedBody);

    if (total === -1) {
      // Unknown size, can't track progress effectively
      // For ReadableStream bodies, wrap with progress tracking
      if (preparedBody instanceof ReadableStream) {
        return wrapStreamWithProgress(preparedBody, -1, (loaded, total) => {
          observer.next({
            type: HttpEventType.UploadProgress,
            loaded,
            total: total === -1 ? undefined : total,
          } as HttpUploadProgressEvent);
        });
      }
      return preparedBody;
    }

    // Emit initial upload progress
    observer.next({
      type: HttpEventType.UploadProgress,
      loaded: 0,
      total,
    } as HttpUploadProgressEvent);

    // Create progress-tracking stream
    return createProgressStream(
      preparedBody,
      total,
      (loaded, total) => {
        observer.next({
          type: HttpEventType.UploadProgress,
          loaded,
          total,
        } as HttpUploadProgressEvent);
      },
      { chunkSize: this.config.uploadChunkSize }
    );
  }

  private serializeBody(body: unknown): BodyInit {
    if (body === null || body === undefined) {
      return '';
    }

    // Already a valid BodyInit type
    if (
      body instanceof Blob ||
      body instanceof ArrayBuffer ||
      body instanceof FormData ||
      body instanceof URLSearchParams ||
      body instanceof ReadableStream ||
      typeof body === 'string'
    ) {
      return body;
    }

    if (ArrayBuffer.isView(body)) {
      // Cast to Uint8Array to ensure proper type compatibility with BodyInit
      const view = body as ArrayBufferView;
      return new Uint8Array(view.buffer as ArrayBuffer, view.byteOffset, view.byteLength);
    }

    // Serialize objects to JSON
    if (typeof body === 'object') {
      return JSON.stringify(body);
    }

    return String(body);
  }

  private parseResponseHeaders(headers: Headers): HttpHeaders {
    const headerMap: Record<string, string[]> = {};

    headers.forEach((value, key) => {
      if (headerMap[key]) {
        headerMap[key].push(value);
      } else {
        headerMap[key] = [value];
      }
    });

    return new HttpHeaders(
      Object.fromEntries(
        Object.entries(headerMap).map(([k, v]) => [k, v.join(', ')])
      )
    );
  }

  private async handleResponseBody(
    request: HttpRequest<unknown>,
    response: Response,
    observer: Observer<HttpEvent<unknown>>
  ): Promise<unknown> {
    const reportProgress = request.reportProgress;
    const trackDownload = this.config.trackDownloadProgress && reportProgress;
    const contentLength = response.headers.get('content-length');
    const total = contentLength ? parseInt(contentLength, 10) : undefined;

    // Determine expected response type
    const responseType = request.responseType;

    if (!response.body) {
      return null;
    }

    // If tracking download progress, stream the response
    if (trackDownload && total !== undefined) {
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let loaded = 0;

      // Emit initial download progress
      observer.next({
        type: HttpEventType.DownloadProgress,
        loaded: 0,
        total,
      } as HttpDownloadProgressEvent);

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        chunks.push(value);
        loaded += value.length;

        observer.next({
          type: HttpEventType.DownloadProgress,
          loaded,
          total,
        } as HttpDownloadProgressEvent);
      }

      // Combine chunks
      const combined = new Uint8Array(loaded);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.length;
      }

      return this.parseResponseBody(combined, responseType);
    }

    // No progress tracking, read directly based on response type
    switch (responseType) {
      case 'arraybuffer':
        return response.arrayBuffer();
      case 'blob':
        return response.blob();
      case 'text':
        return response.text();
      case 'json':
      default:
        const text = await response.text();
        if (!text) {
          return null;
        }
        try {
          return JSON.parse(text);
        } catch {
          return text;
        }
    }
  }

  private parseResponseBody(
    data: Uint8Array,
    responseType: string
  ): unknown {
    switch (responseType) {
      case 'arraybuffer':
        return data.buffer.slice(
          data.byteOffset,
          data.byteOffset + data.byteLength
        );
      case 'blob':
        return new Blob([data as BlobPart]);
      case 'text':
        return new TextDecoder().decode(data);
      case 'json':
      default:
        const text = new TextDecoder().decode(data);
        if (!text) {
          return null;
        }
        try {
          return JSON.parse(text);
        } catch {
          return text;
        }
    }
  }
}

/**
 * Factory function to create a FetchProgressBackend with custom configuration
 */
export function createFetchProgressBackend(
  config?: FetchProgressBackendConfig
): FetchProgressBackend {
  return new FetchProgressBackend(config);
}

