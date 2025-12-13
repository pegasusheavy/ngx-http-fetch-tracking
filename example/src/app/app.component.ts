import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  HttpClient,
  HttpEventType,
  HttpEvent,
  HttpProgressEvent,
} from '@angular/common/http';

interface UploadState {
  id: string;
  status: 'idle' | 'uploading' | 'success' | 'error';
  progress: number;
  fileName: string;
  fileSize: number;
  message: string;
  speed: number;
  startTime: number;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 py-8 min-h-screen flex flex-col">
      <!-- Header -->
      <header class="text-center mb-12 pt-4">
        <div class="mb-4">
          <svg
            class="w-12 h-12 mx-auto"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="50" cy="50" r="45" stroke="url(#headerGrad)" stroke-width="6" fill="none" />
            <path
              d="M50 25 L50 55 M35 45 L50 25 L65 45"
              stroke="url(#headerGrad)"
              stroke-width="6"
              stroke-linecap="round"
              stroke-linejoin="round"
              fill="none"
            />
            <path
              d="M30 70 L70 70"
              stroke="url(#headerGrad)"
              stroke-width="6"
              stroke-linecap="round"
            />
            <defs>
              <linearGradient id="headerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#38bdf8" />
                <stop offset="100%" stop-color="#a78bfa" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <h1 class="text-3xl sm:text-4xl font-bold text-gradient tracking-tight mb-2">
          ngx-http-fetch-tracking
        </h1>
        <p class="text-slate-400 text-lg mb-5">
          Upload progress tracking for Angular's Fetch API backend
        </p>

        <div class="flex gap-3 justify-center flex-wrap">
          <a
            href="https://github.com/pegasusheavy/ngx-http-fetch-tracking"
            target="_blank"
            class="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-slate-200 text-sm font-medium hover:border-slate-600 hover:bg-slate-700/80 transition-all hover:-translate-y-0.5"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
            </svg>
            GitHub
          </a>
          <a
            href="https://www.npmjs.com/package/@pegasusheavy/ngx-http-fetch-tracking"
            target="_blank"
            class="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-slate-200 text-sm font-medium hover:border-red-500/50 hover:bg-slate-700/80 transition-all hover:-translate-y-0.5"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M0 0v24h24v-24h-24zm19.2 19.2h-2.4v-9.6h-4.8v9.6h-7.2v-14.4h14.4v14.4z" />
            </svg>
            npm
          </a>
        </div>
      </header>

      <main class="flex-1 space-y-12">
        <!-- Demo Section -->
        <section>
          <h2 class="text-xl font-semibold text-slate-100 mb-2 flex items-center gap-2">
            <span>🚀</span> Live Demo
          </h2>
          <p class="text-slate-400 mb-6">
            Generate random data and upload it to see real-time progress tracking in action.
          </p>

          <div class="flex flex-wrap gap-6 items-end mb-6">
            <div class="flex-1 min-w-[200px]">
              <label class="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                Data Size
              </label>
              <div class="flex flex-wrap gap-2">
                @for (size of dataSizes; track size.value) {
                  <button
                    class="px-4 py-2 text-sm rounded-md border transition-all"
                    [class]="selectedSize() === size.value
                      ? 'bg-sky-500/10 border-sky-500 text-sky-400'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'"
                    (click)="selectedSize.set(size.value)"
                  >
                    {{ size.label }}
                  </button>
                }
              </div>
            </div>

            <button
              class="inline-flex items-center gap-2 px-6 py-3 btn-gradient rounded-xl text-white font-semibold shadow-lg shadow-sky-500/25 hover:shadow-sky-500/40 hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              (click)="uploadRandomData()"
              [disabled]="isUploading()"
            >
              @if (isUploading()) {
                <span class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Uploading...
              } @else {
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                Upload Random Data
              }
            </button>
          </div>

          <!-- Uploads List -->
          <div class="space-y-3">
            @for (upload of uploads(); track upload.id) {
              <div
                class="p-5 rounded-xl border transition-all"
                [class]="upload.status === 'success'
                  ? 'bg-emerald-500/5 border-emerald-500/40'
                  : upload.status === 'error'
                  ? 'bg-red-500/5 border-red-500/40'
                  : 'bg-slate-800/60 border-slate-700'"
              >
                <div class="flex items-center gap-4 mb-3">
                  <!-- File Icon -->
                  <div
                    class="relative"
                    [class]="upload.status === 'success'
                      ? 'text-emerald-500'
                      : upload.status === 'error'
                      ? 'text-red-500'
                      : upload.status === 'uploading'
                      ? 'text-sky-400'
                      : 'text-slate-500'"
                  >
                    @if (upload.status === 'uploading') {
                      <div class="absolute top-1/2 left-1/2 w-10 h-10 border-2 border-sky-400 rounded-full animate-pulse-ring"></div>
                    }
                    <svg class="w-6 h-6 relative" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                  </div>

                  <!-- File Info -->
                  <div class="flex-1 min-w-0">
                    <div class="font-medium text-slate-100 truncate">{{ upload.fileName }}</div>
                    <div class="text-xs text-slate-500">
                      {{ formatBytes(upload.fileSize) }}
                      @if (upload.status === 'uploading' && upload.speed > 0) {
                        <span> • {{ formatBytes(upload.speed) }}/s</span>
                      }
                    </div>
                  </div>

                  <!-- Status Icon -->
                  @if (upload.status === 'success') {
                    <div class="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                  } @else if (upload.status === 'error') {
                    <div class="w-7 h-7 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center">
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </div>
                  }
                </div>

                <!-- Progress Bar -->
                @if (upload.status === 'uploading') {
                  <div class="flex items-center gap-4 mb-2">
                    <div class="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden relative">
                      <div
                        class="h-full progress-gradient rounded-full transition-[width] duration-150"
                        [style.width.%]="upload.progress"
                      ></div>
                    </div>
                    <span class="text-sm font-semibold text-sky-400 min-w-[45px] text-right">
                      {{ upload.progress | number:'1.0-0' }}%
                    </span>
                  </div>
                }

                <p class="text-xs text-slate-500">{{ upload.message }}</p>
              </div>
            } @empty {
              <div class="text-center py-12 text-slate-500">
                <svg class="w-16 h-16 mx-auto mb-4 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <p>No uploads yet. Click the button above to start!</p>
              </div>
            }
          </div>
        </section>

        <!-- Code Section -->
        <section>
          <h2 class="text-xl font-semibold text-slate-100 mb-4 flex items-center gap-2">
            <span>💻</span> Quick Start
          </h2>

          <div class="flex items-center bg-slate-900 border border-slate-800 rounded-lg px-4 py-3 mb-4 font-mono">
            <code class="flex-1 text-emerald-400 text-sm">pnpm add @pegasusheavy/ngx-http-fetch-tracking</code>
            <button
              class="p-1.5 rounded text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
              (click)="copyToClipboard('pnpm add @pegasusheavy/ngx-http-fetch-tracking')"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </button>
          </div>

          <div class="flex gap-1 mb-0">
            <button
              class="px-4 py-2 text-xs font-medium rounded-t-lg border border-b-0 transition-colors"
              [class]="activeTab() === 'config'
                ? 'bg-slate-900 border-slate-800 text-sky-400'
                : 'bg-transparent border-transparent text-slate-500 hover:text-slate-400'"
              (click)="activeTab.set('config')"
            >
              app.config.ts
            </button>
            <button
              class="px-4 py-2 text-xs font-medium rounded-t-lg border border-b-0 transition-colors"
              [class]="activeTab() === 'component'
                ? 'bg-slate-900 border-slate-800 text-sky-400'
                : 'bg-transparent border-transparent text-slate-500 hover:text-slate-400'"
              (click)="activeTab.set('component')"
            >
              component.ts
            </button>
          </div>

          <div class="bg-slate-900 border border-slate-800 rounded-b-xl rounded-tr-xl p-5 overflow-x-auto">
            <pre class="text-sm font-mono text-slate-200 leading-relaxed"><code>{{ activeTab() === 'config' ? configCode : componentCode }}</code></pre>
          </div>
        </section>

        <!-- Features Section -->
        <section>
          <h2 class="text-xl font-semibold text-slate-100 mb-6 flex items-center gap-2">
            <span>✨</span> Features
          </h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (feature of features; track feature.title) {
              <div class="p-5 bg-slate-800/40 border border-slate-700 rounded-xl hover:border-slate-600 hover:-translate-y-1 transition-all">
                <div class="text-3xl mb-3">{{ feature.icon }}</div>
                <h3 class="font-semibold text-slate-100 mb-2">{{ feature.title }}</h3>
                <p class="text-sm text-slate-400 leading-relaxed">{{ feature.description }}</p>
              </div>
            }
          </div>
        </section>
      </main>

      <!-- Footer -->
      <footer class="text-center pt-8 mt-8 border-t border-slate-800">
        <p class="text-slate-500 text-sm mb-1">MIT License © 2025 Pegasus Heavy Industries</p>
        <p class="text-sm">
          <a href="https://github.com/pegasusheavy/ngx-http-fetch-tracking" target="_blank" class="text-slate-400 hover:text-sky-400 transition-colors">Source</a>
          <span class="text-slate-600 mx-2">•</span>
          <a href="https://github.com/pegasusheavy/ngx-http-fetch-tracking/issues" target="_blank" class="text-slate-400 hover:text-sky-400 transition-colors">Issues</a>
          <span class="text-slate-600 mx-2">•</span>
          <a href="https://www.npmjs.com/package/@pegasusheavy/ngx-http-fetch-tracking" target="_blank" class="text-slate-400 hover:text-sky-400 transition-colors">npm</a>
        </p>
      </footer>
    </div>
  `,
})
export class AppComponent {
  private http: HttpClient;

  uploads = signal<UploadState[]>([]);
  selectedSize = signal(1024 * 1024);
  isUploading = signal(false);
  activeTab = signal<'config' | 'component'>('config');

  dataSizes = [
    { label: '100 KB', value: 100 * 1024 },
    { label: '500 KB', value: 500 * 1024 },
    { label: '1 MB', value: 1024 * 1024 },
    { label: '5 MB', value: 5 * 1024 * 1024 },
    { label: '10 MB', value: 10 * 1024 * 1024 },
  ];

  features = [
    {
      icon: '📡',
      title: 'Fetch API Native',
      description: "Works with Angular's modern Fetch backend introduced in v17+. No XMLHttpRequest fallback needed.",
    },
    {
      icon: '📊',
      title: 'Real Progress Events',
      description: 'Emits standard HttpUploadProgressEvent and HttpDownloadProgressEvent as data streams.',
    },
    {
      icon: '🔧',
      title: 'Drop-in Replacement',
      description: 'Just add withFetchProgress() to your providers. No changes to your existing HttpClient code.',
    },
    {
      icon: '⚡',
      title: 'Configurable',
      description: 'Customize chunk size, credentials, and choose which progress events to track.',
    },
    {
      icon: '📦',
      title: 'Tiny Bundle',
      description: 'Minimal footprint with zero external dependencies beyond Angular and RxJS.',
    },
    {
      icon: '🔒',
      title: 'TypeScript First',
      description: 'Full type definitions included. Enjoy complete IntelliSense support in your IDE.',
    },
  ];

  configCode = `// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { withFetchProgress } from '@pegasusheavy/ngx-http-fetch-tracking';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    withFetchProgress({
      uploadChunkSize: 32 * 1024, // 32KB chunks
      trackUploadProgress: true,
      trackDownloadProgress: true,
    }),
  ],
};`;

  componentCode = `// your.component.ts
import { HttpClient, HttpEventType } from '@angular/common/http';

uploadFile(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  this.http.post('/api/upload', formData, {
    reportProgress: true,
    observe: 'events',
  }).subscribe(event => {
    if (event.type === HttpEventType.UploadProgress) {
      const percent = Math.round(
        100 * event.loaded / (event.total ?? event.loaded)
      );
      console.log(\`Upload progress: \${percent}%\`);
    }
    if (event.type === HttpEventType.Response) {
      console.log('Upload complete!', event.body);
    }
  });
}`;

  constructor(http: HttpClient) {
    this.http = http;
  }

  uploadRandomData(): void {
    const size = this.selectedSize();
    const id = crypto.randomUUID();
    const fileName = `random-data-${Date.now()}.bin`;

    const data = new Uint8Array(size);
    crypto.getRandomValues(data);
    const blob = new Blob([data], { type: 'application/octet-stream' });

    const formData = new FormData();
    formData.append('file', blob, fileName);

    const uploadState: UploadState = {
      id,
      status: 'uploading',
      progress: 0,
      fileName,
      fileSize: size,
      message: 'Starting upload...',
      speed: 0,
      startTime: Date.now(),
    };

    this.uploads.update((uploads) => [uploadState, ...uploads]);
    this.isUploading.set(true);

    let lastLoaded = 0;
    let lastTime = Date.now();

    this.http
      .post('https://httpbin.org/post', formData, {
        reportProgress: true,
        observe: 'events',
      })
      .subscribe({
        next: (event: HttpEvent<unknown>) => {
          if (event.type === HttpEventType.UploadProgress) {
            const progressEvent = event as HttpProgressEvent;
            const progress = progressEvent.total
              ? Math.round((100 * progressEvent.loaded) / progressEvent.total)
              : 0;

            const now = Date.now();
            const timeDiff = (now - lastTime) / 1000;
            const bytesDiff = progressEvent.loaded - lastLoaded;
            const speed = timeDiff > 0 ? bytesDiff / timeDiff : 0;

            lastLoaded = progressEvent.loaded;
            lastTime = now;

            this.uploads.update((uploads) =>
              uploads.map((u) =>
                u.id === id
                  ? {
                      ...u,
                      progress,
                      speed,
                      message: `Uploading ${this.formatBytes(progressEvent.loaded)} of ${this.formatBytes(progressEvent.total || size)}`,
                    }
                  : u
              )
            );
          } else if (event.type === HttpEventType.Response) {
            const duration = ((Date.now() - uploadState.startTime) / 1000).toFixed(1);
            this.uploads.update((uploads) =>
              uploads.map((u) =>
                u.id === id
                  ? {
                      ...u,
                      status: 'success',
                      progress: 100,
                      speed: 0,
                      message: `Completed in ${duration}s`,
                    }
                  : u
              )
            );
            this.isUploading.set(false);
          }
        },
        error: (error) => {
          this.uploads.update((uploads) =>
            uploads.map((u) =>
              u.id === id
                ? {
                    ...u,
                    status: 'error',
                    speed: 0,
                    message: error.message || 'Upload failed',
                  }
                : u
            )
          );
          this.isUploading.set(false);
        },
      });
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text);
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
}
