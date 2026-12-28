#!/bin/bash
# Negative controls for the ported tests: the candidate's source, as in the repository's working tree, copied into the scratch worktree with one protection taken out; built there.
S=/tmp/claude-0/s/433716286638/scratchpad; R=/home/user/dspack-studio; W=$S/nc
[ -d $W ] || git -C $R worktree add --detach $W HEAD > /dev/null 2>&1
cd $W || exit 1
rm -rf apps/composer/experimental && cp -r $R/apps/composer/experimental apps/composer/experimental || exit 1
[ -d node_modules ] || pnpm install --frozen-lockfile > $S/out/nc-install.log 2>&1
python3 -I - "$1" <<'PY'
import sys
X="/tmp/claude-0/s/433716286638/scratchpad/nc/apps/composer/experimental"
C={
 "f":[(f"{X}/workspace/editors.tsx","    exampleReceipts.change(owner, (h) => [...h, gone]);\n    const at = live.findIndex((x) => x.id === s.id);","    const at = live.findIndex((x) => x.id === s.id);"),
      (f"{X}/workspace/editors.tsx","      const i = d.scenarios.findIndex((x) => x.id === s.id);\n      if (i < 0 || d.scenarios.length <= 1) throw new NotDone();","      const i = at;\n      if (i >= d.scenarios.length || d.scenarios.length <= 1) throw new NotDone();"),
      (f"{X}/workspace/editors.tsx","    change(gone.n, (r) => ({ ...r, item: got.kept }));\n    if (next) select(next);","    exampleReceipts.change(owner, (h) => [...h, { ...gone, item: got.kept }]);\n    if (next) select(next);")],
 "i":[(f"{X}/shell/project-chip.tsx","    if (projectId) exampleReceipts.within(`project:${projectId}`);","    void exampleReceipts;")],
}
for f,a,b in C[sys.argv[1]]:
    s=open(f).read(); assert s.count(a)==1,(f,s.count(a),a[:60]); open(f,"w").write(s.replace(a,b))
PY
[ $? = 0 ] || exit 1
diff -r $R/apps/composer/experimental apps/composer/experimental > $S/out/nc-$1.diff
cd apps/composer && rm -rf .next out-experimental && pnpm run build:experimental > $S/out/nc-$1-build.log 2>&1; echo "build $?"
rm -rf out-x-$1; cp -r out-experimental out-x-$1
