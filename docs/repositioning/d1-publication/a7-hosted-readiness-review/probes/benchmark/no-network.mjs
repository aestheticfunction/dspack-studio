// Preload (node --import): reports and refuses every attempt to open a socket, resolve a name or fetch.
// Used to show that a refused benchmark command reaches no network at all.
import net from "node:net";
import tls from "node:tls";
import dns from "node:dns";
import { appendFileSync } from "node:fs";
const log = process.env.NETLOG;
const note = (what) => { if (log) appendFileSync(log, `${what}\n`); };
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  // node passes its normalized arguments as an array
  const o = Array.isArray(args[0]) ? args[0][0] : args[0];
  // pipes (tsx's own IPC) have a path, not a host
  if (o && typeof o === "object" && o.path) return connect.apply(this, args);
  note(`SOCKET ${JSON.stringify(o?.host ?? o)}:${o?.port ?? ""}`);
  throw new Error("probe: network refused");
};
const tlsConnect = tls.connect;
tls.connect = function (...args) { note(`TLS ${JSON.stringify(args[0]?.host ?? args[0])}`); throw new Error("probe: network refused"); };
for (const k of ["lookup", "resolve", "resolve4", "resolve6"]) { dns[k] = (...a) => { note(`DNS ${a[0]}`); throw new Error("probe: network refused"); }; }
globalThis.fetch = async (url) => { note(`FETCH ${url}`); throw new Error("probe: network refused"); };
