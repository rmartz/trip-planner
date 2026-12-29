/**
 * A small in-memory stand-in for the Firestore paths the lodging status and
 * overview services touch. Pair it with `fakeFieldValue` (mocked in as
 * `FieldValue`) so timestamps and array removals resolve in memory.
 */

type DocData = Record<string, unknown>;

interface ArrayRemove {
  arrayRemove: unknown[];
}

export const FAKE_NOW = new Date("2027-01-01T12:00:00Z");

export const fakeFieldValue = {
  arrayRemove: (...values: unknown[]): ArrayRemove => ({ arrayRemove: values }),
  delete: () => undefined,
  serverTimestamp: () => ({ toDate: () => FAKE_NOW }),
};

function isArrayRemove(value: unknown): value is ArrayRemove {
  return typeof value === "object" && value !== null && "arrayRemove" in value;
}

export interface LodgingFakeDbSeed {
  lodging?: Record<string, DocData>;
  members: Record<string, DocData>;
  nonAccountMembers?: string[];
  stopExists?: boolean;
}

export function makeLodgingFakeDb(seed: LodgingFakeDbSeed) {
  const lodging = new Map(Object.entries(seed.lodging ?? {}));
  const tripUpdates: DocData[] = [];

  function lodgingDocRef(id: string) {
    return {
      id,
      delete: () => {
        lodging.delete(id);
        return Promise.resolve();
      },
      get: () =>
        Promise.resolve({
          data: () => lodging.get(id),
          exists: lodging.has(id),
          id,
        }),
      set: (data: DocData) => {
        lodging.set(id, { ...data });
        return Promise.resolve();
      },
      update: (data: DocData) => {
        const current = { ...(lodging.get(id) ?? {}) };
        for (const [key, value] of Object.entries(data)) {
          current[key] = isArrayRemove(value)
            ? ((current[key] as unknown[] | undefined) ?? []).filter(
                (item) => !value.arrayRemove.includes(item),
              )
            : value;
        }
        lodging.set(id, current);
        return Promise.resolve();
      },
    };
  }

  function snapshotOf(ids: string[], read: (id: string) => DocData) {
    return {
      docs: ids.map((id) => ({
        data: () => read(id),
        id,
        ref: lodgingDocRef(id),
      })),
      size: ids.length,
    };
  }

  const lodgingCollection = {
    doc: lodgingDocRef,
    get: () =>
      Promise.resolve(
        snapshotOf([...lodging.keys()], (id) => lodging.get(id) ?? {}),
      ),
    where: (field: string, _op: "==", value: unknown) => ({
      get: () =>
        Promise.resolve(
          snapshotOf(
            [...lodging.entries()]
              .filter(([, data]) => data[field] === value)
              .map(([id]) => id),
            (id) => lodging.get(id) ?? {},
          ),
        ),
    }),
  };

  const stopRef = {
    collection: () => lodgingCollection,
    get: () => Promise.resolve({ exists: seed.stopExists ?? true }),
    id: "stop-1",
  };

  const memberIds = Object.keys(seed.members);
  const tripRef = {
    collection: (name: string) => {
      if (name === "members") {
        return {
          doc: (uid: string) => ({
            get: () =>
              Promise.resolve({
                data: () => seed.members[uid],
                exists: uid in seed.members,
              }),
          }),
          get: () => Promise.resolve({ docs: memberIds.map((id) => ({ id })) }),
        };
      }
      if (name === "nonAccountMembers") {
        return {
          get: () =>
            Promise.resolve({
              docs: (seed.nonAccountMembers ?? []).map((id) => ({ id })),
            }),
        };
      }
      return {
        doc: () => stopRef,
        get: () =>
          Promise.resolve({ docs: [{ id: stopRef.id, ref: stopRef }] }),
      };
    },
    update: (data: DocData) => {
      tripUpdates.push(data);
      return Promise.resolve();
    },
  };

  interface Writable {
    delete: () => Promise<void>;
    get: () => Promise<unknown>;
    set: (data: DocData) => Promise<void>;
    update: (data: DocData) => Promise<void>;
  }

  const db = {
    /**
     * Reads run live; writes apply only once the callback resolves. Like
     * Firestore, a read after a write in the same transaction throws.
     */
    runTransaction: async <T>(
      run: (tx: {
        delete: (ref: Writable) => void;
        get: (ref: { get: () => Promise<unknown> }) => Promise<unknown>;
        set: (ref: Writable, data: DocData) => void;
        update: (ref: Writable, data: DocData) => void;
      }) => Promise<T>,
    ): Promise<T> => {
      const writes: (() => Promise<void>)[] = [];
      const result = await run({
        delete: (ref) => {
          writes.push(() => ref.delete());
        },
        get: (ref) => {
          if (writes.length > 0) {
            throw new Error(
              "Firestore transactions require all reads to be executed before all writes.",
            );
          }
          return ref.get();
        },
        set: (ref, data) => {
          writes.push(() => ref.set(data));
        },
        update: (ref, data) => {
          writes.push(() => ref.update(data));
        },
      });
      for (const write of writes) await write();
      return result;
    },
    batch: () => {
      const writes: (() => Promise<void>)[] = [];
      return {
        commit: async () => {
          for (const write of writes) await write();
        },
        set: (
          ref: { set: (data: DocData) => Promise<void> },
          data: DocData,
        ) => {
          writes.push(() => ref.set(data));
        },
        update: (
          ref: { update: (data: DocData) => Promise<void> },
          data: DocData,
        ) => {
          writes.push(() => ref.update(data));
        },
      };
    },
    collection: () => ({ doc: () => tripRef }),
  };

  return { db, lodging, tripUpdates };
}
