# Favicon source images

1024×1024 source images (Gemini-generated) used as favicon/logo design candidates.
Some are not yet in use and are kept here for later reference.

The favicon actually shipped with the app lives in `src/favicon/`
(`favicon-16.png`, `favicon-32.png`); `build.mjs` copies those into `dist/favicon`.

To pick a new candidate: downscale it to 16×16 and 32×32 PNGs
(e.g. `convert candidate.jpeg -resize 32x32 src/favicon/favicon-32.png`) and replace the files in `src/favicon/`.