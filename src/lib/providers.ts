import { HttpBackend } from '@angular/common/http';
import { Provider, EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import {
  FetchProgressBackend,
  FetchProgressBackendConfig,
} from './fetch-progress-backend';

/**
 * Provides the FetchProgressBackend as Angular environment providers.
 *
 * Use this with `provideHttpClient()` by spreading the providers:
 *
 * ```typescript
 * import { provideHttpClient } from '@angular/common/http';
 * import { withFetchProgress } from 'ngx-http-fetch-tracking';
 *
 * bootstrapApplication(AppComponent, {
 *   providers: [
 *     provideHttpClient(),
 *     withFetchProgress()
 *   ]
 * });
 * ```
 *
 * With custom configuration:
 *
 * ```typescript
 * bootstrapApplication(AppComponent, {
 *   providers: [
 *     provideHttpClient(),
 *     withFetchProgress({
 *       uploadChunkSize: 32 * 1024, // 32KB chunks
 *       credentials: 'include',
 *     })
 *   ]
 * });
 * ```
 *
 * ## Limitations
 *
 * - Progress tracking measures when bytes are *read from the stream*, not actual
 *   network transmission. The browser may buffer data.
 * - Requires browser support for `ReadableStream` request bodies with `duplex: 'half'`
 * - Very small requests may complete before progress events fire due to buffering
 *
 * @param config - Optional configuration for the fetch backend
 * @returns Environment providers for the FetchProgressBackend
 */
export function withFetchProgress(
  config?: FetchProgressBackendConfig
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: HttpBackend,
      useFactory: () => new FetchProgressBackend(config),
    },
  ]);
}

/**
 * Standalone provider for FetchProgressBackend.
 *
 * Use this when you need to provide the backend directly in an NgModule
 * or other provider context:
 *
 * ```typescript
 * import { provideFetchProgressBackend } from 'ngx-http-fetch-tracking';
 *
 * @NgModule({
 *   providers: [
 *     provideFetchProgressBackend()
 *   ]
 * })
 * export class AppModule {}
 * ```
 *
 * @param config - Optional configuration for the fetch backend
 * @returns Provider configuration for the FetchProgressBackend
 */
export function provideFetchProgressBackend(config?: FetchProgressBackendConfig): Provider {
  return {
    provide: HttpBackend,
    useFactory: () => new FetchProgressBackend(config),
  };
}
