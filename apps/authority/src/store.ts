/**
 * The project object's storage discipline (S0 6.1): reads anywhere, writes only inside one `commit`.
 *
 * A commit is one `ctx.storage.transactionSync` with nothing awaited inside it: the role check, the check that what
 * was prepared still holds, the change, the raised sequence or generation and the audit row are one atomic step,
 * and no other request can run between them. A commit callback that returns a promise is refused (it would let
 * other requests interleave), and a write outside a commit throws. This file is the only one that calls `exec`.
 */
type Value = string | number | null;

export class Store {
  private open = false;

  constructor(
    private readonly sql: SqlStorage,
    private readonly storage: DurableObjectStorage,
  ) {}

  /** A read. Any statement that is not a SELECT is refused here: writes go through `commit`. */
  all<T>(query: string, ...params: Value[]): T[] {
    if (!/^\s*SELECT\b/i.test(query)) throw new Error("a write outside a commit");
    return this.sql.exec(query, ...params).toArray() as T[];
  }

  one<T>(query: string, ...params: Value[]): T | undefined {
    return this.all<T>(query, ...params)[0];
  }

  /** One synchronous transaction. Everything `fn` writes commits together, or nothing does if it throws. */
  commit<T>(fn: (tx: Tx) => T): T {
    if (this.open) throw new Error("a commit inside a commit");
    return this.storage.transactionSync(() => {
      this.open = true;
      try {
        const result = fn(this.tx);
        if (result && typeof (result as { then?: unknown }).then === "function") throw new Error("a commit cannot await");
        return result;
      } finally {
        this.open = false;
      }
    });
  }

  /** Schema migrations only: the same transaction, run before any request is served. */
  migrate(statements: string[]): void {
    this.commit((tx) => {
      for (const s of statements) tx.run(s);
    });
  }

  private readonly tx: Tx = {
    run: (query: string, ...params: Value[]) => {
      if (!this.open) throw new Error("a write outside a commit");
      this.sql.exec(query, ...params);
    },
    all: <T>(query: string, ...params: Value[]) => {
      if (!this.open) throw new Error("a read through a closed commit");
      return this.sql.exec(query, ...params).toArray() as T[];
    },
    one: <T>(query: string, ...params: Value[]) => {
      if (!this.open) throw new Error("a read through a closed commit");
      return this.sql.exec(query, ...params).toArray()[0] as T | undefined;
    },
  };
}

export interface Tx {
  run(query: string, ...params: Value[]): void;
  all<T>(query: string, ...params: Value[]): T[];
  one<T>(query: string, ...params: Value[]): T | undefined;
}
