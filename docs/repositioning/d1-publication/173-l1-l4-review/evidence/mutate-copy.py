import subprocess, sys, re, pathlib
W = pathlib.Path(sys.argv[1]); helper = pathlib.Path("e2e/tmp-r173/layer-order.ts")
good = (W / "helper-good.ts").read_text()
M = {
 "M1 no universal rule": ('st.textContent = `@layer ${order.join(", ")};\\n* {}`;', 'st.textContent = `@layer ${order.join(", ")};`;'),
 "M2 emulation unchecked": ('  if (emulated !== expected.emulated)\n', '  if (false)\n'),
 "M3 restoration unchecked": ('  if (restored !== expected.shipped)\n', '  if (false)\n'),
 "M4 unsettled values counted": ('const counted = keys.filter((k) => a[k] !== b[k] && a[k] === c[k]);', 'const counted = keys.filter((k) => a[k] !== b[k]);'),
 "M5 unnamed movers allowed": ('r.unsettled.filter((u) => !u.named || u.props', 'r.unsettled.filter((u) => u.props'),
 "M6 any property allowed": ('r.unsettled.filter((u) => !u.named || u.props.some((k) => !SIZE_ONLY.has(k) && !POSITION_ONLY.has(k)));', 'r.unsettled.filter((u) => !u.named);'),
 "M7 page change unchecked": ('  if (r.pageChange.added || r.pageChange.removed)\n', '  if (false)\n'),
 "R1 only removal unchecked": ('  if (r.pageChange.added || r.pageChange.removed)\n', '  if (r.pageChange.added)\n'),
 "R2 only addition unchecked": ('  if (r.pageChange.added || r.pageChange.removed)\n', '  if (r.pageChange.removed)\n'),
}
out = []
for name, (a, b) in M.items():
    assert good.count(a) == 1, name
    helper.write_text(good.replace(a, b))
    r = subprocess.run(["pnpm","exec","playwright","test","--config","tmp-r173-smoke.config.ts","--project=mut","-g","L1|L2|L3|L4|adds or removes|P1|P2","--trace","off","--reporter","line"], capture_output=True, text=True, timeout=400)
    failed = re.findall(r"^\s+\d+\) \[mut\] › e2e/tmp-r173/controls.spec.ts:\d+:\d+ › (.*?)\s*$", r.stdout, re.M)
    summary = re.findall(r"^\s+(\d+ (?:passed|failed)).*$", r.stdout, re.M)
    out.append(f"## {name}\n  {', '.join(summary)}\n" + "".join(f"  caught by: {f}\n" for f in sorted(set(failed))))
    print(out[-1], flush=True)
helper.write_text(good)
(W / "mutations.txt").write_text("".join(out))
