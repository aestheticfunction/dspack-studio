// What actions/upload-artifact@v4 would upload for a path: its own findFilesToUpload (src/shared/search.ts, unmodified), run in the directory given. Uploads nothing.
import { readFileSync } from "node:fs"; import { findFilesToUpload } from "./search";
const [dir, ...paths] = process.argv.slice(2); process.chdir(dir!);
(async () => { for (const p of paths) { const r = await findFilesToUpload(p, false); console.log(`path ${p}: ${r.filesToUpload.length} file(s)${r.filesToUpload.length ? `, root ${r.rootDirectory.replace(process.cwd(), ".")}` : " (the action then only warns: No files were found with the provided path)"}`); for (const f of r.filesToUpload) console.log(`  ${f.replace(process.cwd() + "/", "")} (${readFileSync(f).length} bytes)`); } })();
