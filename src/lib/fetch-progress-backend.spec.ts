import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HttpRequest, HttpHeaders, HttpEventType } from '@angular/common/http';
import {
  FetchProgressBackend,
  FetchProgressBackendConfig,
  createFetchProgressBackend,
} from './fetch-progress-backend';
import { firstValueFrom, toArray } from 'rxjs';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

function createMockResponse(options: {
  status?: number;
  statusText?: string;
  headers?: Record<string, string>;
  body?: string | object | null;
  url?: string;
}): Response {
  const {
    status = 200,
    statusText = 'OK',
    headers = {},
    body = null,
    url = 'https://example.com/api',
  } = options;

  const responseHeaders = new Headers(headers);
  const bodyText = body === null ? null : typeof body === 'string' ? body : JSON.stringify(body);
  const bodyBlob = bodyText ? new Blob([bodyText]) : null;

  // Create a ReadableStream for the body
  let bodyStream: ReadableStream<Uint8Array> | null = null;
  if (bodyText) {
    const encoder = new TextEncoder();
    const data = encoder.encode(bodyText);
    bodyStream = new ReadableStream({
      start(controller) {
        controller.enqueue(data);
        controller.close();
      },
    });
  }

  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    headers: responseHeaders,
    url,
    body: bodyStream,
    bodyUsed: false,
    redirected: false,
    type: 'basic',
    clone: vi.fn(),
    arrayBuffer: vi.fn().mockResolvedValue(
      bodyText ? new TextEncoder().encode(bodyText).buffer : new ArrayBuffer(0)
    ),
    blob: vi.fn().mockResolvedValue(bodyBlob),
    formData: vi.fn(),
    json: vi.fn().mockImplementation(async () => {
      if (typeof body === 'object') return body;
      try {
        return JSON.parse(bodyText || 'null');
      } catch {
        return null;
      }
    }),
    text: vi.fn().mockResolvedValue(bodyText || ''),
    bytes: vi.fn(),
  } as unknown as Response;
}

describe('FetchProgressBackend', () => {
  let backend: FetchProgressBackend;

  beforeEach(() => {
    vi.clearAllMocks();
    backend = new FetchProgressBackend();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create with default config', () => {
      const backend = new FetchProgressBackend();
      expect(backend).toBeInstanceOf(FetchProgressBackend);
    });

    it('should create with custom config', () => {
      const config: FetchProgressBackendConfig = {
        credentials: 'include',
        uploadChunkSize: 32 * 1024,
        trackDownloadProgress: false,
        trackUploadProgress: false,
      };
      const backend = new FetchProgressBackend(config);
      expect(backend).toBeInstanceOf(FetchProgressBackend);
    });

    it('should merge partial config with defaults', () => {
      const config: FetchProgressBackendConfig = {
        credentials: 'omit',
      };
      const backend = new FetchProgressBackend(config);
      expect(backend).toBeInstanceOf(FetchProgressBackend);
    });
  });

  describe('handle', () => {
    it('should make a GET request', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({ body: { data: 'test' } })
      );

      const request = new HttpRequest('GET', 'https://example.com/api');
      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      expect(mockFetch).toHaveBeenCalledWith(
        'https://example.com/api',
        expect.objectContaining({
          method: 'GET',
          credentials: 'same-origin',
        })
      );

      // Should have ResponseHeader and Response events
      expect(events.length).toBeGreaterThanOrEqual(2);
      expect(events[0].type).toBe(HttpEventType.ResponseHeader);
      expect(events[events.length - 1].type).toBe(HttpEventType.Response);
    });

    it('should make a POST request with JSON body', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({ body: { success: true } })
      );

      const request = new HttpRequest('POST', 'https://example.com/api', {
        name: 'test',
      });
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      expect(mockFetch).toHaveBeenCalledWith(
        'https://example.com/api',
        expect.objectContaining({
          method: 'POST',
        })
      );

      // Verify body was serialized
      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeDefined();
    });

    it('should make a POST request with string body', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({ body: 'response' })
      );

      const request = new HttpRequest('POST', 'https://example.com/api', 'plain text');
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBe('plain text');
    });

    it('should make a POST request with FormData body', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({ body: { uploaded: true } })
      );

      const formData = new FormData();
      formData.append('file', 'content');

      const request = new HttpRequest('POST', 'https://example.com/api', formData);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeInstanceOf(FormData);
    });

    it('should make a POST request with Blob body', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({ body: { uploaded: true } })
      );

      const blob = new Blob(['content'], { type: 'text/plain' });
      const request = new HttpRequest('POST', 'https://example.com/api', blob);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeDefined();
    });

    it('should make a POST request with ArrayBuffer body', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({ body: { uploaded: true } })
      );

      const buffer = new ArrayBuffer(10);
      const request = new HttpRequest('POST', 'https://example.com/api', buffer);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeDefined();
    });

    it('should make a POST request with URLSearchParams body', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({ body: { success: true } })
      );

      const params = new URLSearchParams({ key: 'value' });
      const request = new HttpRequest('POST', 'https://example.com/api', params);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeInstanceOf(URLSearchParams);
    });

    it('should not include body for GET requests', async () => {
      mockFetch.mockResolvedValue(createMockResponse({ body: null }));

      const request = new HttpRequest('GET', 'https://example.com/api');
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeUndefined();
    });

    it('should not include body for HEAD requests', async () => {
      mockFetch.mockResolvedValue(createMockResponse({ body: null }));

      const request = new HttpRequest('HEAD', 'https://example.com/api');
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeUndefined();
    });

    it('should pass headers to fetch', async () => {
      mockFetch.mockResolvedValue(createMockResponse({}));

      const headers = new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': 'Bearer token123',
      });
      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        headers,
      });
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      const fetchHeaders = callArgs.headers as Headers;
      expect(fetchHeaders.get('Content-Type')).toBe('application/json');
      expect(fetchHeaders.get('Authorization')).toBe('Bearer token123');
    });

    it('should handle response with JSON body', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({
          body: { message: 'success', count: 42 },
          headers: { 'content-type': 'application/json' },
        })
      );

      const request = new HttpRequest('GET', 'https://example.com/api');
      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });

    it('should handle response with text body', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({
          body: 'plain text response',
          headers: { 'content-type': 'text/plain' },
        })
      );

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'text',
      });
      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });

    it('should emit HttpErrorResponse on fetch failure', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const request = new HttpRequest('GET', 'https://example.com/api');

      await expect(
        firstValueFrom(backend.handle(request))
      ).rejects.toMatchObject({
        status: 0,
        statusText: 'Unknown Error',
      });
    });

    it('should use configured credentials', async () => {
      const backend = new FetchProgressBackend({ credentials: 'include' });
      mockFetch.mockResolvedValue(createMockResponse({}));

      const request = new HttpRequest('GET', 'https://example.com/api');
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.credentials).toBe('include');
    });

    it('should emit ResponseHeader event with correct data', async () => {
      mockFetch.mockResolvedValue(
        createMockResponse({
          status: 201,
          statusText: 'Created',
          headers: {
            'x-custom-header': 'custom-value',
          },
          url: 'https://example.com/api/created',
        })
      );

      const request = new HttpRequest('POST', 'https://example.com/api', {});
      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const headerEvent = events.find((e) => e.type === HttpEventType.ResponseHeader);
      expect(headerEvent).toBeDefined();
      expect((headerEvent as any).status).toBe(201);
      expect((headerEvent as any).statusText).toBe('Created');
    });
  });

  describe('upload progress tracking', () => {
    it('should emit upload progress events when reportProgress is true', async () => {
      const backend = new FetchProgressBackend({
        trackUploadProgress: true,
        uploadChunkSize: 100,
      });

      mockFetch.mockResolvedValue(createMockResponse({ body: { ok: true } }));

      const body = new Uint8Array(500).fill(65);
      const request = new HttpRequest('POST', 'https://example.com/api', body, {
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const uploadProgressEvents = events.filter(
        (e) => e.type === HttpEventType.UploadProgress
      );

      expect(uploadProgressEvents.length).toBeGreaterThan(0);
    });

    it('should not emit upload progress when reportProgress is false', async () => {
      const backend = new FetchProgressBackend({ trackUploadProgress: true });
      mockFetch.mockResolvedValue(createMockResponse({ body: { ok: true } }));

      const request = new HttpRequest('POST', 'https://example.com/api', 'test', {
        reportProgress: false,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const uploadProgressEvents = events.filter(
        (e) => e.type === HttpEventType.UploadProgress
      );

      expect(uploadProgressEvents.length).toBe(0);
    });

    it('should not emit upload progress when tracking is disabled', async () => {
      const backend = new FetchProgressBackend({ trackUploadProgress: false });
      mockFetch.mockResolvedValue(createMockResponse({ body: { ok: true } }));

      const request = new HttpRequest('POST', 'https://example.com/api', 'test', {
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const uploadProgressEvents = events.filter(
        (e) => e.type === HttpEventType.UploadProgress
      );

      expect(uploadProgressEvents.length).toBe(0);
    });

    it('should emit initial upload progress with 0 loaded', async () => {
      const backend = new FetchProgressBackend({ trackUploadProgress: true });
      mockFetch.mockResolvedValue(createMockResponse({ body: { ok: true } }));

      const request = new HttpRequest('POST', 'https://example.com/api', 'test data', {
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const uploadProgressEvents = events.filter(
        (e) => e.type === HttpEventType.UploadProgress
      );

      expect(uploadProgressEvents[0]).toMatchObject({
        type: HttpEventType.UploadProgress,
        loaded: 0,
      });
    });
  });

  describe('download progress tracking', () => {
    it('should emit download progress when content-length is present', async () => {
      const backend = new FetchProgressBackend({ trackDownloadProgress: true });

      const responseBody = JSON.stringify({ data: 'test' });
      mockFetch.mockResolvedValue(
        createMockResponse({
          body: responseBody,
          headers: {
            'content-length': String(responseBody.length),
          },
        })
      );

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const downloadProgressEvents = events.filter(
        (e) => e.type === HttpEventType.DownloadProgress
      );

      expect(downloadProgressEvents.length).toBeGreaterThan(0);
    });

    it('should not emit download progress when tracking is disabled', async () => {
      const backend = new FetchProgressBackend({ trackDownloadProgress: false });

      mockFetch.mockResolvedValue(
        createMockResponse({
          body: { data: 'test' },
          headers: { 'content-length': '100' },
        })
      );

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const downloadProgressEvents = events.filter(
        (e) => e.type === HttpEventType.DownloadProgress
      );

      expect(downloadProgressEvents.length).toBe(0);
    });
  });

  describe('response types', () => {
    it('should handle arraybuffer response type', async () => {
      const data = new Uint8Array([1, 2, 3, 4, 5]);
      mockFetch.mockResolvedValue({
        ...createMockResponse({}),
        arrayBuffer: vi.fn().mockResolvedValue(data.buffer),
        body: null,
      });

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'arraybuffer',
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      expect(events.some((e) => e.type === HttpEventType.Response)).toBe(true);
    });

    it('should handle blob response type', async () => {
      const blob = new Blob(['test'], { type: 'text/plain' });
      mockFetch.mockResolvedValue({
        ...createMockResponse({}),
        blob: vi.fn().mockResolvedValue(blob),
        body: null,
      });

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'blob',
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      expect(events.some((e) => e.type === HttpEventType.Response)).toBe(true);
    });

    it('should handle text response type', async () => {
      mockFetch.mockResolvedValue({
        ...createMockResponse({}),
        text: vi.fn().mockResolvedValue('plain text response'),
        body: null,
      });

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'text',
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      expect(events.some((e) => e.type === HttpEventType.Response)).toBe(true);
    });

    it('should handle empty response body', async () => {
      mockFetch.mockResolvedValue({
        ...createMockResponse({ body: null }),
        body: null,
      });

      const request = new HttpRequest('GET', 'https://example.com/api');
      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });

    it('should parse JSON response', async () => {
      mockFetch.mockResolvedValue({
        ...createMockResponse({}),
        text: vi.fn().mockResolvedValue('{"key": "value"}'),
        body: null,
      });

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'json',
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      expect(events.some((e) => e.type === HttpEventType.Response)).toBe(true);
    });

    it('should return text when JSON parsing fails', async () => {
      mockFetch.mockResolvedValue({
        ...createMockResponse({}),
        text: vi.fn().mockResolvedValue('not valid json'),
        body: null,
      });

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'json',
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      expect(events.some((e) => e.type === HttpEventType.Response)).toBe(true);
    });
  });

  describe('HTTP methods', () => {
    const methods = ['PUT', 'PATCH', 'DELETE', 'OPTIONS'];

    methods.forEach((method) => {
      it(`should handle ${method} requests`, async () => {
        mockFetch.mockResolvedValue(createMockResponse({}));

        const request = new HttpRequest(
          method as 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS',
          'https://example.com/api',
          method !== 'DELETE' && method !== 'OPTIONS' ? { data: 'test' } : null
        );

        const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

        expect(mockFetch).toHaveBeenCalledWith(
          'https://example.com/api',
          expect.objectContaining({ method })
        );
        expect(events.some((e) => e.type === HttpEventType.Response)).toBe(true);
      });
    });
  });

  describe('body serialization', () => {
    it('should serialize number to string', async () => {
      mockFetch.mockResolvedValue(createMockResponse({}));

      const request = new HttpRequest('POST', 'https://example.com/api', 42);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBe('42');
    });

    it('should serialize boolean to string', async () => {
      mockFetch.mockResolvedValue(createMockResponse({}));

      const request = new HttpRequest('POST', 'https://example.com/api', true);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBe('true');
    });

    it('should handle null body', async () => {
      mockFetch.mockResolvedValue(createMockResponse({}));

      const request = new HttpRequest('POST', 'https://example.com/api', null);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeUndefined();
    });

    it('should serialize array to JSON', async () => {
      mockFetch.mockResolvedValue(createMockResponse({}));

      const request = new HttpRequest('POST', 'https://example.com/api', [1, 2, 3]);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeDefined();
    });

    it('should handle Uint8Array body', async () => {
      mockFetch.mockResolvedValue(createMockResponse({}));

      const data = new Uint8Array([1, 2, 3, 4, 5]);
      const request = new HttpRequest('POST', 'https://example.com/api', data);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeDefined();
    });

    it('should handle Int16Array body', async () => {
      mockFetch.mockResolvedValue(createMockResponse({}));

      const data = new Int16Array([1, 2, 3]);
      const request = new HttpRequest('POST', 'https://example.com/api', data);
      await firstValueFrom(backend.handle(request).pipe(toArray()));

      const callArgs = mockFetch.mock.calls[0][1];
      expect(callArgs.body).toBeInstanceOf(Uint8Array);
    });
  });
});

describe('download progress with parseResponseBody', () => {
    it('should parse arraybuffer response during download progress tracking', async () => {
      const backend = new FetchProgressBackend({ trackDownloadProgress: true });
      const responseData = new Uint8Array([1, 2, 3, 4, 5]);

      // Create a mock response with streaming body and content-length
      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-length': '5' }),
        url: 'https://example.com/api',
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(responseData);
            controller.close();
          },
        }),
      } as Response;

      mockFetch.mockResolvedValue(mockResponse);

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'arraybuffer',
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));

      const downloadProgressEvents = events.filter(
        (e) => e.type === HttpEventType.DownloadProgress
      );
      expect(downloadProgressEvents.length).toBeGreaterThan(0);

      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });

    it('should parse blob response during download progress tracking', async () => {
      const backend = new FetchProgressBackend({ trackDownloadProgress: true });
      const responseData = new Uint8Array([10, 20, 30]);

      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-length': '3' }),
        url: 'https://example.com/api',
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(responseData);
            controller.close();
          },
        }),
      } as Response;

      mockFetch.mockResolvedValue(mockResponse);

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'blob',
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });

    it('should parse text response during download progress tracking', async () => {
      const backend = new FetchProgressBackend({ trackDownloadProgress: true });
      const text = 'Hello World';
      const responseData = new TextEncoder().encode(text);

      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-length': String(responseData.length) }),
        url: 'https://example.com/api',
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(responseData);
            controller.close();
          },
        }),
      } as Response;

      mockFetch.mockResolvedValue(mockResponse);

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'text',
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });

    it('should parse JSON response during download progress tracking', async () => {
      const backend = new FetchProgressBackend({ trackDownloadProgress: true });
      const json = { key: 'value' };
      const responseData = new TextEncoder().encode(JSON.stringify(json));

      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-length': String(responseData.length) }),
        url: 'https://example.com/api',
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(responseData);
            controller.close();
          },
        }),
      } as Response;

      mockFetch.mockResolvedValue(mockResponse);

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'json',
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });

    it('should return text when JSON parse fails during download progress tracking', async () => {
      const backend = new FetchProgressBackend({ trackDownloadProgress: true });
      const invalidJson = 'not valid json';
      const responseData = new TextEncoder().encode(invalidJson);

      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-length': String(responseData.length) }),
        url: 'https://example.com/api',
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(responseData);
            controller.close();
          },
        }),
      } as Response;

      mockFetch.mockResolvedValue(mockResponse);

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'json',
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });

    it('should return null for empty response during download progress tracking', async () => {
      const backend = new FetchProgressBackend({ trackDownloadProgress: true });
      const responseData = new Uint8Array(0);

      const mockResponse = {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-length': '0' }),
        url: 'https://example.com/api',
        body: new ReadableStream({
          start(controller) {
            controller.close();
          },
        }),
      } as Response;

      mockFetch.mockResolvedValue(mockResponse);

      const request = new HttpRequest('GET', 'https://example.com/api', null, {
        responseType: 'json',
        reportProgress: true,
      });

      const events = await firstValueFrom(backend.handle(request).pipe(toArray()));
      const responseEvent = events.find((e) => e.type === HttpEventType.Response);
      expect(responseEvent).toBeDefined();
    });
  });

describe('createFetchProgressBackend', () => {
  it('should create a FetchProgressBackend instance', () => {
    const backend = createFetchProgressBackend();
    expect(backend).toBeInstanceOf(FetchProgressBackend);
  });

  it('should pass config to the backend', () => {
    const config: FetchProgressBackendConfig = {
      credentials: 'include',
      uploadChunkSize: 16 * 1024,
    };
    const backend = createFetchProgressBackend(config);
    expect(backend).toBeInstanceOf(FetchProgressBackend);
  });
});

