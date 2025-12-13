# ngx-http-fetch-tracking Demo

This is the demo application for `@pegasusheavy/ngx-http-fetch-tracking`, deployed to GitHub Pages.

**Live Demo:** https://pegasusheavy.github.io/ngx-http-fetch-tracking/

## Features Demonstrated

- **Random Data Upload**: Generate and upload random binary data of various sizes
- **Real-time Progress**: Watch the progress bar and speed indicator as data streams
- **Multiple Uploads**: Queue multiple uploads and track each independently
- **Integration Examples**: See the exact code needed to integrate the library

## Running Locally

```bash
# From the repository root
pnpm install
pnpm build

# Then run the example
cd example
pnpm install
pnpm start
```

Open http://localhost:4200 in your browser.

## Building for Production

```bash
cd example
pnpm build
```

The built files will be in `dist/example/browser/`.

## Deployment

This demo is automatically deployed to GitHub Pages when changes are pushed to the `main` branch. See `.github/workflows/gh-pages.yml` for the deployment configuration.
