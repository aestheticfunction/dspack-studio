/**
 * Counts every attempt to generate code from a string (`new Function`, `Function`, `eval`) from the moment it is
 * installed, letting each go ahead (where the runtime refuses it, it still throws). Ajv compiles with `new Function`,
 * resolved from the global object when it runs, so this sees every validator compilation.
 *
 * It imports nothing, so that an entry importing it first installs it before any other module evaluates:
 * `startupCounter` counts all of startup when a bundle is built with `__COUNT_STARTUP__` true, and is null otherwise
 * (the startup measurement's bundles, which must not carry the counter).
 */
export function countCodeGeneration(): { readonly count: number } {
  const counter = { count: 0 };
  const RealFunction = globalThis.Function;
  const realEval = globalThis.eval;
  const counting: FunctionConstructor = new Proxy(RealFunction, {
    construct(target, args, newTarget): object {
      counter.count++;
      return Reflect.construct(target, args, newTarget === counting ? target : newTarget);
    },
    apply(target, self, args): unknown {
      counter.count++;
      return Reflect.apply(target, self, args);
    },
  });
  (globalThis as { Function: FunctionConstructor }).Function = counting;
  (globalThis as { eval: typeof eval }).eval = ((x: string) => {
    counter.count++;
    return realEval(x);
  }) as typeof eval;
  return counter;
}

declare const __COUNT_STARTUP__: boolean | undefined;
export const startupCounter: { readonly count: number } | null = typeof __COUNT_STARTUP__ !== "undefined" && __COUNT_STARTUP__ ? countCodeGeneration() : null;
