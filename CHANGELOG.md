# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1] - 2025-12-13

### Fixed

- Build errors caused by improper type-only exports in library index
- Separated type exports using `export type` syntax for better tree-shaking
- Resolved esbuild module resolution issues with TypeScript interfaces and types

### Added

- Comprehensive README.md with installation instructions and usage examples
- API documentation with all available configuration options
- Complete working examples for upload and download progress tracking
- Browser compatibility matrix
- `.npmignore` file to exclude development files from published package
- `publishConfig` setting for scoped package publication

### Changed

- Improved package configuration for npm publishing
- Enhanced TypeScript module exports for better bundler compatibility

## [0.1.0] - 2025-01-13

### Added

- **Core Library**
  - `FetchProgressBackend` - Custom HttpBackend for Fetch API with progress tracking
  - `createProgressStream` - Wrap request bodies in ReadableStream for upload progress
  - `wrapStreamWithProgress` - Track progress on existing streams
  - `getBodySize` - Calculate body size for various BodyInit types
  - `withFetchProgress()` - Angular environment provider function
  - `provideFetchProgressBackend()` - Standalone provider for NgModule usage

- **Features**
  - Upload progress tracking via `HttpUploadProgressEvent`
  - Download progress tracking via `HttpDownloadProgressEvent`
  - Configurable chunk size for progress granularity
  - Support for all body types: string, Blob, FormData, ArrayBuffer, URLSearchParams, ReadableStream
  - TypeScript types and full IntelliSense support

- **Configuration Options**
  - `uploadChunkSize` - Control progress event frequency (default: 64KB)
  - `trackUploadProgress` - Enable/disable upload tracking (default: true)
  - `trackDownloadProgress` - Enable/disable download tracking (default: true)
  - `credentials` - Request credentials mode (default: 'same-origin')

- **Testing**
  - Comprehensive unit tests with ~94% code coverage
  - Tests for stream utilities, backend, and providers

- **Documentation**
  - Example Angular application with live demo
  - GitHub Pages deployment at https://pegasusheavy.github.io/ngx-http-fetch-tracking/
  - Tailwind CSS v4 styled demo with Font Awesome icons

- **Developer Experience**
  - Husky Git hooks (pre-commit, pre-push, commit-msg)
  - Commitlint for conventional commit messages
  - Prettier for code formatting
  - lint-staged for pre-commit formatting
  - GitHub Actions CI/CD workflows

### Technical Details

- Angular 17+ compatible (uses standalone APIs)
- Zero runtime dependencies beyond Angular and RxJS
- ESM and CJS builds via tsup
- Full TypeScript declarations

[0.1.1]: https://github.com/pegasusheavy/ngx-http-fetch-tracking/releases/tag/v0.1.1
[0.1.0]: https://github.com/pegasusheavy/ngx-http-fetch-tracking/releases/tag/v0.1.0
