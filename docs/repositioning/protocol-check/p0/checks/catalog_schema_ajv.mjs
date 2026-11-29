// Cross-check for catalog_schema.py: each document against the official 1.0 catalog definition schema with ajv
// (draft 2020-12, Unicode regular expressions), the JavaScript validator the specification's own runner uses.
//   node catalog_schema_ajv.mjs WORK DOCS.json      -> {"<name>": true|false, ...}
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const [work, docsFile] = process.argv.slice(2);
const require = createRequire(`${work}/npm/package.json`);
const Ajv2020 = require("ajv/dist/2020").default;
const addFormats = require("ajv-formats");
const spec = `${work}/a2ui/specification/v1_0/json`;
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const ajv = new Ajv2020({ strict: false, allErrors: true, unicodeRegExp: true });
addFormats(ajv);
ajv.addSchema(read(`${spec}/common_types.json`));
const validate = ajv.compile(read(`${spec}/catalog_definition.json`));
const out = {};
for (const { name, doc } of read(docsFile)) out[name] = validate(doc) === true;
process.stdout.write(JSON.stringify(out));
