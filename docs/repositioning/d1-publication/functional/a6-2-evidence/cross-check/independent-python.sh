#!/usr/bin/env bash
# A6.2: the architecture's independent Python implementation of the published
# serialization (a6-2-architecture-evidence/vectors/verify.py, unedited) run over
# the 17 vectors, the implementation's four committed section fixtures and the
# architecture's two complete files. verify.py reads a file's "compositions" member,
# so each committed section is wrapped as {"compositions": <section bytes>} in a
# temporary directory first; the section bytes are not altered.
# Run from the repository root: bash docs/.../a6-2-evidence/cross-check/independent-python.sh
set -euo pipefail
E=docs/repositioning/d1-publication/functional/a6-2-architecture-evidence
F=apps/composer/experimental/portability/fixtures
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
for n in astryx shadcn shadcn-pre-f2 empty-bound; do
  { printf '{"compositions":'; cat "$F/$n.compositions-section.json"; printf '}'; } > "$T/$n.section-wrapped.json"
done
python3 --version
python3 -I "$E/vectors/verify.py" "$E/vectors/portable-hash-vectors.json" \
  "$T/astryx.section-wrapped.json" "$T/shadcn.section-wrapped.json" \
  "$T/shadcn-pre-f2.section-wrapped.json" "$T/empty-bound.section-wrapped.json" \
  "$E/fixtures/astryx.composerproject.json" "$E/fixtures/shadcn.composerproject.json"
