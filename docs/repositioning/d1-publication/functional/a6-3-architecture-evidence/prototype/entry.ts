// A6.3 ARCHITECTURE EVIDENCE ONLY: the application's real modules and the disposable prototypes, on `window`, for
// the browser experiments. Bundled by build.mjs; loaded only by ../browser/*.mjs.
import * as projects from "../../../../../../apps/composer/app/projects";
import * as registry from "../../../../../../apps/composer/app/project-registry";
import * as portability from "../../../../../../apps/composer/app/project-portability";
import * as flows from "../../../../../../apps/composer/app/flows";
import * as blockProv from "../../../../../../apps/composer/app/block-provenance";
import * as storage from "../../../../../../apps/composer/experimental/workspace/storage";
import * as context from "../../../../../../apps/composer/experimental/workspace/context";
import * as records from "../../../../../../apps/composer/experimental/workspace/project-records";
import * as runtime from "../../../../../../apps/composer/experimental/workspace/runtime";
import * as authoring from "../../../../../../apps/composer/experimental/workspace/authoring";
import * as authority from "../../../../../../apps/composer/experimental/workspace/authority";
import * as discovery from "../../../../../../apps/composer/experimental/workspace/discovery";
import * as eligibility from "../../../../../../apps/composer/experimental/workspace/eligibility";
import * as plan from "../../../../../../apps/composer/experimental/portability/plan";
import * as save from "../../../../../../apps/composer/experimental/portability/save";
import * as env from "../../../../../../apps/composer/experimental/portability/env";
import * as history from "../../../../../../apps/composer/experimental/portability/history";
import * as blocks from "../../../../../../apps/composer/experimental/blocks-runtime";
import preF2Reverse from "../../../../../../apps/composer/experimental/portability/fixtures/pre-f2-shadcn.reverse.json";
import preF2Section from "../../../../../../apps/composer/experimental/portability/fixtures/shadcn-pre-f2.compositions-section.json";
import * as protoRestore from "./restore";
import * as protoSave from "./save";
import * as protoSeed from "./seed";
(globalThis as any).real = { projects, registry, portability, flows, blockProv, storage, context, records, runtime, authoring, authority, discovery, eligibility, plan, save, env, history, blocks };
(globalThis as any).fixtures = { preF2Reverse, preF2Section };
(globalThis as any).proto = { ...protoRestore, prepare: protoSave.prepare, stillCurrent: protoSave.stillCurrent, inputs: protoSave.inputs, boundReference: protoSave.boundReference, seed: protoSeed.seed, sizes: protoSeed.sizes, deleteAccount: protoSeed.deleteAccount };
