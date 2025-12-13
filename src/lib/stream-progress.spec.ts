import { describe, it, expect } from 'vitest';
import { getBodySize, createProgressStream } from './stream-progress';

describe('stream-progress', () => {
  describe('getBodySize', () => {
    it('should return 0 for null body', async () => {
      const size = await getBodySize(null);
      expect(size).toBe(0);
    });

    it('should return correct size for string body', async () => {
      const body = 'Hello, World!';
      const size = await getBodySize(body);
      expect(size).toBe(13);
    });

    it('should return correct size for ArrayBuffer', async () => {
      const buffer = new ArrayBuffer(100);
      const size = await getBodySize(buffer);
      expect(size).toBe(100);
    });

    it('should return correct size for Uint8Array', async () => {
      const array = new Uint8Array(50);
      const size = await getBodySize(array);
      expect(size).toBe(50);
    });

    it('should return correct size for Blob', async () => {
      const blob = new Blob(['test data']);
      const size = await getBodySize(blob);
      expect(size).toBe(9);
    });

    it('should return correct size for URLSearchParams', async () => {
      const params = new URLSearchParams({ foo: 'bar', baz: 'qux' });
      const size = await getBodySize(params);
      expect(size).toBeGreaterThan(0);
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
    });

    it('should emit progress events with correct loaded values', async () => {
      const body = new Uint8Array(1000).fill(65); // 1KB of 'A's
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
      expect(progressEvents.length).toBeGreaterThan(1);

      // Loaded values should be monotonically increasing
      for (let i = 1; i < progressEvents.length; i++) {
        expect(progressEvents[i].loaded).toBeGreaterThanOrEqual(
          progressEvents[i - 1].loaded
        );
      }
    });
  });
});

