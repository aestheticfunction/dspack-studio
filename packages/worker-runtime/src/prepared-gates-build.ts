/**
 * Builds the authority's gate preparation (S1a B1), in Node, at build time: the artifact the Worker bundles and the
 * lock that is its trusted reference. Run by scripts/prepare-gates.mjs, never by the Worker.
 */
import { buildPreparedGates } from "@dspack-studio/composer-core/prepared/build";

/** For the refusal the script prints: what differs between the committed lock and the one built here. */
export { lockDifferences } from "@dspack-studio/composer-core/prepared/build";
import contractDoc from "../../../apps/composer/astryx-project/astryx.dspack.json";
import profileDoc from "../../../apps/composer/astryx-project/astryx.profile.json";
import { TOOLCHAIN } from "./engine";

type Json = Record<string, any>;

export function generate(compiler: { ajv: string; ajvFormats: string }) {
  return buildPreparedGates({ contract: contractDoc as Json, profileJson: profileDoc as Json, toolchain: { ...TOOLCHAIN }, compiler });
}
