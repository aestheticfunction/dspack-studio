/**
 * The runtime's own rule, observed (a control for everything else): generating code from a string is allowed
 * while the Worker starts and refused while it serves a request. If this ever stops holding in the test runtime,
 * the other results prove nothing about code generation.
 */
let atStartup: string;
try {
  atStartup = String(new Function("return 41 + 1")());
} catch (error) {
  atStartup = String(error);
}

export default {
  async fetch(): Promise<Response> {
    let inRequest: string;
    try {
      inRequest = String(new Function("return 1")());
    } catch (error) {
      inRequest = String(error);
    }
    let evalInRequest: string;
    try {
      evalInRequest = String((0, eval)("1 + 1"));
    } catch (error) {
      evalInRequest = String(error);
    }
    return Response.json({ atStartup, inRequest, evalInRequest });
  },
};
