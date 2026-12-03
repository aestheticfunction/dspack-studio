/**
 * Shared steps for the S3 tests: a request whose response headers are kept (the harness's `request` keeps only the
 * status and the body), and MCP messages at the pinned revision, posted exactly as a client would post them.
 */
import type { World } from "./world";

type Json = Record<string, any>;

export const MCP_VERSION = "2026-07-28";
export const MCP_PATH = "/agent/v1/mcp";

export interface Raw {
  status: number;
  headers: Headers;
  json: any;
  text: string;
}

/** One request as sent, with the response's headers. */
export async function raw(w: World, method: string, path: string, init: { headers?: Record<string, string>; body?: string } = {}): Promise<Raw> {
  const r = await w.a.mf.dispatchFetch(`http://authority.local${path}`, { method, headers: init.headers ?? {}, ...(init.body !== undefined ? { body: init.body } : {}) });
  const text = await r.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    json = undefined;
  }
  return { status: r.status, headers: r.headers as unknown as Headers, json, text };
}

/** The per-request metadata the revision requires. */
export const META = { "io.modelcontextprotocol/protocolVersion": MCP_VERSION, "io.modelcontextprotocol/clientCapabilities": {} };

export const rpc = (method: string, params: Json = {}, id: string | number = 1): Json => ({ jsonrpc: "2.0", id, method, params: { ...params, _meta: META } });
export const toolCall = (name: string, args: Json = {}, id: string | number = 1) => rpc("tools/call", { name, arguments: args }, id);

/**
 * One MCP request: the message posted as JSON with the headers the revision requires, mirrored from the body. A header
 * given as `null` is left out; `body` replaces the serialized message.
 */
export function mcp(w: World, credential: string | null, message: Json | null, o: { headers?: Record<string, string | null>; body?: string; method?: string } = {}): Promise<Raw> {
  const base: Record<string, string | null> = {
    "content-type": "application/json",
    "MCP-Protocol-Version": MCP_VERSION,
    "Mcp-Method": typeof message?.method === "string" ? message.method : null,
    "Mcp-Name": message?.method === "tools/call" && typeof message.params?.name === "string" ? message.params.name : null,
    Authorization: credential !== null ? `Bearer ${credential}` : null,
  };
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries({ ...base, ...(o.headers ?? {}) })) if (v !== null && v !== undefined) headers[k] = v;
  const method = o.method ?? "POST";
  return raw(w, method, MCP_PATH, { headers, ...(method === "GET" || method === "DELETE" ? {} : { body: o.body ?? JSON.stringify(message) }) });
}

/** A tool call's structured result, or its refusal. */
export const structured = (r: Raw) => r.json?.result?.structuredContent as Json;
