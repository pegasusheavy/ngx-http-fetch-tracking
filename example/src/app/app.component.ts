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
    <div class="container">
      <header>
        <div class="logo">
          <svg
            width="40"
            height="40"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="50" cy="50" r="45" stroke="url(#grad)" stroke-width="6" fill="none" />
            <path
              d="M50 25 L50 55 M35 45 L50 25 L65 45"
              stroke="url(#grad)"
              stroke-width="6"
              stroke-linecap="round"
              stroke-linejoin="round"
              fill="none"
            />
            <path
              d="M30 70 L70 70"
              stroke="url(#grad)"
              stroke-width="6"
              stroke-linecap="round"
            />
            <defs>
              <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#38bdf8" />
                <stop offset="100%" style="stop-color:#a78bfa" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <h1>ngx-http-fetch-tracking</h1>
        <p class="subtitle">
          Upload progress tracking for Angular's Fetch API backend
        </p>
        <div class="badges">
          <a
            href="https://github.com/pegasusheavy/ngx-http-fetch-tracking"
            target="_blank"
            class="badge"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path
                d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"
              />
            </svg>
            GitHub
          </a>
          <a
            href="https://www.npmjs.com/package/ngx-http-fetch-tracking"
            target="_blank"
            class="badge npm"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M0 0v24h24v-24h-24zm19.2 19.2h-2.4v-9.6h-4.8v9.6h-7.2v-14.4h14.4v14.4z" />
            </svg>
            npm
          </a>
        </div>
      </header>

      <main>
        <section class="demo-section">
          <h2>
            <span class="section-icon">🚀</span>
            Live Demo
          </h2>
          <p class="section-desc">
            Generate random data and upload it to see real-time progress
            tracking in action.
          </p>

          <div class="upload-controls">
            <div class="size-selector">
              <label>Data Size</label>
              <div class="size-buttons">
                @for (size of dataSizes; track size.value) {
                <button
                  class="size-btn"
                  [class.active]="selectedSize() === size.value"
                  (click)="selectedSize.set(size.value)"
                >
                  {{ size.label }}
                </button>
                }
              </div>
            </div>

            <button
              class="upload-btn"
              (click)="uploadRandomData()"
              [disabled]="isUploading()"
            >
              @if (isUploading()) {
              <span class="spinner"></span>
              Uploading...
              } @else {
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Upload Random Data
              }
            </button>
          </div>

          <div class="uploads-list">
            @for (upload of uploads(); track upload.id) {
            <div class="upload-card" [class]="upload.status">
              <div class="upload-header">
                <div class="file-icon">
                  @if (upload.status === 'uploading') {
                  <div class="pulse-ring"></div>
                  }
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path
                      d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                    />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <div class="upload-info">
                  <span class="file-name">{{ upload.fileName }}</span>
                  <span class="file-meta">
                    {{ formatBytes(upload.fileSize) }}
                    @if (upload.status === 'uploading' && upload.speed > 0) {
                    • {{ formatBytes(upload.speed) }}/s
                    }
                  </span>
                </div>
                <div class="status-indicator" [class]="upload.status">
                  @if (upload.status === 'success') {
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="3"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  } @else if (upload.status === 'error') {
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="3"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                  }
                </div>
              </div>

              @if (upload.status === 'uploading') {
              <div class="progress-section">
                <div class="progress-bar">
                  <div
                    class="progress-fill"
                    [style.width.%]="upload.progress"
                  ></div>
                  <div
                    class="progress-glow"
                    [style.left.%]="upload.progress"
                  ></div>
                </div>
                <span class="progress-percent"
                  >{{ upload.progress | number : '1.0-0' }}%</span
                >
              </div>
              }

              <p class="upload-message">{{ upload.message }}</p>
            </div>
            } @empty {
            <div class="empty-state">
              <svg
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <p>No uploads yet. Click the button above to start!</p>
            </div>
            }
          </div>
        </section>

        <section class="code-section">
          <h2>
            <span class="section-icon">💻</span>
            Quick Start
          </h2>

          <div class="install-cmd">
            <code>pnpm add ngx-http-fetch-tracking</code>
            <button class="copy-btn" (click)="copyToClipboard('pnpm add ngx-http-fetch-tracking')">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </button>
          </div>

          <div class="code-tabs">
            <button
              class="tab"
              [class.active]="activeTab() === 'config'"
              (click)="activeTab.set('config')"
            >
              app.config.ts
            </button>
            <button
              class="tab"
              [class.active]="activeTab() === 'component'"
              (click)="activeTab.set('component')"
            >
              component.ts
            </button>
          </div>

          <div class="code-block">
            @if (activeTab() === 'config') {
            <pre><code>{{ configCode }}</code></pre>
            } @else {
            <pre><code>{{ componentCode }}</code></pre>
            }
          </div>
        </section>

        <section class="features-section">
          <h2>
            <span class="section-icon">✨</span>
            Features
          </h2>

          <div class="features-grid">
            <div class="feature-card">
              <div class="feature-icon">📡</div>
              <h3>Fetch API Native</h3>
              <p>
                Works with Angular's modern Fetch backend introduced in v17+.
                No XMLHttpRequest fallback needed.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">📊</div>
              <h3>Real Progress Events</h3>
              <p>
                Emits standard HttpUploadProgressEvent and
                HttpDownloadProgressEvent as data streams.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">🔧</div>
              <h3>Drop-in Replacement</h3>
              <p>
                Just add withFetchProgress() to your providers. No changes to
                your existing HttpClient code.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">⚡</div>
              <h3>Configurable</h3>
              <p>
                Customize chunk size, credentials, and choose which progress
                events to track.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">📦</div>
              <h3>Tiny Bundle</h3>
              <p>
                Minimal footprint with zero external dependencies beyond Angular
                and RxJS.
              </p>
            </div>

            <div class="feature-card">
              <div class="feature-icon">🔒</div>
              <h3>TypeScript First</h3>
              <p>
                Full type definitions included. Enjoy complete IntelliSense
                support in your IDE.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <p>
          MIT License © 2025 Pegasus Heavy Industries
        </p>
        <p class="footer-links">
          <a
            href="https://github.com/pegasusheavy/ngx-http-fetch-tracking"
            target="_blank"
            >Source</a
          >
          •
          <a
            href="https://github.com/pegasusheavy/ngx-http-fetch-tracking/issues"
            target="_blank"
            >Issues</a
          >
          •
          <a
            href="https://www.npmjs.com/package/ngx-http-fetch-tracking"
            target="_blank"
            >npm</a
          >
        </p>
      </footer>
    </div>
  `,
  styles: [
    `
      .container {
        max-width: 900px;
        margin: 0 auto;
        padding: 2rem;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
      }

      header {
        text-align: center;
        margin-bottom: 3rem;
        padding-top: 1rem;
      }

      .logo {
        margin-bottom: 1rem;
      }

      h1 {
        font-size: 2.25rem;
        font-weight: 700;
        background: linear-gradient(135deg, #38bdf8 0%, #a78bfa 50%, #f472b6 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        margin-bottom: 0.5rem;
        letter-spacing: -0.02em;
      }

      .subtitle {
        color: #94a3b8;
        font-size: 1.05rem;
        margin-bottom: 1.25rem;
      }

      .badges {
        display: flex;
        gap: 0.75rem;
        justify-content: center;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 1rem;
        background: rgba(30, 41, 59, 0.8);
        border: 1px solid #334155;
        border-radius: 8px;
        color: #e2e8f0;
        text-decoration: none;
        font-size: 0.875rem;
        font-weight: 500;
        transition: all 0.2s;
      }

      .badge:hover {
        border-color: #475569;
        background: rgba(51, 65, 85, 0.8);
        transform: translateY(-1px);
      }

      .badge.npm:hover {
        border-color: #cb3837;
      }

      main {
        flex: 1;
      }

      section {
        margin-bottom: 3rem;
      }

      h2 {
        font-size: 1.35rem;
        font-weight: 600;
        margin-bottom: 0.75rem;
        color: #f1f5f9;
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }

      .section-icon {
        font-size: 1.25rem;
      }

      .section-desc {
        color: #94a3b8;
        margin-bottom: 1.5rem;
      }

      .upload-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 1.5rem;
        align-items: flex-end;
        margin-bottom: 1.5rem;
      }

      .size-selector {
        flex: 1;
        min-width: 200px;
      }

      .size-selector label {
        display: block;
        font-size: 0.8rem;
        font-weight: 500;
        color: #94a3b8;
        margin-bottom: 0.5rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      .size-buttons {
        display: flex;
        gap: 0.5rem;
        flex-wrap: wrap;
      }

      .size-btn {
        padding: 0.5rem 1rem;
        background: rgba(30, 41, 59, 0.6);
        border: 1px solid #334155;
        border-radius: 6px;
        color: #94a3b8;
        font-size: 0.875rem;
        cursor: pointer;
        transition: all 0.2s;
      }

      .size-btn:hover {
        border-color: #475569;
        color: #e2e8f0;
      }

      .size-btn.active {
        background: linear-gradient(135deg, rgba(56, 189, 248, 0.15), rgba(167, 139, 250, 0.15));
        border-color: #38bdf8;
        color: #38bdf8;
      }

      .upload-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.75rem 1.5rem;
        background: linear-gradient(135deg, #38bdf8 0%, #818cf8 100%);
        border: none;
        border-radius: 10px;
        color: white;
        font-size: 0.95rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
        box-shadow: 0 4px 15px rgba(56, 189, 248, 0.3);
      }

      .upload-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(56, 189, 248, 0.4);
      }

      .upload-btn:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }

      .spinner {
        width: 16px;
        height: 16px;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-top-color: white;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      .uploads-list {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .upload-card {
        background: rgba(30, 41, 59, 0.6);
        border: 1px solid #334155;
        border-radius: 12px;
        padding: 1.25rem;
        transition: all 0.3s;
      }

      .upload-card.success {
        border-color: rgba(34, 197, 94, 0.4);
        background: rgba(34, 197, 94, 0.05);
      }

      .upload-card.error {
        border-color: rgba(239, 68, 68, 0.4);
        background: rgba(239, 68, 68, 0.05);
      }

      .upload-header {
        display: flex;
        align-items: center;
        gap: 1rem;
        margin-bottom: 0.75rem;
      }

      .file-icon {
        position: relative;
        color: #64748b;
      }

      .uploading .file-icon {
        color: #38bdf8;
      }

      .success .file-icon {
        color: #22c55e;
      }

      .error .file-icon {
        color: #ef4444;
      }

      .pulse-ring {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 40px;
        height: 40px;
        border: 2px solid #38bdf8;
        border-radius: 50%;
        animation: pulse 1.5s ease-out infinite;
      }

      @keyframes pulse {
        0% {
          transform: translate(-50%, -50%) scale(0.8);
          opacity: 1;
        }
        100% {
          transform: translate(-50%, -50%) scale(1.5);
          opacity: 0;
        }
      }

      .upload-info {
        flex: 1;
        min-width: 0;
      }

      .file-name {
        display: block;
        font-weight: 500;
        color: #f1f5f9;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .file-meta {
        font-size: 0.8rem;
        color: #64748b;
      }

      .status-indicator {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .status-indicator.success {
        background: rgba(34, 197, 94, 0.2);
        color: #22c55e;
      }

      .status-indicator.error {
        background: rgba(239, 68, 68, 0.2);
        color: #ef4444;
      }

      .progress-section {
        display: flex;
        align-items: center;
        gap: 1rem;
        margin-bottom: 0.75rem;
      }

      .progress-bar {
        flex: 1;
        height: 6px;
        background: #1e293b;
        border-radius: 3px;
        overflow: visible;
        position: relative;
      }

      .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #38bdf8 0%, #a78bfa 100%);
        border-radius: 3px;
        transition: width 0.15s ease;
      }

      .progress-glow {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 20px;
        height: 20px;
        background: radial-gradient(circle, rgba(56, 189, 248, 0.6) 0%, transparent 70%);
        pointer-events: none;
        margin-left: -10px;
      }

      .progress-percent {
        font-size: 0.875rem;
        font-weight: 600;
        color: #38bdf8;
        min-width: 45px;
        text-align: right;
      }

      .upload-message {
        font-size: 0.8rem;
        color: #64748b;
        margin: 0;
      }

      .empty-state {
        text-align: center;
        padding: 3rem 2rem;
        color: #475569;
      }

      .empty-state svg {
        margin-bottom: 1rem;
        opacity: 0.5;
      }

      .empty-state p {
        color: #64748b;
      }

      .code-section h2 {
        margin-bottom: 1rem;
      }

      .install-cmd {
        display: flex;
        align-items: center;
        background: #0f172a;
        border: 1px solid #1e293b;
        border-radius: 8px;
        padding: 0.75rem 1rem;
        margin-bottom: 1rem;
        font-family: 'JetBrains Mono', 'Fira Code', monospace;
      }

      .install-cmd code {
        flex: 1;
        color: #22c55e;
        font-size: 0.9rem;
      }

      .copy-btn {
        background: transparent;
        border: none;
        color: #64748b;
        cursor: pointer;
        padding: 0.25rem;
        border-radius: 4px;
        transition: all 0.2s;
      }

      .copy-btn:hover {
        color: #94a3b8;
        background: rgba(148, 163, 184, 0.1);
      }

      .code-tabs {
        display: flex;
        gap: 0.25rem;
        margin-bottom: 0;
      }

      .tab {
        padding: 0.5rem 1rem;
        background: transparent;
        border: 1px solid transparent;
        border-bottom: none;
        border-radius: 8px 8px 0 0;
        color: #64748b;
        font-size: 0.8rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
      }

      .tab:hover {
        color: #94a3b8;
      }

      .tab.active {
        background: #0f172a;
        border-color: #1e293b;
        color: #38bdf8;
      }

      .code-block {
        background: #0f172a;
        border: 1px solid #1e293b;
        border-radius: 0 12px 12px 12px;
        padding: 1.25rem;
        overflow-x: auto;
      }

      .code-block pre {
        margin: 0;
      }

      .code-block code {
        font-family: 'JetBrains Mono', 'Fira Code', monospace;
        font-size: 0.8rem;
        color: #e2e8f0;
        line-height: 1.6;
      }

      .features-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 1rem;
      }

      .feature-card {
        background: rgba(30, 41, 59, 0.4);
        border: 1px solid #334155;
        border-radius: 12px;
        padding: 1.5rem;
        transition: all 0.3s;
      }

      .feature-card:hover {
        border-color: #475569;
        transform: translateY(-4px);
        background: rgba(30, 41, 59, 0.6);
      }

      .feature-icon {
        font-size: 2rem;
        margin-bottom: 0.75rem;
      }

      .feature-card h3 {
        font-size: 1rem;
        font-weight: 600;
        color: #f1f5f9;
        margin-bottom: 0.5rem;
      }

      .feature-card p {
        font-size: 0.875rem;
        color: #94a3b8;
        line-height: 1.5;
        margin: 0;
      }

      footer {
        text-align: center;
        padding-top: 2rem;
        margin-top: 2rem;
        border-top: 1px solid #1e293b;
      }

      footer p {
        color: #64748b;
        font-size: 0.875rem;
        margin-bottom: 0.5rem;
      }

      .footer-links a {
        color: #94a3b8;
        text-decoration: none;
        transition: color 0.2s;
      }

      .footer-links a:hover {
        color: #38bdf8;
      }

      @media (max-width: 640px) {
        .container {
          padding: 1rem;
        }

        h1 {
          font-size: 1.75rem;
        }

        .upload-controls {
          flex-direction: column;
          align-items: stretch;
        }

        .upload-btn {
          width: 100%;
          justify-content: center;
        }
      }
    `,
  ],
})
export class AppComponent {
  private http: HttpClient;

  uploads = signal<UploadState[]>([]);
  selectedSize = signal(1024 * 1024); // 1MB default
  isUploading = signal(false);
  activeTab = signal<'config' | 'component'>('config');

  dataSizes = [
    { label: '100 KB', value: 100 * 1024 },
    { label: '500 KB', value: 500 * 1024 },
    { label: '1 MB', value: 1024 * 1024 },
    { label: '5 MB', value: 5 * 1024 * 1024 },
    { label: '10 MB', value: 10 * 1024 * 1024 },
  ];

  configCode = `// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { withFetchProgress } from 'ngx-http-fetch-tracking';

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

    // Generate random binary data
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

    // Upload to httpbin.org which echoes back the request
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

            // Calculate speed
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
