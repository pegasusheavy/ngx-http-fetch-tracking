import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpEventType, HttpEvent, HttpProgressEvent } from '@angular/common/http';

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
          <i class="fa-solid fa-cloud-arrow-up text-5xl text-gradient"></i>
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
            <i class="fa-brands fa-github"></i>
            GitHub
          </a>
          <a
            href="https://www.npmjs.com/package/@pegasusheavy/ngx-http-fetch-tracking"
            target="_blank"
            class="inline-flex items-center gap-2 px-4 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-slate-200 text-sm font-medium hover:border-red-500/50 hover:bg-slate-700/80 transition-all hover:-translate-y-0.5"
          >
            <i class="fa-brands fa-npm"></i>
            npm
          </a>
        </div>
      </header>

      <main class="flex-1 space-y-12">
        <!-- Demo Section -->
        <section>
          <h2 class="text-xl font-semibold text-slate-100 mb-2 flex items-center gap-2">
            <i class="fa-solid fa-rocket text-sky-400"></i> Live Demo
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
                    [class]="
                      selectedSize() === size.value
                        ? 'bg-sky-500/10 border-sky-500 text-sky-400'
                        : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                    "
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
                <i class="fa-solid fa-spinner fa-spin"></i>
                Uploading...
              } @else {
                <i class="fa-solid fa-cloud-arrow-up"></i>
                Upload Random Data
              }
            </button>
          </div>

          <!-- Uploads List -->
          <div class="space-y-3">
            @for (upload of uploads(); track upload.id) {
              <div
                class="p-5 rounded-xl border transition-all"
                [class]="
                  upload.status === 'success'
                    ? 'bg-emerald-500/5 border-emerald-500/40'
                    : upload.status === 'error'
                      ? 'bg-red-500/5 border-red-500/40'
                      : 'bg-slate-800/60 border-slate-700'
                "
              >
                <div class="flex items-center gap-4 mb-3">
                  <!-- File Icon -->
                  <div
                    class="relative w-10 h-10 flex items-center justify-center"
                    [class]="
                      upload.status === 'success'
                        ? 'text-emerald-500'
                        : upload.status === 'error'
                          ? 'text-red-500'
                          : upload.status === 'uploading'
                            ? 'text-sky-400'
                            : 'text-slate-500'
                    "
                  >
                    @if (upload.status === 'uploading') {
                      <div
                        class="absolute inset-0 border-2 border-sky-400 rounded-full animate-pulse-ring"
                      ></div>
                    }
                    <i class="fa-solid fa-file text-xl relative"></i>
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
                    <div
                      class="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center"
                    >
                      <i class="fa-solid fa-check"></i>
                    </div>
                  } @else if (upload.status === 'error') {
                    <div
                      class="w-7 h-7 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center"
                    >
                      <i class="fa-solid fa-xmark"></i>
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
                      {{ upload.progress | number: '1.0-0' }}%
                    </span>
                  </div>
                }

                <p class="text-xs text-slate-500">{{ upload.message }}</p>
              </div>
            } @empty {
              <div class="text-center py-12 text-slate-500">
                <i class="fa-solid fa-cloud-arrow-up text-6xl mb-4 opacity-30"></i>
                <p>No uploads yet. Click the button above to start!</p>
              </div>
            }
          </div>
        </section>

        <!-- Code Section -->
        <section>
          <h2 class="text-xl font-semibold text-slate-100 mb-4 flex items-center gap-2">
            <i class="fa-solid fa-code text-violet-400"></i> Quick Start
          </h2>

          <div
            class="flex items-center bg-slate-900 border border-slate-800 rounded-lg px-4 py-3 mb-4 font-mono"
          >
            <code class="flex-1 text-emerald-400 text-sm"
              >pnpm add @pegasusheavy/ngx-http-fetch-tracking</code
            >
            <button
              class="p-1.5 rounded text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
              (click)="copyToClipboard('pnpm add @pegasusheavy/ngx-http-fetch-tracking')"
            >
              <i class="fa-regular fa-copy"></i>
            </button>
          </div>

          <div class="flex gap-1 mb-0">
            <button
              class="px-4 py-2 text-xs font-medium rounded-t-lg border border-b-0 transition-colors"
              [class]="
                activeTab() === 'config'
                  ? 'bg-slate-900 border-slate-800 text-sky-400'
                  : 'bg-transparent border-transparent text-slate-500 hover:text-slate-400'
              "
              (click)="activeTab.set('config')"
            >
              <i class="fa-solid fa-gear mr-1"></i> app.config.ts
            </button>
            <button
              class="px-4 py-2 text-xs font-medium rounded-t-lg border border-b-0 transition-colors"
              [class]="
                activeTab() === 'component'
                  ? 'bg-slate-900 border-slate-800 text-sky-400'
                  : 'bg-transparent border-transparent text-slate-500 hover:text-slate-400'
              "
              (click)="activeTab.set('component')"
            >
              <i class="fa-solid fa-cube mr-1"></i> component.ts
            </button>
          </div>

          <div
            class="bg-slate-900 border border-slate-800 rounded-b-xl rounded-tr-xl p-5 overflow-x-auto"
          >
            <pre
              class="text-sm font-mono text-slate-200 leading-relaxed"
            ><code>{{ activeTab() === 'config' ? configCode : componentCode }}</code></pre>
          </div>
        </section>

        <!-- Features Section -->
        <section>
          <h2 class="text-xl font-semibold text-slate-100 mb-6 flex items-center gap-2">
            <i class="fa-solid fa-sparkles text-amber-400"></i> Features
          </h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (feature of features; track feature.title) {
              <div
                class="p-5 bg-slate-800/40 border border-slate-700 rounded-xl hover:border-slate-600 hover:-translate-y-1 transition-all group"
              >
                <div class="text-3xl mb-3 group-hover:scale-110 transition-transform">
                  <i [class]="feature.icon"></i>
                </div>
                <h3 class="font-semibold text-slate-100 mb-2">{{ feature.title }}</h3>
                <p class="text-sm text-slate-400 leading-relaxed">{{ feature.description }}</p>
              </div>
            }
          </div>
        </section>
      </main>

      <!-- Footer -->
      <footer class="text-center pt-8 mt-8 border-t border-slate-800">
        <p class="text-slate-500 text-sm mb-2">
          <i class="fa-regular fa-copyright"></i> 2025 Pegasus Heavy Industries • MIT License
        </p>
        <p class="text-sm space-x-4">
          <a
            href="https://github.com/pegasusheavy/ngx-http-fetch-tracking"
            target="_blank"
            class="text-slate-400 hover:text-sky-400 transition-colors"
          >
            <i class="fa-brands fa-github mr-1"></i>Source
          </a>
          <a
            href="https://github.com/pegasusheavy/ngx-http-fetch-tracking/issues"
            target="_blank"
            class="text-slate-400 hover:text-sky-400 transition-colors"
          >
            <i class="fa-solid fa-bug mr-1"></i>Issues
          </a>
          <a
            href="https://www.npmjs.com/package/@pegasusheavy/ngx-http-fetch-tracking"
            target="_blank"
            class="text-slate-400 hover:text-sky-400 transition-colors"
          >
            <i class="fa-brands fa-npm mr-1"></i>npm
          </a>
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
      icon: 'fa-solid fa-satellite-dish text-sky-400',
      title: 'Fetch API Native',
      description:
        "Works with Angular's modern Fetch backend introduced in v17+. No XMLHttpRequest fallback needed.",
    },
    {
      icon: 'fa-solid fa-chart-line text-emerald-400',
      title: 'Real Progress Events',
      description:
        'Emits standard HttpUploadProgressEvent and HttpDownloadProgressEvent as data streams.',
    },
    {
      icon: 'fa-solid fa-plug text-violet-400',
      title: 'Drop-in Replacement',
      description:
        'Just add withFetchProgress() to your providers. No changes to your existing HttpClient code.',
    },
    {
      icon: 'fa-solid fa-sliders text-amber-400',
      title: 'Configurable',
      description: 'Customize chunk size, credentials, and choose which progress events to track.',
    },
    {
      icon: 'fa-solid fa-feather text-pink-400',
      title: 'Tiny Bundle',
      description: 'Minimal footprint with zero external dependencies beyond Angular and RxJS.',
    },
    {
      icon: 'fa-solid fa-shield-halved text-cyan-400',
      title: 'TypeScript First',
      description:
        'Full type definitions included. Enjoy complete IntelliSense support in your IDE.',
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
