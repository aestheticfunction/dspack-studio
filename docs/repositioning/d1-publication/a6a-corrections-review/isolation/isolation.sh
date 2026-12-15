#!/bin/bash
# A6a, S1 targeted review: the default artifact of the previously reviewed candidate (3195e62, the clean build made
# for the original review) against the revised candidate's (88f686e, built here), and the isolation checks.
# Scratch only: the marker control adds a file to the revised artifact in the scratch worktree and removes it, and
# swaps the artifact for the experimental one and back. The scan script is run unmodified.
SP=${SP:?set SP to the scratch folder (new = worktree at 88f686e; art-cand = clean builds of 3195e62; art-new = clean copies of 88f686e builds)}
HERE=$(cd $(dirname $0) && pwd); ORIG=$HERE/../../a6a-review/isolation
P=3195e62f5a4ccbb76986e812800407579756cca3; C=88f686e9fb2671806a1230b793448ee8de67fa46; M=4e634939c8ece0b92caf88f51d32eb8d93fca369
OLD=$SP/art-cand/out; NEW=$SP/new/apps/composer/out
digest() { (cd $1 && find . -type f | sort | xargs sha256sum | sha256sum | cut -c1-16); }
cd $SP/new
date -u
echo "worktree HEAD $(git rev-parse HEAD); source differs from 88f686e: $(git diff --name-only | wc -l) files"
echo "== 1. The default artifact: 3195e62's against 88f686e's =="
echo "3195e62 out: $(find $OLD -type f | wc -l) files, digest $(digest $OLD) (the original review recorded a2e73b91d10d40da)"
echo "88f686e out: $(find $NEW -type f | wc -l) files, digest $(digest $NEW); the clean copy kept beside it: $(digest $SP/art-new/out)"
norm() { sed -E 's/[.-][0-9a-f]{16}\.(js|css)/.<hash>.\1/; s#_next/static/[A-Za-z0-9_-]{21}/#_next/static/<buildId>/#'; }
(cd $OLD && find . -type f | sort) > $SP/files-old.txt; (cd $NEW && find . -type f | sort) > $SP/files-new.txt
echo "file names equal after normalizing content hashes and the build id: $(diff <(norm < $SP/files-old.txt | sort) <(norm < $SP/files-new.txt | sort) > /dev/null && echo yes || echo NO)"
echo "files byte-identical under the same name: $(comm -12 $SP/files-old.txt $SP/files-new.txt | while read f; do cmp -s $OLD/$f $NEW/$f && echo same; done | wc -l) of $(comm -12 $SP/files-old.txt $SP/files-new.txt | wc -l) same-named"
echo "same-named files that differ:"; comm -12 $SP/files-old.txt $SP/files-new.txt | while read f; do cmp -s $OLD/$f $NEW/$f || echo "  $f ($(stat -c %s $OLD/$f) -> $(stat -c %s $NEW/$f) bytes)"; done
echo "names only in 3195e62's:"; comm -23 $SP/files-old.txt $SP/files-new.txt | while read f; do echo "  $f ($(stat -c %s $OLD/$f) bytes)"; done
echo "names only in 88f686e's:"; comm -13 $SP/files-old.txt $SP/files-new.txt | while read f; do echo "  $f ($(stat -c %s $NEW/$f) bytes)"; done
echo "the three pages, with build id and chunk hashes masked:"
mask() { sed -E 's/[A-Za-z0-9_-]{21}/<id>/g; s/[0-9a-f]{16}/<hash>/g' "$1"; }
for f in 404.html index.html index.txt; do echo "  $f: $(diff <(mask $OLD/$f) <(mask $NEW/$f) > /dev/null && echo identical || echo "DIFFERS ($(diff <(mask $OLD/$f | tr '<>' '\n\n') <(mask $NEW/$f | tr '<>' '\n\n') | grep -c '^[<>]') lines)")"; done
echo "string literals (the original review's artifact-strings.mjs, unchanged; its labels 'main' and 'candidate' here mean 3195e62 and 88f686e):"
node $ORIG/artifact-strings.mjs $OLD $NEW | sed 's/^/  /'
echo "property names (.name and name: in the JavaScript), counted over the whole artifact:"
node -e '
const fs=require("fs"),path=require("path");
const walk=d=>fs.readdirSync(d).flatMap(n=>{const p=path.join(d,n);return fs.statSync(p).isDirectory()?walk(p):[p]});
const count=d=>{const m=new Map();for(const f of walk(d).filter(p=>p.endsWith(".js"))){const s=fs.readFileSync(f,"utf8");for(const x of s.matchAll(/\.([A-Za-z_$][A-Za-z0-9_$]{2,})\b|[{,]([A-Za-z_$][A-Za-z0-9_$]{2,}):/g)){const k=x[1]??x[2];m.set(k,(m.get(k)??0)+1)}}return m};
const A=count(process.argv[1]),B=count(process.argv[2]);const keys=[...new Set([...A.keys(),...B.keys()])].filter(k=>(A.get(k)??0)!==(B.get(k)??0)).sort();
for(const k of keys)console.log("  "+k+": "+(A.get(k)??0)+" -> "+(B.get(k)??0));
console.log("  (names whose count differs: "+keys.length+")");' $OLD $NEW
echo "the compiled step in each artifact (the text around scrollIntoView with block nearest):"
for d in $OLD $NEW; do f=$(grep -rl 'block:"nearest"' $d | head -1); echo "  $(basename $f): $(grep -o '.\{330\}scrollIntoView({block:"nearest"}).\{60\}' $f | head -1)"; done

echo; echo "== 2. The marker scan on the revised artifact =="
echo "scan script changed 3195e62..88f686e: $(git diff --name-only $P $C -- apps/composer/scripts | wc -l) files; sha256 main=$(git show $M:apps/composer/scripts/check-default-artifact.mjs | sha256sum | cut -c1-16) revised=$(sha256sum apps/composer/scripts/check-default-artifact.mjs | cut -c1-16)"
cd apps/composer
node scripts/check-default-artifact.mjs; echo "  exit $?"
sed 's|^const files = \[\];|console.log("MARKERS " + JSON.stringify([...markers])); process.exit(0);\nconst files = [];|' scripts/check-default-artifact.mjs > scripts/zz-review-print-markers.mjs
node scripts/zz-review-print-markers.mjs | sed -n 's/^MARKERS //p' > $SP/markers-new.json; rm -f scripts/zz-review-print-markers.mjs
echo "markers in the set: $(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).length)' $SP/markers-new.json); same set as at the original review: $(cmp -s $SP/markers.json $SP/markers-new.json && echo yes || echo NO)"
node -e 'const m=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); require("fs").writeFileSync("out/zz-review-negative-control.js", m.join("\n"))' $SP/markers-new.json
node scripts/check-default-artifact.mjs > $SP/nc-all-new.txt 2>&1; echo "scan with every marker written raw into one scratch file: exit $?"
rm -f out/zz-review-negative-control.js
node -e '
const fs=require("fs"); const m=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); const t=fs.readFileSync(process.argv[2],"utf8").split("\n");
const named=new Set(t.filter(l=>l.includes("zz-review-negative-control.js contains ")).map(l=>l.split(" contains ")[1]));
console.log("markers named by the scan: "+m.filter(x=>named.has(x)).length+" of "+m.length+"; not named: "+JSON.stringify(m.filter(x=>!named.has(x))));
console.log("offender lines about any other file: "+t.filter(l=>l.includes(" contains ")&&!l.includes("zz-review-negative-control.js")).length);' $SP/markers-new.json $SP/nc-all-new.txt
mv out out.review-keep && cp -r out-experimental out
node scripts/check-default-artifact.mjs > $SP/nc-experimental-new.txt 2>&1; echo "scan of the experimental artifact in out/: exit $?"
rm -rf out && mv out.review-keep out
node -e '
const fs=require("fs"); const m=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); const t=fs.readFileSync(process.argv[2],"utf8").split("\n").filter(l=>l.includes(" contains "));
const found=new Set(t.map(l=>l.split(" contains ")[1]));
console.log("offender lines: "+t.length+"; distinct markers the experimental artifact carries: "+m.filter(x=>found.has(x)).length+" of "+m.length);
console.log("markers it does not carry (shown effective by the step above): "+JSON.stringify(m.filter(x=>!found.has(x))));' $SP/markers-new.json $SP/nc-experimental-new.txt
echo "default artifact restored: $(find out -type f | wc -l) files, digest $(digest out)"
node scripts/check-default-artifact.mjs; echo "  exit $?"
cd $SP/new

echo; echo "== 3. What each artifact carries (files containing the string) =="
count() { grep -rlF -- "$2" $1 2>/dev/null | wc -l; }
printf '%-64s %9s %9s %9s %9s\n' "string" "3195e62" "default" "exper." "local"
for s in 'This file has compositions; this build does not keep them.' 'This version of Composer imported the project without them' 'The file you imported still has them' 'Export again to move it on' 'importDisclosure' 'notice-import-warning' 'notice-import-warning-dismiss' 'notice-import-warning-text' 'imported “' 'Dismiss: ' 'importWarning' 'dismissImportWarning' 'compositions-unavailable' 'composition-gallery' 'new-composition-open' 'sim-show' 'agents-view' 'composer.experimental.workspace.' '/runner/v1/' 'X-Composer-Runner' 'X-Runner-Instance' 'Local test authority (synthetic)' 'scrollIntoView' 'nearest'; do
  printf '%-64s %9s %9s %9s %9s\n' "$s" "$(count $OLD "$s")" "$(count apps/composer/out "$s")" "$(count apps/composer/out-experimental "$s")" "$(count apps/composer/out-local "$s")"
done

echo; echo "== 4. Experimental and local-only checks =="
node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -6; echo "  exit ${PIPESTATUS[0]}"
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -6; echo "  exit ${PIPESTATUS[0]}"
echo "artifact digests now: out $(digest apps/composer/out) out-experimental $(digest apps/composer/out-experimental) out-local $(digest apps/composer/out-local)"
echo "clean copies:         out $(digest $SP/art-new/out) out-experimental $(digest $SP/art-new/out-experimental) out-local $(digest $SP/art-new/out-local)"
echo "experimental artifact, 3195e62's against 88f686e's: $(find $SP/art-cand/out-experimental -type f | wc -l) and $(find apps/composer/out-experimental -type f | wc -l) files"
git status --short | grep -v "zz-a6a-\|out-prev\|out-experimental-prev" | sed 's/^/  worktree: /'
