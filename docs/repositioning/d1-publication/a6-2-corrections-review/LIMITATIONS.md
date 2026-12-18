# Limitations of this review

1. **Scope.** This is a targeted review of the SF-1 and SF-2 corrections (22996f4 → 8f482f5). The architecture,
   the accepted decisions and the findings of the original review were not reopened.
2. **Browsers.** Safari and Firefox were not exercised. Chromium vectors were not rerun: `hash.ts` and every
   fixture are unchanged blobs since the previously reviewed candidate (`identity/preservation.txt`). The hash
   vectors and fixture hashes were recomputed with the independent Python serializer only.
3. **Browser suites rest on CI.** The web, smoke, product, agent-mode, experimental, local-only and real-agent
   suites, the protocol baseline and the S3 validators were read from the logs of runs 49813653026 and
   49823270219. They were not rerun locally. Unit suites, typecheck, the eight A6.2 files, failing-first and the
   builds were run locally.
4. **Hosted-AI-off** was skipped on both pull-request runs. It did not pass.
5. **Production** was read from the hosting provider's API (deployment and versions), not by loading the site.
6. **Preview uploads from review pushes.** Pushing the original review branch caused the repository's build
   integration to upload a preview version (677, alias of the review branch). It was not deployed. Pushing this
   review will very likely do the same. Neither changes what production serves.
7. **Artifact variance.** The first candidate build's local-only webpack runtime differed from main's by
   exchanged single-letter local names. Three rebuilds of the candidate gave main's form exactly
   (`scope/artifact-comparison.txt`, addendum). This is the build-to-build variance recorded as inherited I-5 in
   the original review, not reopened here.
8. **The corpus is finite.** "No saver-written definition is refused" holds for the reviewer's worlds, the
   committed fixtures and the candidate's tests. It is supported in general by the saver travelling the existing
   record reader's own reading (probe q1 part E), but that is an argument, not an exhaustive proof.
9. **Stored records altered by hand.** Where browser storage was altered by hand into a form the existing record
   reader normalizes, the saver travels the reader's reading and says nothing. This is inherited behavior outside
   the correction and was characterized only (q1 part E).
10. **A label in the original review.** Rerunning the original probe 6 shows the committed
    `a6-2-review/probes/output/p6a-release-history.txt` carries a row label ("twenty-build lineage") that the
    committed probe no longer prints ("…over sixteen digests"). The values are identical. The original review is
    preserved byte for byte and was not corrected.
11. **The earlier 179-skip harness attempt** remains prose only, as stated in the original review.
12. **Mutations** were bounded to five against the changed comparison. The earlier campaign was not repeated.
