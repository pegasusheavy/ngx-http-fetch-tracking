import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { withFetchProgress } from '@pegasusheavy/ngx-http-fetch-tracking';

export const appConfig: ApplicationConfig = {
  providers: [
    // Use provideHttpClient with our custom fetch progress backend
    provideHttpClient(),
    withFetchProgress({
      // Optional: customize chunk size for progress updates (default: 64KB)
      uploadChunkSize: 32 * 1024,
      // Track both upload and download progress
      trackUploadProgress: true,
      trackDownloadProgress: true,
    }),
  ],
};

