import { type Mock, vi } from "vitest";
import type { Firestore, Transaction } from "firebase-admin/firestore";

type DocData = Record<string, unknown>;

export interface FakeDocRef {
  id: string;
  path: string;
  collection: (name: string) => FakeCollectionRef;
}

interface FakeCollectionRef {
  path: string;
  doc: (id?: string) => FakeDocRef;
  get: () => Promise<{ docs: FakeDocSnapshot[] }>;
}

interface FakeDocSnapshot {
  id: string;
  exists: boolean;
  ref: FakeDocRef;
  data: () => DocData | undefined;
}

export interface FakeTransaction {
  get: Mock<(ref: FakeDocRef) => Promise<FakeDocSnapshot>>;
  set: Mock<(ref: FakeDocRef, data: DocData, options?: unknown) => void>;
  update: Mock<(ref: FakeDocRef, data: DocData) => void>;
}

export interface FakeFirestore {
  /** Cast for passing to code that takes an Admin `Firestore`. */
  db: Firestore;
  /** Cast for passing to code that takes an Admin `Transaction`. */
  tx: Transaction;
  transaction: FakeTransaction;
  runTransaction: Mock;
}

/**
 * An in-memory stand-in for the Admin Firestore, keyed by full document path.
 * Reads come from `store`; transaction writes are recorded on spies and never
 * applied. `doc()` with no id yields `autoId`.
 */
export function makeFakeFirestore(
  store: Record<string, DocData>,
  autoId = "auto-generated-id",
): FakeFirestore {
  function snapshot(ref: FakeDocRef): FakeDocSnapshot {
    const data = store[ref.path];
    return { id: ref.id, exists: data !== undefined, ref, data: () => data };
  }

  function docRef(path: string): FakeDocRef {
    return {
      id: path.split("/").at(-1) ?? "",
      path,
      collection: (name) => collectionRef(`${path}/${name}`),
    };
  }

  function collectionRef(path: string): FakeCollectionRef {
    const depth = path.split("/").length + 1;
    return {
      path,
      doc: (id) => docRef(`${path}/${id ?? autoId}`),
      get: () =>
        Promise.resolve({
          docs: Object.keys(store)
            .filter(
              (docPath) =>
                docPath.startsWith(`${path}/`) &&
                docPath.split("/").length === depth,
            )
            .map((docPath) => snapshot(docRef(docPath))),
        }),
    };
  }

  const transaction: FakeTransaction = {
    get: vi.fn((ref: FakeDocRef) => Promise.resolve(snapshot(ref))),
    set: vi.fn(),
    update: vi.fn(),
  };
  const runTransaction = vi.fn((fn: (t: FakeTransaction) => Promise<unknown>) =>
    fn(transaction),
  );
  const db = { collection: collectionRef, runTransaction };

  return {
    db: db as unknown as Firestore,
    tx: transaction as unknown as Transaction,
    transaction,
    runTransaction,
  };
}

/** The data of the single recorded write to `path` on `writer`. */
export function writeTo(
  writer: FakeTransaction["set"] | FakeTransaction["update"],
  path: string,
): DocData | undefined {
  const calls = writer.mock.calls.filter(([ref]) => ref.path === path);
  if (calls.length !== 1) return undefined;
  return calls[0]?.[1];
}
