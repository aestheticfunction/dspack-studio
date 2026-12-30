/**
 * Every refusal the pilot adds to the public Worker's own, as a participant reads it. Each names its cause, so that a
 * spent budget is never read as an outage, and none carries a figure, a name or anything from the request.
 *
 * 401 and 403 are final for this person now; 429 passes by itself; 503 needs the operator or time.
 */
const ELSE = "Examples and local models still work.";

export const REFUSALS = Object.freeze({
  "sign-in-required": { status: 401, message: `Your sign-in is missing or has expired. Keep any draft you want, then reload this page to sign in again.` },
  unavailable: { status: 503, message: `Hosted AI is off. ${ELSE}` },
  "no-session": { status: 403, message: `No hosted AI session is open for you. Ask your facilitator to open one, then reload this page. ${ELSE}` },
  "session-closed": { status: 403, message: `Your hosted AI session has been closed. ${ELSE}` },
  "session-expired": { status: 403, message: `Your hosted AI session has reached its end time. ${ELSE}` },
  revoked: { status: 403, message: `Your access to hosted AI has been withdrawn. ${ELSE}` },
  "session-budget": { status: 403, message: `This session's hosted AI budget is used up. ${ELSE}` },
  "participant-budget": { status: 403, message: `Your hosted AI budget for this pilot is used up. ${ELSE}` },
  "day-budget": { status: 403, message: `Today's hosted AI budget is used up. It starts again at midnight UTC. ${ELSE}` },
  "pilot-budget": { status: 403, message: `The pilot's hosted AI budget is used up. ${ELSE}` },
  "pilot-ended": { status: 403, message: `The hosted AI pilot has ended. ${ELSE}` },
  paused: { status: 503, message: `Hosted AI is paused while the cost of an earlier request is checked. Tell your facilitator. ${ELSE}` },
  "rate-limited": { status: 429, message: `Hosted AI is at its limit for this minute. Try again shortly. ${ELSE}` },
  "invalid-request": { status: 400, message: "Expected { system, messages, jsonSchema }, with text messages only." },
});

/** What a refusal says, for a code from this list and no other. */
export const refusal = (code) => ({ error: code, message: REFUSALS[code].message });
