#!/usr/bin/env bash
cd /home/user/dspack-studio/docs/repositioning/d1-publication/functional/confirmation-synchronization-evidence
rm -f SHA256SUMS; find . -type f ! -path ./SHA256SUMS | sed 's#^\./##' | LC_ALL=C sort | tr '\n' '\0' | xargs -0 sha256sum > SHA256SUMS; wc -l < SHA256SUMS; sha256sum -c --quiet SHA256SUMS && echo "all OK"
