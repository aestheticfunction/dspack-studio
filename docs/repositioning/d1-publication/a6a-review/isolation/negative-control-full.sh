#!/bin/bash
# A6a review: is every one of the scan's markers effective? Scratch only: a file is added to the candidate's built
# default artifact in a scratch worktree and removed; the artifact is swapped for the experimental one and swapped
# back. The scan script itself (apps/composer/scripts/check-default-artifact.mjs) is run unmodified; its marker set is
# read by a scratch copy that only prints it and is deleted afterwards.
SP=${SP:?set SP to the scratch folder that holds the candidate worktree (cand)}
cd $SP/cand/apps/composer
digest() { (cd $1 && find . -type f | sort | xargs sha256sum | sha256sum | cut -c1-16); }
date -u
echo "default artifact before: $(find out -type f | wc -l) files, digest $(digest out)"
# 1. The marker set, as the script builds it.
sed 's|^const files = \[\];|console.log("MARKERS " + JSON.stringify([...markers])); process.exit(0);\nconst files = [];|' scripts/check-default-artifact.mjs > scripts/zz-review-print-markers.mjs
node scripts/zz-review-print-markers.mjs | sed -n 's/^MARKERS //p' > $SP/markers.json
rm -f scripts/zz-review-print-markers.mjs
N=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).length)' $SP/markers.json)
echo "markers in the set: $N"
# 2. Every marker written into one scratch file in the artifact; the unmodified scan must name each.
node -e 'const m=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); require("fs").writeFileSync("out/zz-review-negative-control.js", m.join("\n"))' $SP/markers.json   # written raw, one a line: a quoted marker must stay as it is
node scripts/check-default-artifact.mjs > $SP/nc-all.txt 2>&1; echo "scan with every marker injected: exit $?"
rm -f out/zz-review-negative-control.js
node -e '
const fs=require("fs"); const m=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); const t=fs.readFileSync(process.argv[2],"utf8").split("\n");
const named=new Set(t.filter(l=>l.includes("zz-review-negative-control.js contains ")).map(l=>l.split(" contains ")[1]));
const missed=m.filter(x=>!named.has(x));
console.log("markers named by the scan: "+m.filter(x=>named.has(x)).length+" of "+m.length+"; not named: "+JSON.stringify(missed));
console.log("offender lines about any other file: "+t.filter(l=>l.includes(" contains ")&&!l.includes("zz-review-negative-control.js")).length);' $SP/markers.json $SP/nc-all.txt
echo "after removing the scratch file: $(find out -type f | wc -l) files, digest $(digest out)"
# 3. The experimental artifact in the default artifact's place: what the scan would say if experimental code shipped.
mv out out.review-keep && cp -r out-experimental out
node scripts/check-default-artifact.mjs > $SP/nc-experimental.txt 2>&1; echo "scan of the experimental artifact in out/: exit $?"
rm -rf out && mv out.review-keep out
node -e '
const fs=require("fs"); const m=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); const t=fs.readFileSync(process.argv[2],"utf8").split("\n").filter(l=>l.includes(" contains "));
const found=new Set(t.map(l=>l.split(" contains ")[1]));
console.log("offender lines: "+t.length+"; distinct markers the experimental artifact carries: "+m.filter(x=>found.has(x)).length+" of "+m.length);
console.log("markers the experimental artifact does not carry (covered by step 2 only): "+JSON.stringify(m.filter(x=>!found.has(x))));' $SP/markers.json $SP/nc-experimental.txt
echo "default artifact restored: $(find out -type f | wc -l) files, digest $(digest out)"
node scripts/check-default-artifact.mjs; echo "  exit $?"
git -C $SP/cand status --short | grep -v "zz-a6a-review" | sed 's/^/  worktree: /'
