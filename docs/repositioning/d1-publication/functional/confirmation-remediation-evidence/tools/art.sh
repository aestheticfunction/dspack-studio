#!/usr/bin/env bash
# art.sh <name> [out|out-experimental|out-local] [checkout]: a built artifact copied aside, to be served while others are built
S=/tmp/claude-0/s/651311929823/scratchpad; rm -rf "$S/serve/apps/composer/${1:?}"; cp -r "${3:-/home/user/dspack-studio}/apps/composer/${2:-out-experimental}" "$S/serve/apps/composer/$1"
