# A6a, S1: the default artifact, the reviewed candidate's (3195e62, rebuilt here) against the corrected one

## Rebuild of 3195e62 against the record made at the time (../../isolation/default-artifact-candidate.sha256)
    1c1,3
    < fdb45bce1ad0f80da4568bc5606c378922f740c9c28deab49a2bf48b9da95312  ./404.html
    ---
    > 1e667dc68a607abdd4b8468ad6b0e49d725c55cd76512bfbb22d1edff3facc66  ./404.html
    > c7461ae2724eba692e1ce6131bc258a72b9ac57345fc65e5a83aaf7bde55874a  ./_next/static/1KeX2oGLg821aKLkjA1F9/_buildManifest.js
    > 678f6ce2cb80b1fe72fc67e7412be6e2ab6ada083111b64f7c40d35e3cba5e00  ./_next/static/1KeX2oGLg821aKLkjA1F9/_ssgManifest.js
    27,30c29,30
    < c7461ae2724eba692e1ce6131bc258a72b9ac57345fc65e5a83aaf7bde55874a  ./_next/static/vTJnvcYZ8DSYonojQ05fk/_buildManifest.js
    < 678f6ce2cb80b1fe72fc67e7412be6e2ab6ada083111b64f7c40d35e3cba5e00  ./_next/static/vTJnvcYZ8DSYonojQ05fk/_ssgManifest.js
    < fac592fb5ebf3d87e90db3c563e43ba47691047b0515b0ee82efea56996e6e58  ./index.html
    < 8640bd0ab1d9323bd15f8d4634021be3867fad8b7fc82fc49367ca925a25ace8  ./index.txt
    ---
    > f7af70f8825c3f01509e4ab57fbde675665c92004db144d881bc266a297cbf4d  ./index.html
    > ebe94d53fbb57bebdd995cc50bb8a19db43832de06158579941449b795238054  ./index.txt

Every chunk is byte-identical to the recorded candidate artifact; only the build-id folder and the three pages that name it differ.

## Files, 3195e62 rebuild -> corrected

Both 30 files. Changed:
    5c5
    < ./_next/static/chunks/414.8068f9662df289e1.js
    ---
    > ./_next/static/chunks/414.d6a2a8d6f591cf58.js
    19c19
    < ./_next/static/chunks/webpack-68a7400203d7724b.js
    ---
    > ./_next/static/chunks/webpack-b009adc2ee9eca3e.js

- _next/static/chunks/414.*.js: the code changed (below), 693332 -> 693442 bytes.
- webpack-*.js: the chunk-name map only:
    ADDED:
       1 "d6a2a8d6f591cf58"
    REMOVED:
       1 "8068f9662df289e1"
- 404.html: identical once the per-build identifiers and the two chunk names are masked
- index.html: identical once the per-build identifiers and the two chunk names are masked
- index.txt: identical once the per-build identifiers and the two chunk names are masked
- _buildManifest.js and _ssgManifest.js: byte-identical, in a folder named for the new build id.

## String literals of chunk 414 (strings.py, as in A6a's own comparison)

    ADDED:
       1 '/g))a.add(t[1]);return[...a]}(e),calls:t}:n))},S={path:D,prompt:p?e.goal:s.restated,intent:f,modelRef:e.modelRef,...nz?{provider:nz}:{},...p?{conversation:[{role:"user",content:p.prompt},{role:"
    REMOVED:
       1 '/g))a.add(t[1]);return[...a]}(e),calls:t}:n))},S={path:D,prompt:p?e.goal:s.restated,intent:f,modelRef:e.modelRef,...nL?{provider:nL}:{},...p?{conversation:[{role:"user",content:p.prompt},{role:"

No string literal is added or removed. The one pair above is the tokenizer reading across a regular expression; inside it a minified local name changed (nL -> nz).

## Property names of chunk 414

    added:   {'current': 2, 'importDisclosure': 5, 'useRef': 1, 'useState': 1}
    removed: {'includes': 1, 'notice': 2}
    P4 sentence occurrences: 1 -> 1

Added: the counter, `importDisclosure` (the context's key, and the step's four reads of it: the value it starts with, the comparison, the record of the value acted on, the dependency), with the React hooks the counter and the step use (`useState`, `useRef`, `.current`). Removed: the step's reading of the notice's text (`notice`, `includes`). The P4 sentence is carried once, as before.
