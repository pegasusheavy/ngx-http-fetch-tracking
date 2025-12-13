import { describe, it, expect } from 'vitest';
import { HttpBackend } from '@angular/common/http';
import { EnvironmentProviders } from '@angular/core';
import { withFetchProgress, provideFetchProgressBackend } from './providers';
import { FetchProgressBackend } from './fetch-progress-backend';

describe('providers', () => {
  describe('withFetchProgress', () => {
    it('should return EnvironmentProviders', () => {
      const result = withFetchProgress();
      expect(result).toBeDefined();
      // EnvironmentProviders has ɵproviders property
      expect((result as any).ɵproviders).toBeDefined();
    });

    it('should return providers that include HttpBackend', () => {
      const result = withFetchProgress();
      const providers = (result as any).ɵproviders;
      
      expect(Array.isArray(providers)).toBe(true);
      expect(providers.length).toBeGreaterThan(0);
      
      const httpBackendProvider = providers.find(
        (p: any) => p.provide === HttpBackend
      );
      expect(httpBackendProvider).toBeDefined();
    });

    it('should use FetchProgressBackend as the factory result', () => {
      const result = withFetchProgress();
      const providers = (result as any).ɵproviders;
      
      const httpBackendProvider = providers.find(
        (p: any) => p.provide === HttpBackend
      );
      
      expect(httpBackendProvider.useFactory).toBeDefined();
      const instance = httpBackendProvider.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should accept configuration options', () => {
      const config = {
        credentials: 'include' as RequestCredentials,
        uploadChunkSize: 32 * 1024,
        trackUploadProgress: true,
        trackDownloadProgress: false,
      };
      
      const result = withFetchProgress(config);
      const providers = (result as any).ɵproviders;
      
      const httpBackendProvider = providers.find(
        (p: any) => p.provide === HttpBackend
      );
      
      const instance = httpBackendProvider.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should work with partial configuration', () => {
      const result = withFetchProgress({ credentials: 'omit' });
      const providers = (result as any).ɵproviders;
      
      const httpBackendProvider = providers.find(
        (p: any) => p.provide === HttpBackend
      );
      
      const instance = httpBackendProvider.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should work with empty configuration', () => {
      const result = withFetchProgress({});
      const providers = (result as any).ɵproviders;
      
      const httpBackendProvider = providers.find(
        (p: any) => p.provide === HttpBackend
      );
      
      const instance = httpBackendProvider.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should work with undefined configuration', () => {
      const result = withFetchProgress(undefined);
      const providers = (result as any).ɵproviders;
      
      const httpBackendProvider = providers.find(
        (p: any) => p.provide === HttpBackend
      );
      
      const instance = httpBackendProvider.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });
  });

  describe('provideFetchProgressBackend', () => {
    it('should return a Provider object', () => {
      const result = provideFetchProgressBackend();
      expect(result).toBeDefined();
      expect(result).toHaveProperty('provide');
      expect(result).toHaveProperty('useFactory');
    });

    it('should provide HttpBackend', () => {
      const result = provideFetchProgressBackend();
      expect(result.provide).toBe(HttpBackend);
    });

    it('should use a factory that creates FetchProgressBackend', () => {
      const result = provideFetchProgressBackend();
      expect(result.useFactory).toBeDefined();
      
      const instance = result.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should accept configuration options', () => {
      const config = {
        credentials: 'include' as RequestCredentials,
        uploadChunkSize: 16 * 1024,
      };
      
      const result = provideFetchProgressBackend(config);
      const instance = result.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should work with partial configuration', () => {
      const result = provideFetchProgressBackend({
        trackUploadProgress: false,
      });
      
      const instance = result.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should work with empty configuration', () => {
      const result = provideFetchProgressBackend({});
      const instance = result.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should work with undefined configuration', () => {
      const result = provideFetchProgressBackend(undefined);
      const instance = result.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });

    it('should create new instances on each factory call', () => {
      const result = provideFetchProgressBackend();
      
      const instance1 = result.useFactory();
      const instance2 = result.useFactory();
      
      expect(instance1).not.toBe(instance2);
      expect(instance1).toBeInstanceOf(FetchProgressBackend);
      expect(instance2).toBeInstanceOf(FetchProgressBackend);
    });
  });

  describe('configuration options', () => {
    it('should support all credential options', () => {
      const credentialOptions: RequestCredentials[] = [
        'omit',
        'same-origin',
        'include',
      ];

      credentialOptions.forEach((credentials) => {
        const result = withFetchProgress({ credentials });
        const providers = (result as any).ɵproviders;
        const httpBackendProvider = providers.find(
          (p: any) => p.provide === HttpBackend
        );
        const instance = httpBackendProvider.useFactory();
        expect(instance).toBeInstanceOf(FetchProgressBackend);
      });
    });

    it('should support various chunk sizes', () => {
      const chunkSizes = [1024, 16 * 1024, 64 * 1024, 1024 * 1024];

      chunkSizes.forEach((uploadChunkSize) => {
        const result = withFetchProgress({ uploadChunkSize });
        const providers = (result as any).ɵproviders;
        const httpBackendProvider = providers.find(
          (p: any) => p.provide === HttpBackend
        );
        const instance = httpBackendProvider.useFactory();
        expect(instance).toBeInstanceOf(FetchProgressBackend);
      });
    });

    it('should support enabling/disabling upload progress', () => {
      [true, false].forEach((trackUploadProgress) => {
        const result = withFetchProgress({ trackUploadProgress });
        const providers = (result as any).ɵproviders;
        const httpBackendProvider = providers.find(
          (p: any) => p.provide === HttpBackend
        );
        const instance = httpBackendProvider.useFactory();
        expect(instance).toBeInstanceOf(FetchProgressBackend);
      });
    });

    it('should support enabling/disabling download progress', () => {
      [true, false].forEach((trackDownloadProgress) => {
        const result = withFetchProgress({ trackDownloadProgress });
        const providers = (result as any).ɵproviders;
        const httpBackendProvider = providers.find(
          (p: any) => p.provide === HttpBackend
        );
        const instance = httpBackendProvider.useFactory();
        expect(instance).toBeInstanceOf(FetchProgressBackend);
      });
    });

    it('should support combining all options', () => {
      const result = withFetchProgress({
        credentials: 'include',
        uploadChunkSize: 32 * 1024,
        trackUploadProgress: true,
        trackDownloadProgress: true,
      });
      
      const providers = (result as any).ɵproviders;
      const httpBackendProvider = providers.find(
        (p: any) => p.provide === HttpBackend
      );
      const instance = httpBackendProvider.useFactory();
      expect(instance).toBeInstanceOf(FetchProgressBackend);
    });
  });
});

