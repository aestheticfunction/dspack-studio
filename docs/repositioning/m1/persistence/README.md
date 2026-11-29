# Persistence integrity in agent mode

**Status:** the closeout of the persistence-integrity work (decisions recorded by the product owner, 2026-11-29). It follows dspack-studio #149, which covered contract saves and the rediscovery decisions.

Composer writes a repository project only through the local agent. This record says what Composer may claim about such a write, what it guarantees, and where those guarantees end.

## The rule

Composer never describes a write as done until it is confirmed. This applies to:
- the contract (decisions, governance, surfaces, components);
- the emit profile;
- the flows;
- an accepted Build-loop surface.

| What happened | What Composer shows |
|---|---|
| The agent confirmed the write | The new state, and a success notice |
| The agent refused it, with findings | The last confirmed state, and "Not saved", with the reasons |
| The agent rejected the request (4xx) | The last confirmed state, and "Not saved" |
| The answer was lost, or the agent failed (5xx) | Nothing yet. The operation is settled and the project read back first (below) |

**While a write is in flight:**
- a "Saving: …" notice is announced in the status region;
- the control that started the write is locked.

**While a write is unresolved:** every other write waits. A write computed from a state that may be stale could overwrite one that did land.

**Drafts:** the flow editor keeps an unsaved draft open, marked "This draft is not saved", so nothing typed is lost and nothing reads as kept. Mapping fields keep the typed value beside "Not saved: …".

**Browser projects** are unaffected. They save "for this session", as before.

## Settling a lost answer

A read-back alone cannot prove that a write failed. The original request might still be queued at the agent, or a delayed copy might arrive later. So every write carries an operation id (`opId`), and the agent keeps a record of them (`apps/agent/src/operations.ts`):

- **Claim.** Each write route claims its operation in the same synchronous run as the file write. Nothing can interleave between the check and the write in the agent's single JavaScript thread, and each route reaches its write without awaiting anything once it holds the request.
- **Settle.** `POST /project/settle` answers whether the operation was applied. If it was not, the operation is fenced: from then on it is refused before it writes, with a 409, however late it arrives.
- **Read back, then judge.** After settling, Composer reads the project through `/project/connect`. Once settled, the operation can no longer change the file, so this read-back is conclusive:
  - the intended content means **saved**;
  - the previous content means **not saved**, and it never will be;
  - anything else means **changed elsewhere**, and Composer shows what is now saved.
- **Unreachable.** If the agent cannot be reached to settle or to read back, the outcome stays **unconfirmed**. Every save pauses behind a "Check what was saved" control, which only settles and reads. Nothing is ever resent automatically.
- **Duplicate delivery.** A copy of an operation that was already applied is not written again. The agent answers as it did the first time, so a duplicate cannot undo a later save.

## Build-loop Accept

An acceptance's identity is fixed before anything is sent. It is, in order of precedence:
1. the id the person chose;
2. the id an earlier attempt of the same acceptance was given;
3. the next free id in the confirmed contract.

The identity is stored on the turn.
- **Retrying the same acceptance** reuses the identity. On disk, the agent treats "this id with this exact content" as the acceptance already made. A lost answer followed by a retry therefore creates exactly one surface.
- **A different surface already holding that id** is refused (409), never overwritten. The identity is then released, so the next Accept is visibly a new acceptance under a new id.
- **A new turn** is always a new acceptance with its own identity.

## Limitations

- **The record lives in the agent process.** If the agent restarts:
  - earlier operations are no longer known, so settling one answers "not applied". Any request in flight to the old process died with it, and the read-back that follows settling reports whatever is on disk, so the result is still correct;
  - a duplicate delivery after the restart is no longer recognized. For a contract, profile or flow save, it would write the same document again. For an acceptance, the id-and-content rule still prevents a second surface.
- **The record is bounded.** It keeps the most recent 5 000 operations of each kind and drops the oldest.
- **One agent per project.** Two agents serving the same project folder would not share a record.
- **Generated outputs are not covered.** `out/` files written by emit are derived artifacts; they are regenerated, not reconciled.
- **Discovery is not covered.** "First bootstrap" and the plain Rediscover button are refused while a save is unconfirmed, but do not themselves carry operation ids. Only "Restore top-level" does, because it records a person's decision.
