# ngx-http-fetch-tracking Example

This is an example Angular application demonstrating the `ngx-http-fetch-tracking` library.

## Prerequisites

Make sure you've built the main library first:

```bash
# From the root directory
pnpm install
pnpm build
```

## Running the Example

```bash
cd example
pnpm install
pnpm start
```

Then open http://localhost:4200 in your browser.

## What's Demonstrated

- **File Upload with Progress**: Drag & drop or select a file to upload
- **Real-time Progress Tracking**: Watch the progress bar update as bytes are streamed
- **Integration Pattern**: See how to configure `withFetchProgress()` with Angular's `provideHttpClient()`

## Key Files

- `src/app/app.config.ts` - Shows how to configure the providers
- `src/app/app.component.ts` - Demonstrates using HttpClient with progress events

