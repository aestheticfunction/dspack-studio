/** Review probe A: authorization and isolation (H-1, H-3). Every denial must reach no provider and reserve nothing. */
import { createHmac } from "node:crypto";
import { exportSPKI, SignJWT } from "jose";
import { pilot, recorder, keys, strangerKeys, publicJwk, ISSUER, AUD, OP, P1, P2, HOST, HOUR, MIN, BODY } from "./harness.mjs";

const r = recorder("A. Authorization and isolation");
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const spent = async (p) => (await p.status()).spent.pilot.totalUsd;
const calls = async (p) => (await p.status()).sessions.reduce((n, s) => n + s.calls, 0);

// ---------- A1: tokens ----------
r.section("A1. Tokens: a session is OPEN for P1 throughout, so only the token decides");
{
  const p = await pilot();
  await p.open(P1);
  const at = () => Math.floor(p.now() / 1000);
  const claims = () => ({ email: P1, type: "app", iss: ISSUER, aud: AUD, sub: "s", iat: at() - 1, exp: at() + 3600 });
  const pem = await exportSPKI(keys.publicKey);
  const hs = (secret, payload = claims()) => { const h = b64({ alg: "HS256", kid: "review", typ: "JWT" }); const b = b64(payload); return `${h}.${b}.${createHmac("sha256", secret).update(`${h}.${b}`).digest("base64url")}`; };
  const valid = await p.token(P1);
  const [vh, vb, vs] = valid.split(".");
  const tampered = `${vh}.${b64({ ...JSON.parse(Buffer.from(vb, "base64url")), email: OP })}.${vs}`;
  const cases = {
    "no token": undefined,
    "empty token": "",
    "not a token": "hello",
    "three empty parts": "..",
    "alg none, unsigned": `${b64({ alg: "none", typ: "JWT" })}.${b64(claims())}.`,
    "alg None (case)": `${b64({ alg: "None" })}.${b64(claims())}.`,
    "HS256 signed with the public key (PEM) as secret": hs(pem),
    "HS256 signed with the public JWK's modulus as secret": hs(publicJwk.n),
    "HS256 signed with an empty secret": hs(""),
    "a stranger's key, same kid": await p.token(P1, { key: strangerKeys.privateKey }),
    "a stranger's key with its own jwk in the header": await p.token(P1, { key: strangerKeys.privateKey, header: { jwk: { ...(await (await import("jose")).exportJWK(strangerKeys.publicKey)), kid: "review" } } }),
    "a stranger's key with jku pointing elsewhere": await p.token(P1, { key: strangerKeys.privateKey, header: { jku: "https://evil.test/certs" } }),
    "payload altered after signing (email swapped to the operator)": tampered,
    "signature truncated": valid.slice(0, -4),
    "another issuer": await p.token(P1, { iss: "https://other-team.cloudflareaccess.com" }),
    "issuer with a trailing slash": await p.token(P1, { iss: `${ISSUER}/` }),
    "no issuer": await p.token(P1, { iss: null }),
    "another audience": await p.token(P1, { aud: "c".repeat(64) }),
    "no audience": await p.token(P1, { aud: null }),
    "expired a second ago": await p.token(P1, { lasts: -1000 }),
    "expired an hour ago": await p.token(P1, { lasts: -HOUR }),
    "no exp": await p.token(P1, { lasts: null }),
    "no iat": await p.token(P1, { iatBack: null }),
    "no sub": await p.token(P1, { sub: null }),
    "empty sub": await p.token(P1, { sub: "" }),
    "not valid yet (nbf in an hour)": await p.token(P1, { claims: { nbf: at() + 3600 } }),
    "a service token (type other than app)": await p.token(P1, { type: "service" }),
    "no type": await p.token(P1, { type: null }),
    "a service token's common_name beside an email": await p.token(P1, { claims: { common_name: "abc.access" } }),
    "no email": await p.token(undefined),
    "email not a string (array)": await p.token(undefined, { claims: { email: [P1] } }),
    "email without @": await p.token("p1"),
    "longer than 8192 characters": await p.token(P1, { claims: { pad: "x".repeat(9000) } }),
  };
  for (const [name, jwt] of Object.entries(cases)) {
    const before = p.provider.calls.length;
    const res = await p.request("/api/propose", { method: "POST", body: BODY, ...(jwt === undefined ? {} : { headers: { "cf-access-jwt-assertion": jwt } }) });
    const m = await p.request("/api/models", jwt === undefined ? {} : { headers: { "cf-access-jwt-assertion": jwt } });
    const asset = await p.request("/", jwt === undefined ? {} : { headers: { "cf-access-jwt-assertion": jwt } });
    r.check(`${name}: propose 401, models 401, page 401, no provider call`, res.status === 401 && res.json?.error === "sign-in-required" && m.status === 401 && asset.status === 401 && !asset.text.includes("ASSET") && p.provider.calls.length === before, { propose: res.status, models: m.status, page: asset.status });
  }
  // The token elsewhere than the header Access sets
  const cookie = await p.request("/api/propose", { method: "POST", body: BODY, headers: { cookie: `CF_Authorization=${valid}` } });
  r.check("the valid token in the CF_Authorization cookie only: refused (the Worker reads Access's header alone)", cookie.status === 401, cookie.status);
  const bearer = await p.request("/api/propose", { method: "POST", body: BODY, headers: { authorization: `Bearer ${valid}`, "cf-access-token": valid } });
  r.check("the valid token as Authorization: Bearer / cf-access-token only: refused", bearer.status === 401, bearer.status);
  const spoof = await p.request("/api/propose", { method: "POST", body: BODY, headers: { "cf-access-authenticated-user-email": P1, "x-forwarded-email": P1 } });
  r.check("Access's identity headers without a token: refused", spoof.status === 401, spoof.status);
  r.check("after all of that: nothing reserved, nothing spent", (await calls(p)) === 0 && (await spent(p)) === 0, await spent(p));
  // positive controls
  const ok = await p.propose(P1);
  r.check("positive control: the same person's valid token generates", ok.status === 200 && p.provider.calls.length === 1, ok.status);
  const upper = await p.request("/api/models", { jwt: await p.token("P1@Review.Test") });
  r.check("an address differing only in case is the same person (hosted available)", upper.status === 200 && upper.json.hosted.available === true, upper.json?.hosted);
  const audList = await p.request("/api/models", { jwt: await p.token(P1, { aud: [AUD, "d".repeat(64)] }) });
  r.note(`a token whose audience is a list containing this application's: ${audList.status} (Access issues its audience as a list; accepted by design)`);
  // expiry of the token itself while the session stays open
  const short = await p.token(P1, { lasts: 2 * MIN });
  await p.advance(3 * MIN);
  const late = await p.request("/api/propose", { method: "POST", body: BODY, jwt: short });
  r.check("a token that expired while the session is still open: refused 401, no call", late.status === 401 && p.provider.calls.length === 1, late.status);
  await p.stop();
}

// ---------- A2: routes and hosts ----------
r.section("A2. Other hosts, schemes and paths (a valid token and an open session throughout)");
{
  const p = await pilot();
  await p.open(P1);
  for (const base of ["https://dspack-studio-composer-pilot.example.workers.dev", "https://abc123-dspack-studio-composer-pilot.example.workers.dev", "https://composer.aesthetic-function.com", "https://pilot.aesthetic-function.com.evil.test", "https://PILOT.aesthetic-function.com.", "http://pilot.aesthetic-function.com", "https://localhost", "https://127.0.0.1"]) {
    const g = await p.request("/api/propose", { as: P1, method: "POST", body: BODY, base });
    const m = await p.request("/api/models", { as: P1, base });
    const a = await p.request("/", { as: P1, base });
    const o = await p.request("/api/pilot/status", { as: OP, method: "POST", body: {}, headers: { "x-composer-pilot": "operator" }, base });
    r.check(`${base}: propose, models, page and operator act all 404`, [g, m, a, o].every((x) => x.status === 404) && !a.text.includes("ASSET"), [g.status, m.status, a.status, o.status]);
  }
  const hostHeader = await p.request("/api/models", { as: P1, base: "https://other.test", headers: { host: "pilot.aesthetic-function.com" } });
  r.note(`a Host header naming the pilot on a request for another URL: ${hostHeader.status} (the Worker reads the URL; in the local runtime the URL follows the request line)`);
  r.check("no provider call from any other host", p.provider.calls.length === 0, p.provider.calls.length);


  for (const path of ["/api/propose/", "/API/propose", "/api/Propose", "/api//propose", "/api/propose%2f", "/api%2fpropose", "/api/propose;x", "/api/v1/propose", "/api/pilot", "/api/pilot/", "/api/pilot/status/x", "/api", "/api/"]) {
    const before = p.provider.calls.length;
    const g = await p.request(path, { as: P1, method: "POST", body: BODY });
    const what = g.text.includes("ASSET") ? "the asset layer" : g.json?.error;
    r.check(`POST ${path} as a participant: ${g.status} ${what}; no generation`, p.provider.calls.length === before && (g.status === 404 || g.text.includes("ASSET")), g.status);
  }
  {
    // A path that the URL parser itself resolves to /api/propose IS /api/propose: the same person, the same session, the same ledger.
    const before = p.provider.calls.length;
    const g = await p.request("/api/pilot/../propose", { as: P1, method: "POST", body: BODY });
    const st = await p.status();
    r.check("POST /api/pilot/../propose resolves to /api/propose: generates as that person, reserved in the ledger like any call", g.status === 200 && p.provider.calls.length === before + 1 && st.sessions[0].calls === 1, { status: g.status, calls: st.sessions[0].calls });
    const none = await p.request("/api/pilot/../propose", { as: P2, method: "POST", body: BODY });
    r.check("...and for a person without a session it is refused like /api/propose", none.status === 403 && none.json.error === "no-session" && p.provider.calls.length === before + 1, none.json?.error);
  }
  const get = await p.request("/api/propose", { as: P1 });
  r.check("GET /api/propose: 405", get.status === 405, get.status);
  for (const method of ["PUT", "PATCH", "DELETE"]) {
    const g = await p.request("/api/propose", { as: P1, method, body: BODY });
    r.check(`${method} /api/propose: 405, no call`, g.status === 405 && p.provider.calls.length === 1, g.status);
  }
  await p.stop();
}

// ---------- A3: operator acts ----------
r.section("A3. The operator's acts: only the named operator, only with the script's header and a JSON body");
{
  const p = await pilot();
  for (const act of ["status", "open", "close", "revoke", "reconcile", "end"]) {
    const asP = await p.request(`/api/pilot/${act}`, { as: P1, method: "POST", body: { email: P1, code: "P1", purpose: "pilot", minutes: 90, confirm: "end the pilot", entries: [] }, headers: { "x-composer-pilot": "operator" } });
    r.check(`${act} as a participant with the header: 404 (does not learn it exists)`, asP.status === 404 && asP.json?.error === "not-found", asP.status);
  }
  const self = await p.request("/api/pilot/open", { as: P1, method: "POST", body: { email: P1, code: "P1", purpose: "pilot", minutes: 90 }, headers: { "x-composer-pilot": "operator" } });
  r.check("a participant cannot open their own session", self.status === 404 && (await p.status()).sessions.length === 0, self.status);
  const noHeader = await p.request("/api/pilot/open", { as: OP, method: "POST", body: { email: P1, code: "P1", purpose: "pilot", minutes: 90 } });
  r.check("the operator without the script's header: 400, nothing opened", noHeader.status === 400 && (await p.status()).sessions.length === 0, noHeader.status);
  const form = await p.request("/api/pilot/close", { as: OP, method: "POST", body: "{}", headers: { "x-composer-pilot": "operator", "content-type": "text/plain" } });
  r.check("the operator with a text/plain body (what a cross-site form can send): 400", form.status === 400, form.status);
  const formNoHeader = await p.request("/api/pilot/close", { as: OP, method: "POST", body: "{}", headers: { "content-type": "application/x-www-form-urlencoded" } });
  r.check("a cross-site form post (no custom header): 400, no shutdown recorded", formNoHeader.status === 400 && (await p.status()).shutdown === null, formNoHeader.status);
  const getAct = await p.request("/api/pilot/close", { as: OP, headers: { "x-composer-pilot": "operator" } });
  r.check("GET on an operator act: 400, no shutdown recorded", getAct.status === 400 && (await p.status()).shutdown === null, getAct.status);
  const opUpper = await p.request("/api/pilot/status", { jwt: await p.token("OWNER@review.test"), method: "POST", body: {}, headers: { "x-composer-pilot": "operator" } });
  r.check("the operator's address in another case is the operator", opUpper.status === 200, opUpper.status);
  const opService = await p.request("/api/pilot/status", { jwt: await p.token(OP, { type: "service" }), method: "POST", body: {}, headers: { "x-composer-pilot": "operator" } });
  r.check("a service token carrying the operator's address: 401", opService.status === 401, opService.status);
  const lookalike = await p.request("/api/pilot/status", { jwt: await p.token(`${OP}.evil.test`), method: "POST", body: {}, headers: { "x-composer-pilot": "operator" } });
  r.check("an address that only starts with the operator's: 404", lookalike.status === 404, lookalike.status);
  const unknown = await p.act("nonesuch");
  r.check("an unknown act as the operator: 404", unknown.status === 404, unknown.status);
  const badEnd = await p.act("end", { confirm: "yes" });
  r.check("end without the exact confirmation: refused, the pilot not ended", badEnd.status === 409 && (await p.status()).ended === false, badEnd.json);
  // operator has no session by being operator
  const g = await p.propose(OP);
  r.check("the operator without a session cannot generate", g.status === 403 && g.json.error === "no-session" && p.provider.calls.length === 0, g.json?.error);
  // benchmark purposes are the operator's alone
  const b = await p.open(P1, { purpose: "benchmark-a" });
  r.check("a participant cannot be given a benchmark session", b.status === 409 && b.json.refused === "operator-only", b.json);
  await p.stop();
}

// ---------- A4: missing configuration ----------
r.section("A4. Missing or malformed configuration fails closed");
{
  const tries = {
    "ACCESS_ISSUER absent": { ACCESS_ISSUER: undefined },
    "ACCESS_AUD absent": { ACCESS_AUD: undefined },
    "ACCESS_ISSUER empty": { ACCESS_ISSUER: "" },
    "ACCESS_AUD not 64 hex": { ACCESS_AUD: "abc" },
    "ACCESS_ISSUER http, not https": { ACCESS_ISSUER: ISSUER.replace("https", "http") },
    "ACCESS_ISSUER with a path": { ACCESS_ISSUER: `${ISSUER}/x` },
  };
  for (const [name, vars] of Object.entries(tries)) {
    const p = await pilot({ vars });
    const g = await p.propose(P1);
    const a = await p.request("/", { as: P1 });
    const o = await p.act("status");
    r.check(`${name}: propose 503, page 503, operator 503, no key fetched, no call`, g.status === 503 && a.status === 503 && o.status === 503 && p.provider.calls.length === 0 && p.provider.certsFetched === 0, [g.status, a.status, o.status]);
    await p.stop();
  }
  for (const [name, vars] of Object.entries({ "PILOT_OPERATOR absent": { PILOT_OPERATOR: undefined }, "PILOT_OPERATOR empty": { PILOT_OPERATOR: "" }, "PILOT_OPERATOR without @": { PILOT_OPERATOR: "owner" } })) {
    const p = await pilot({ vars });
    const o = await p.act("open", { email: P1, code: "P1", purpose: "pilot", minutes: 90 });
    const g = await p.propose(P1);
    r.check(`${name}: nobody is the operator (404), so no session can exist; propose refused`, o.status === 404 && g.status === 403 && p.provider.calls.length === 0, [o.status, g.status]);
    await p.stop();
  }
  {
    const p = await pilot();
    await p.open(P1);
    await p.workerOnly({ __NO_AI: true });
    const g = await p.propose(P1);
    const m = await p.models(P1);
    r.check("no AI binding: propose 503 unavailable, models says unavailable", g.status === 503 && m.json.hosted.available === false, [g.status, m.json?.hosted?.error]);
    await p.workerOnly({});
    for (const [name, vars] of Object.entries({ "HOSTED_MODEL not in the list": { HOSTED_MODEL: "anthropic/claude-opus-5.6" }, "HOSTED_MODEL a prototype key": { HOSTED_MODEL: "constructor" }, "HOSTED_GATEWAY the shared gateway": { HOSTED_GATEWAY: "ds-ai-gateway" }, "HOSTED_GATEWAY absent": { HOSTED_GATEWAY: undefined }, "HOSTED_AI 'ON'": { HOSTED_AI: "ON" }, "HOSTED_AI 'true'": { HOSTED_AI: "true" }, "HOSTED_AI ' on'": { HOSTED_AI: " on" }, "HOSTED_AI absent": { HOSTED_AI: undefined } })) {
      await p.deploy(vars);
      const o = await p.open(P2);
      const g2 = await p.propose(P1);
      r.check(`${name}: off: no session opens (${o.json?.refused}), propose ${g2.status} ${g2.json?.error}, no call`, o.status === 409 && g2.status !== 200 && p.provider.calls.length === 0, [o.json?.refused, g2.status]);
    }
    await p.stop();
  }
}

// ---------- A5: revocation ----------
r.section("A5. Revocation in the ledger outlives a valid Access token, and touches nobody else");
{
  const p = await pilot();
  await p.open(P1);
  await p.open(P2);
  const longToken = await p.token(P1, { lasts: 24 * HOUR });
  const ok = await p.request("/api/propose", { method: "POST", body: BODY, jwt: longToken });
  r.check("before: P1 generates on a 24-hour token", ok.status === 200, ok.status);
  const rv = await p.act("revoke", { code: "P1" });
  r.check("revoke by code", rv.status === 200 && rv.json.revoked === "P1", rv.json);
  const n = p.provider.calls.length;
  const after = await p.request("/api/propose", { method: "POST", body: BODY, jwt: longToken });
  r.check("after: the same still-valid token is refused 'revoked' (403), no call", after.status === 403 && after.json.error === "revoked" && p.provider.calls.length === n, after.json?.error);
  const m = await p.request("/api/models", { jwt: longToken });
  r.check("models tells the person why: revoked", m.json.hosted.available === false && m.json.hosted.error === "revoked", m.json?.hosted?.error);
  const page = await p.request("/", { jwt: longToken });
  r.note(`the page itself is still served to the revoked person (status ${page.status}): revocation withdraws hosted generation; the page is Access's to withdraw`);
  const other = await p.propose(P2);
  r.check("P2's session is untouched and generates", other.status === 200, other.status);
  const st = await p.status();
  r.check("revoking one person recorded no shutdown, and the pilot is still on", st.shutdown === null && st.on === true && st.sessions.find((s) => s.code === "P2").state === "open", { shutdown: st.shutdown, on: st.on });
  r.check("P1's session ended by 'revoked'", st.sessions.find((s) => s.code === "P1").endedBy === "revoked", st.sessions.find((s) => s.code === "P1"));
  const again = await p.open(P1);
  r.check("a revoked person cannot be given a session again (refused; here first for 'unreconciled', P1's ended session having an unchecked call)", again.status === 409 && ["revoked", "unreconciled"].includes(again.json.refused), again.json);
  const rec = await p.act("reconcile", { entries: p.logRows() });
  const again2 = await p.open(P1);
  r.check("...and once reconciled, refused as 'revoked'", rec.status === 200 && again2.status === 409 && again2.json.refused === "revoked", [rec.json, again2.json]);
  const otherCode = await p.act("open", { email: P1, code: "P4", purpose: "pilot", minutes: 90 });
  r.check("...nor under another code", otherCode.status === 409, otherCode.json);
  await p.deploy();
  const afterDeploy = await p.request("/api/propose", { method: "POST", body: BODY, jwt: await p.token(P1) });
  r.check("...nor after a new deployment (a fresh token, still revoked)", afterDeploy.status === 403 && afterDeploy.json.error === "revoked", afterDeploy.json?.error);
  await p.advance(25 * HOUR);
  await p.deploy();
  const nextDay = await p.request("/api/propose", { method: "POST", body: BODY, jwt: await p.token(P1) });
  r.check("...nor a day later", nextDay.status === 403 && nextDay.json.error === "revoked", nextDay.json?.error);
  // revoke before any session
  const q = await pilot();
  const pre = await q.act("revoke", { email: "never@review.test" });
  const o = await q.act("open", { email: "never@review.test", code: "P7", purpose: "pilot", minutes: 30 });
  r.check("a person revoked before ever having a session cannot be opened", pre.status === 200 && o.status === 409 && o.json.refused === "revoked", o.json);
  const caseVar = await q.act("revoke", { email: "P1@REVIEW.test" });
  const o2 = await q.open(P1);
  r.check("revocation by an address in another case binds the same person", caseVar.status === 200 && o2.status === 409, o2.json);
  await q.stop();
  await p.stop();
}

// ---------- A5b: the team's published keys ----------
r.section("A5b. The Access keys cannot be fetched, are not keys, or do not hold the signing key: nobody is anybody");
{
  for (const [name, jwks] of Object.entries({ "the key address answers with something that is not JSON": () => "<html>login</html>", "an empty key set": () => JSON.stringify({ keys: [] }), "only a stranger's key, under the same kid": async () => JSON.stringify({ keys: [{ ...(await (await import("jose")).exportJWK(strangerKeys.publicKey)), kid: "review", alg: "RS256", use: "sig" }] }) })) {
    const p = await pilot();
    const body = await jwks();
    p.provider.jwks = () => body;
    const g = await p.propose(P1);
    const o = await p.act("status");
    const a = await p.request("/", { as: P1 });
    r.check(`${name}: participant 401, operator 401, page 401, no call`, g.status === 401 && o.status === 401 && a.status === 401 && p.provider.calls.length === 0, [g.status, o.status, a.status]);
    await p.stop();
  }
}

// ---------- A6: what a denied request leaves behind ----------
r.section("A6. Denied requests of every kind leave no reservation");
{
  const p = await pilot();
  await p.open(P1);
  await p.propose(P2); // no session
  await p.request("/api/propose", { method: "POST", body: BODY }); // no token
  await p.propose(P1, { system: "s", messages: [{ role: "user", content: [{ type: "image", source: {} }] }], jsonSchema: {} }); // not text
  await p.propose(P1, "not json");
  await p.propose(P1, { ...BODY, maxCalls: 3 });
  await p.propose(P1, { ...BODY, messages: [] });
  await p.propose(P1, { ...BODY, messages: [{ role: "assistant", content: "x" }] });
  await p.propose(P1, { ...BODY, messages: [{ role: "user", content: "a" }, { role: "user", content: "", extra: 1 }] });
  const st = await p.status();
  r.check("eight denied requests: 0 provider calls, 0 reserved, 0 spent, not paused", p.provider.calls.length === 0 && st.sessions[0].calls === 0 && st.spent.pilot.totalUsd === 0 && st.paused === false, { calls: p.provider.calls.length, st: st.spent.pilot });
  await p.stop();
}
r.done();
