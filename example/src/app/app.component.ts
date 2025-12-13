import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  HttpClient,
  HttpEventType,
  HttpEvent,
  HttpProgressEvent,
} from '@angular/common/http';

interface UploadState {
  status: 'idle' | 'uploading' | 'success' | 'error';
  progress: number;
  fileName: string;
  message: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container">
      <header>
        <h1>ngx-http-fetch-tracking</h1>
        <p class="subtitle">Upload progress tracking with the Fetch API</p>
      </header>

      <main>
        <section class="upload-section">
          <div
            class="upload-zone"
            [class.drag-over]="isDragOver()"
            (dragover)="onDragOver($event)"
            (dragleave)="onDragLeave($event)"
            (drop)="onDrop($event)"
          >
            <div class="upload-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <p>Drag & drop a file here or</p>
            <label class="file-input-label">
              <input
                type="file"
                (change)="onFileSelected($event)"
                class="file-input"
              />
              Browse Files
            </label>
          </div>

          @if (uploadState().status !== 'idle') {
          <div class="upload-status" [class]="uploadState().status">
            <div class="file-info">
              <span class="file-name">{{ uploadState().fileName }}</span>
              <span class="status-badge">{{ uploadState().status }}</span>
            </div>

            @if (uploadState().status === 'uploading') {
            <div class="progress-container">
              <div class="progress-bar">
                <div
                  class="progress-fill"
                  [style.width.%]="uploadState().progress"
                ></div>
              </div>
              <span class="progress-text"
                >{{ uploadState().progress | number : '1.0-0' }}%</span
              >
            </div>
            }

            <p class="message">{{ uploadState().message }}</p>
          </div>
          }
        </section>

        <section class="code-section">
          <h2>Integration</h2>
          <div class="code-block">
            <pre><code>{{ codeExample }}</code></pre>
          </div>
        </section>

        <section class="info-section">
          <h2>How It Works</h2>
          <div class="info-cards">
            <div class="info-card">
              <div class="card-icon">📦</div>
              <h3>Custom HttpBackend</h3>
              <p>
                Replaces Angular's default fetch backend with one that wraps
                request bodies in a ReadableStream.
              </p>
            </div>
            <div class="info-card">
              <div class="card-icon">📊</div>
              <h3>Progress Events</h3>
              <p>
                Emits HttpUploadProgressEvent as bytes flow through the stream,
                just like XMLHttpRequest.
              </p>
            </div>
            <div class="info-card">
              <div class="card-icon">⚡</div>
              <h3>Easy Setup</h3>
              <p>
                Just add withFetchProgress() to your providers alongside
                provideHttpClient().
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <p>
          Built with Angular {{ angularVersion }} •
          <a
            href="https://github.com/pegasusheavy/ngx-http-fetch-tracking"
            target="_blank"
            >GitHub</a
          >
        </p>
      </footer>
    </div>
  `,
  styles: [
    `
      .container {
        max-width: 800px;
        margin: 0 auto;
        padding: 2rem;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
      }

      header {
        text-align: center;
        margin-bottom: 3rem;
      }

      h1 {
        font-size: 2.5rem;
        font-weight: 700;
        background: linear-gradient(135deg, #38bdf8 0%, #818cf8 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        margin-bottom: 0.5rem;
      }

      .subtitle {
        color: #94a3b8;
        font-size: 1.1rem;
      }

      main {
        flex: 1;
      }

      .upload-section {
        margin-bottom: 3rem;
      }

      .upload-zone {
        border: 2px dashed #334155;
        border-radius: 16px;
        padding: 3rem 2rem;
        text-align: center;
        transition: all 0.2s ease;
        background: rgba(30, 41, 59, 0.5);
      }

      .upload-zone:hover,
      .upload-zone.drag-over {
        border-color: #38bdf8;
        background: rgba(56, 189, 248, 0.05);
      }

      .upload-icon {
        color: #64748b;
        margin-bottom: 1rem;
      }

      .upload-zone p {
        color: #94a3b8;
        margin-bottom: 1rem;
      }

      .file-input {
        display: none;
      }

      .file-input-label {
        display: inline-block;
        padding: 0.75rem 1.5rem;
        background: linear-gradient(135deg, #38bdf8 0%, #818cf8 100%);
        color: white;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 500;
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }

      .file-input-label:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(56, 189, 248, 0.3);
      }

      .upload-status {
        margin-top: 1.5rem;
        padding: 1.5rem;
        border-radius: 12px;
        background: rgba(30, 41, 59, 0.8);
        border: 1px solid #334155;
      }

      .upload-status.success {
        border-color: #22c55e;
        background: rgba(34, 197, 94, 0.1);
      }

      .upload-status.error {
        border-color: #ef4444;
        background: rgba(239, 68, 68, 0.1);
      }

      .file-info {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
      }

      .file-name {
        font-weight: 500;
        color: #f1f5f9;
      }

      .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
        background: #334155;
        color: #94a3b8;
      }

      .uploading .status-badge {
        background: rgba(56, 189, 248, 0.2);
        color: #38bdf8;
      }

      .success .status-badge {
        background: rgba(34, 197, 94, 0.2);
        color: #22c55e;
      }

      .error .status-badge {
        background: rgba(239, 68, 68, 0.2);
        color: #ef4444;
      }

      .progress-container {
        display: flex;
        align-items: center;
        gap: 1rem;
        margin-bottom: 0.75rem;
      }

      .progress-bar {
        flex: 1;
        height: 8px;
        background: #1e293b;
        border-radius: 4px;
        overflow: hidden;
      }

      .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #38bdf8 0%, #818cf8 100%);
        border-radius: 4px;
        transition: width 0.1s ease;
      }

      .progress-text {
        font-size: 0.875rem;
        font-weight: 600;
        color: #38bdf8;
        min-width: 45px;
        text-align: right;
      }

      .message {
        color: #94a3b8;
        font-size: 0.875rem;
      }

      .code-section {
        margin-bottom: 3rem;
      }

      h2 {
        font-size: 1.25rem;
        font-weight: 600;
        margin-bottom: 1rem;
        color: #f1f5f9;
      }

      .code-block {
        background: #0f172a;
        border-radius: 12px;
        padding: 1.5rem;
        overflow-x: auto;
        border: 1px solid #1e293b;
      }

      .code-block pre {
        margin: 0;
      }

      .code-block code {
        font-family: 'JetBrains Mono', 'Fira Code', monospace;
        font-size: 0.875rem;
        color: #e2e8f0;
        white-space: pre;
      }

      .info-section {
        margin-bottom: 3rem;
      }

      .info-cards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
      }

      .info-card {
        background: rgba(30, 41, 59, 0.5);
        border: 1px solid #334155;
        border-radius: 12px;
        padding: 1.5rem;
        transition: transform 0.2s ease, border-color 0.2s ease;
      }

      .info-card:hover {
        transform: translateY(-4px);
        border-color: #475569;
      }

      .card-icon {
        font-size: 2rem;
        margin-bottom: 0.75rem;
      }

      .info-card h3 {
        font-size: 1rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
        color: #f1f5f9;
      }

      .info-card p {
        font-size: 0.875rem;
        color: #94a3b8;
      }

      footer {
        text-align: center;
        padding-top: 2rem;
        border-top: 1px solid #1e293b;
        color: #64748b;
        font-size: 0.875rem;
      }

      footer a {
        color: #38bdf8;
        text-decoration: none;
      }

      footer a:hover {
        text-decoration: underline;
      }
    `,
  ],
})
export class AppComponent {
  private http: HttpClient;

  uploadState = signal<UploadState>({
    status: 'idle',
    progress: 0,
    fileName: '',
    message: '',
  });

  isDragOver = signal(false);

  angularVersion = '19';

  codeExample = `// app.config.ts
import { provideHttpClient } from '@angular/common/http';
import { withFetchProgress } from 'ngx-http-fetch-tracking';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    withFetchProgress(),
  ],
};

// component.ts
this.http.post('/api/upload', formData, {
  reportProgress: true,
  observe: 'events',
}).subscribe(event => {
  if (event.type === HttpEventType.UploadProgress) {
    const progress = Math.round(100 * event.loaded / event.total!);
    console.log(\`Upload: \${progress}%\`);
  }
});`;

  constructor(http: HttpClient) {
    this.http = http;
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.uploadFile(files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.uploadFile(input.files[0]);
    }
  }

  private uploadFile(file: File): void {
    const formData = new FormData();
    formData.append('file', file);

    this.uploadState.set({
      status: 'uploading',
      progress: 0,
      fileName: file.name,
      message: 'Starting upload...',
    });

    // Using httpbin.org as a demo endpoint that accepts file uploads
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

            this.uploadState.update((state) => ({
              ...state,
              progress,
              message: `Uploading... ${this.formatBytes(progressEvent.loaded)} / ${this.formatBytes(progressEvent.total || 0)}`,
            }));
          } else if (event.type === HttpEventType.Response) {
            this.uploadState.update((state) => ({
              ...state,
              status: 'success',
              progress: 100,
              message: 'Upload completed successfully!',
            }));
          }
        },
        error: (error) => {
          this.uploadState.update((state) => ({
            ...state,
            status: 'error',
            message: `Upload failed: ${error.message || 'Unknown error'}`,
          }));
        },
      });
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
}

