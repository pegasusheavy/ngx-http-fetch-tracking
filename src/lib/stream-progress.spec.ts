import { describe, it, expect, vi } from 'vitest';
import {
  getBodySize,
  createProgressStream,
  wrapStreamWithProgress,
  ProgressCallback,
} from './stream-progress';

describe('stream-progress', () => {
  describe('getBodySize', () => {
    it('should return 0 for null body', async () => {
      const size = await getBodySize(null);
      expect(size).toBe(0);
    });

    it('should return 0 for undefined body', async () => {
      const size = await getBodySize(undefined as unknown as null);
      expect(size).toBe(0);
    });

    it('should return correct size for string body', async () => {
      const body = 'Hello, World!';
      const size = await getBodySize(body);
      expect(size).toBe(13);
    });

    it('should return correct size for empty string', async () => {
      const size = await getBodySize('');
      expect(size).toBe(0);
    });

    it('should return correct size for unicode string', async () => {
      const body = '你好世界'; // Chinese characters
      const size = await getBodySize(body);
      expect(size).toBe(12); // 4 chars * 3 bytes each in UTF-8
    });

    it('should return correct size for ArrayBuffer', async () => {
      const buffer = new ArrayBuffer(100);
      const size = await getBodySize(buffer);
      expect(size).toBe(100);
    });

    it('should return correct size for empty ArrayBuffer', async () => {
      const buffer = new ArrayBuffer(0);
      const size = await getBodySize(buffer);
      expect(size).toBe(0);
    });

    it('should return correct size for Uint8Array', async () => {
      const array = new Uint8Array(50);
      const size = await getBodySize(array);
      expect(size).toBe(50);
    });

    it('should return correct size for Uint16Array', async () => {
      const array = new Uint16Array(25); // 25 * 2 bytes = 50 bytes
      const size = await getBodySize(array);
      expect(size).toBe(50);
    });

    it('should return correct size for Int32Array', async () => {
      const array = new Int32Array(10); // 10 * 4 bytes = 40 bytes
      const size = await getBodySize(array);
      expect(size).toBe(40);
    });

    it('should return correct size for Float64Array', async () => {
      const array = new Float64Array(5); // 5 * 8 bytes = 40 bytes
      const size = await getBodySize(array);
      expect(size).toBe(40);
    });

    it('should return correct size for DataView', async () => {
      const buffer = new ArrayBuffer(64);
      const view = new DataView(buffer, 8, 32); // offset 8, length 32
      const size = await getBodySize(view);
      expect(size).toBe(32);
    });

    it('should return correct size for Blob', async () => {
      const blob = new Blob(['test data']);
      const size = await getBodySize(blob);
      expect(size).toBe(9);
    });

    it('should return correct size for empty Blob', async () => {
      const blob = new Blob([]);
      const size = await getBodySize(blob);
      expect(size).toBe(0);
    });

    it('should return correct size for Blob with multiple parts', async () => {
      const blob = new Blob(['hello', ' ', 'world']);
      const size = await getBodySize(blob);
      expect(size).toBe(11);
    });

    it('should return correct size for URLSearchParams', async () => {
      const params = new URLSearchParams({ foo: 'bar', baz: 'qux' });
      const size = await getBodySize(params);
      const expectedSize = new TextEncoder().encode(params.toString()).length;
      expect(size).toBe(expectedSize);
    });

    it('should return correct size for empty URLSearchParams', async () => {
      const params = new URLSearchParams();
      const size = await getBodySize(params);
      expect(size).toBe(0);
    });

    it('should return correct size for FormData', async () => {
      const formData = new FormData();
      formData.append('field1', 'value1');
      formData.append('field2', 'value2');
      const size = await getBodySize(formData);
      expect(size).toBeGreaterThan(0);
    });

    it('should return -1 for ReadableStream (unknown size)', async () => {
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array([1, 2, 3]));
          controller.close();
        },
      });
      const size = await getBodySize(stream);
      expect(size).toBe(-1);
    });
  });

  describe('createProgressStream', () => {
    it('should create a readable stream from string body', async () => {
      const body = 'Hello, World!';
      const progressEvents: { loaded: number; total: number }[] = [];

      const stream = await createProgressStream(body, 13, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = stream.getReader();
      const chunks: Uint8Array[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }

      // Verify progress was tracked
      expect(progressEvents.length).toBeGreaterThan(0);

      // Verify final progress
      const lastEvent = progressEvents[progressEvents.length - 1];
      expect(lastEvent.loaded).toBe(13);
      expect(lastEvent.total).toBe(13);

      // Verify data integrity
      const combined = new Uint8Array(
        chunks.reduce((acc, chunk) => acc + chunk.length, 0)
      );
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.length;
      }
      expect(new TextDecoder().decode(combined)).toBe(body);
    });

    it('should emit progress events with correct loaded values', async () => {
      const body = new Uint8Array(1000).fill(65);
      const progressEvents: { loaded: number; total: number }[] = [];

      const stream = await createProgressStream(
        body,
        1000,
        (loaded, total) => {
          progressEvents.push({ loaded, total });
        },
        { chunkSize: 100 }
      );

      const reader = stream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      // Should have multiple progress events due to small chunk size
      expect(progressEvents.length).toBe(11); // 10 chunks + 1 final

      // Loaded values should be monotonically increasing
      for (let i = 1; i < progressEvents.length; i++) {
        expect(progressEvents[i].loaded).toBeGreaterThanOrEqual(
          progressEvents[i - 1].loaded
        );
      }

      // Check specific progress values
      expect(progressEvents[0].loaded).toBe(100);
      expect(progressEvents[9].loaded).toBe(1000);
    });

    it('should handle ArrayBuffer body', async () => {
      const buffer = new ArrayBuffer(256);
      const view = new Uint8Array(buffer);
      view.fill(42);

      const progressEvents: { loaded: number; total: number }[] = [];
      const stream = await createProgressStream(buffer, 256, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = stream.getReader();
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }

      expect(progressEvents.length).toBeGreaterThan(0);
      expect(progressEvents[progressEvents.length - 1].loaded).toBe(256);
    });

    it('should handle Blob body', async () => {
      const blob = new Blob(['test content for blob']);
      const size = blob.size;

      const progressEvents: { loaded: number; total: number }[] = [];
      const stream = await createProgressStream(blob, size, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = stream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      expect(progressEvents[progressEvents.length - 1].loaded).toBe(size);
    });

    it('should handle URLSearchParams body', async () => {
      const params = new URLSearchParams({ key: 'value', another: 'param' });
      const size = new TextEncoder().encode(params.toString()).length;

      const progressEvents: { loaded: number; total: number }[] = [];
      const stream = await createProgressStream(params, size, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = stream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      expect(progressEvents[progressEvents.length - 1].loaded).toBe(size);
    });

    it('should handle FormData body', async () => {
      const formData = new FormData();
      formData.append('text', 'hello');

      // Get size first
      const response = new Response(formData);
      const buffer = await response.arrayBuffer();
      const size = buffer.byteLength;

      const progressEvents: { loaded: number; total: number }[] = [];
      const newFormData = new FormData();
      newFormData.append('text', 'hello');

      const stream = await createProgressStream(newFormData, size, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = stream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      expect(progressEvents.length).toBeGreaterThan(0);
    });

    it('should handle ReadableStream body', async () => {
      const sourceData = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      const sourceStream = new ReadableStream({
        start(controller) {
          controller.enqueue(sourceData);
          controller.close();
        },
      });

      const progressEvents: { loaded: number; total: number }[] = [];
      const stream = await createProgressStream(sourceStream, 10, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = stream.getReader();
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }

      expect(progressEvents[progressEvents.length - 1].loaded).toBe(10);
    });

    it('should use default chunk size when not specified', async () => {
      const body = new Uint8Array(128 * 1024); // 128KB
      const progressEvents: { loaded: number; total: number }[] = [];

      const stream = await createProgressStream(body, body.length, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = stream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      // With 64KB default chunks, 128KB should produce 2 chunks + final
      expect(progressEvents.length).toBe(3);
    });

    it('should handle empty body', async () => {
      const body = new Uint8Array(0);
      const progressEvents: { loaded: number; total: number }[] = [];

      const stream = await createProgressStream(body, 0, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = stream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      // Should still emit final progress
      expect(progressEvents.length).toBe(1);
      expect(progressEvents[0]).toEqual({ loaded: 0, total: 0 });
    });

    it('should handle chunk size larger than body', async () => {
      const body = new Uint8Array(50);
      const progressEvents: { loaded: number; total: number }[] = [];

      const stream = await createProgressStream(
        body,
        50,
        (loaded, total) => {
          progressEvents.push({ loaded, total });
        },
        { chunkSize: 100 }
      );

      const reader = stream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      // Should emit once for the chunk and once for completion
      expect(progressEvents.length).toBe(2);
    });
  });

  describe('wrapStreamWithProgress', () => {
    it('should wrap a stream and track progress', async () => {
      const data = new Uint8Array([1, 2, 3, 4, 5]);
      const sourceStream = new ReadableStream({
        start(controller) {
          controller.enqueue(data);
          controller.close();
        },
      });

      const progressEvents: { loaded: number; total: number }[] = [];
      const wrappedStream = wrapStreamWithProgress(sourceStream, 5, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = wrappedStream.getReader();
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }

      expect(chunks.length).toBe(1);
      expect(chunks[0]).toEqual(data);
      expect(progressEvents.length).toBe(2); // One for data, one for completion
      expect(progressEvents[1]).toEqual({ loaded: 5, total: 5 });
    });

    it('should handle unknown total size (-1)', async () => {
      const chunk1 = new Uint8Array([1, 2, 3]);
      const chunk2 = new Uint8Array([4, 5, 6, 7]);

      const sourceStream = new ReadableStream({
        start(controller) {
          controller.enqueue(chunk1);
          controller.enqueue(chunk2);
          controller.close();
        },
      });

      const progressEvents: { loaded: number; total: number }[] = [];
      const wrappedStream = wrapStreamWithProgress(sourceStream, -1, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = wrappedStream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      // With unknown size, total should equal loaded at the end
      expect(progressEvents.length).toBe(3);
      expect(progressEvents[0]).toEqual({ loaded: 3, total: 3 });
      expect(progressEvents[1]).toEqual({ loaded: 7, total: 7 });
      expect(progressEvents[2]).toEqual({ loaded: 7, total: 7 });
    });

    it('should handle multiple chunks', async () => {
      const chunks = [
        new Uint8Array([1, 2]),
        new Uint8Array([3, 4]),
        new Uint8Array([5]),
      ];

      let chunkIndex = 0;
      const sourceStream = new ReadableStream({
        pull(controller) {
          if (chunkIndex < chunks.length) {
            controller.enqueue(chunks[chunkIndex]);
            chunkIndex++;
          } else {
            controller.close();
          }
        },
      });

      const progressEvents: { loaded: number; total: number }[] = [];
      const wrappedStream = wrapStreamWithProgress(sourceStream, 5, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = wrappedStream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      expect(progressEvents.length).toBe(4);
      expect(progressEvents[0]).toEqual({ loaded: 2, total: 5 });
      expect(progressEvents[1]).toEqual({ loaded: 4, total: 5 });
      expect(progressEvents[2]).toEqual({ loaded: 5, total: 5 });
      expect(progressEvents[3]).toEqual({ loaded: 5, total: 5 });
    });

    it('should handle empty stream', async () => {
      const sourceStream = new ReadableStream({
        start(controller) {
          controller.close();
        },
      });

      const progressEvents: { loaded: number; total: number }[] = [];
      const wrappedStream = wrapStreamWithProgress(sourceStream, 0, (loaded, total) => {
        progressEvents.push({ loaded, total });
      });

      const reader = wrappedStream.getReader();
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }

      expect(progressEvents.length).toBe(1);
      expect(progressEvents[0]).toEqual({ loaded: 0, total: 0 });
    });

    it('should propagate cancel to source stream', async () => {
      const cancelMock = vi.fn();
      const sourceStream = new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array([1, 2, 3]));
        },
        cancel: cancelMock,
      });

      const wrappedStream = wrapStreamWithProgress(sourceStream, 3, () => {});
      const reader = wrappedStream.getReader();

      await reader.cancel('test reason');

      expect(cancelMock).toHaveBeenCalledWith('test reason');
    });
  });
});
