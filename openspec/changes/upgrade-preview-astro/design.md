# Design

## Decisions

- **Keep the WebAssembly compiler `@astrojs/compiler`.** Astro 7 builds with a compiler written in Rust, whose browser build needs shared memory. That requires headers for cross-origin isolation, which GitHub Pages cannot send. The output of the current compiler runs on the Astro 7 runtime.
- **A chain of calls on a placeholder ends.** Astro 7 recognizes ready text only in objects, so it kept calling the placeholder function and its results. After a fixed number of calls without arguments, the result is an object that Astro writes as empty text.

- **Follow Astro 7 where components can see it.** `Astro.logger` and `Astro.cache` exist and do nothing, and white space is compressed with `compact: 'jsx'`.

## Limits

- The preview and the published Site use different compilers, so small details can differ.
- White space is compressed as Astro 7 does by default. A Site built with an earlier Astro, or with another `compressHTML`, can differ.
- A missing function called more than about 20 times in a chain without arguments stops the preview.
