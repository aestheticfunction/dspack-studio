"""The mutation controls of section 9: each mutation disables one safeguard of compareWithOrder, the eight
controls run, and the helper is restored. Run from the repository root with one argument, a scratch folder holding
v5r/helper-after.ts, a copy of e2e/support/layer-order.ts as committed. Writes v5r/mutations.txt there."""
import subprocess, sys, shutil, re, pathlib
S = pathlib.Path(sys.argv[1]); helper = pathlib.Path("e2e/support/layer-order.ts")
good = (S / "v5r/helper-after.ts").read_text()
M = {
 "M1 L1: no universal rule": ('st.textContent = `@layer ${order.join(", ")};\\n* {}`;', 'st.textContent = `@layer ${order.join(", ")};`;'),
 "M2 L2: emulation unchecked": ('  if (emulated !== expected.emulated)\n', '  if (false)\n'),
 "M3 L2: restoration unchecked": ('  if (restored !== expected.shipped)\n', '  if (false)\n'),
 "M4 L3: unsettled values counted": ('const counted = keys.filter((k) => a[k] !== b[k] && a[k] === c[k]);', 'const counted = keys.filter((k) => a[k] !== b[k]);'),
 "M5 L3: unnamed movers allowed": ('r.unsettled.filter((u) => !u.named || u.props', 'r.unsettled.filter((u) => u.props'),
 "M6 L3: any property allowed": ('r.unsettled.filter((u) => !u.named || u.props.some((k) => !SIZE_ONLY.has(k) && !POSITION_ONLY.has(k)));', 'r.unsettled.filter((u) => !u.named);'),
 "M7 page change unchecked": ('  if (r.pageChange.added || r.pageChange.removed)\n', '  if (false)\n'),
}
out = []
try:
  for name, (a, b) in M.items():
    assert good.count(a) == 1, name
    helper.write_text(good.replace(a, b))
    r = subprocess.run(["pnpm","exec","playwright","test","--config","playwright.composer-smoke.config.ts","--project=composer-product","e2e/composer-layer-order.spec.ts","-g","L1|L2|L3|L4|adds or removes","--trace","off","--reporter","line"], capture_output=True, text=True, timeout=400)
    failed = re.findall(r"^\s+\d+\) \[composer-product\] › e2e/composer-layer-order.spec.ts:\d+:\d+ › (.*?)\s*$", r.stdout, re.M)
    summary = re.findall(r"^\s+(\d+ (?:passed|failed)).*$", r.stdout, re.M)
    out.append(f"## {name}\n  {', '.join(summary)}\n" + "".join(f"  caught by: {f}\n" for f in failed))
    print(out[-1], flush=True)
finally:
  helper.write_text(good)
(S / "v5r/mutations.txt").write_text("".join(out))
