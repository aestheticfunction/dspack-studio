#!/usr/bin/env bash
# seal.sh: writes the evidence's own SHA256SUMS (paths relative to it, itself excluded), then commits nothing
cd /home/user/dspack-studio/docs/repositioning/d1-publication/functional/confirmation-foundation-evidence
rm -f SHA256SUMS; find . -type f ! -name SHA256SUMS | sed 's#^\./##' | LC_ALL=C sort | tr '\n' '\0' | xargs -0 sha256sum > SHA256SUMS; wc -l < SHA256SUMS; sha256sum -c --quiet SHA256SUMS && echo "all OK"
