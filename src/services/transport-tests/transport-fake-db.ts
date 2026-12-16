/**
 * A small in-memory stand-in for the Firestore paths the transport services
 * touch: `trips/{tripId}` with its members, non-account members and
 * transportation entries. Pair it with `fakeFieldValue` from the lodging fake
 * (mocked in as `FieldValue`).
 */
export { fakeFieldValue } from "../lodging-tests/lodging-fake-db";

type DocData = Record<string, unknown>;

interface ArrayRemove {
  arrayRemove: unknown[];
}

function isArrayRemove(value: unknown): value is ArrayRemove {
  return typeof value === "object" && value !== null && "arrayRemove" in value;
}

export interface TransportFakeDbSeed {
  members: Record<string, DocData>;
  nonAccountMembers?: string[];
  transportation?: Record<string, DocData>;
}

type Filter = [string, unknown];

export function makeTransportFakeDb(seed: TransportFakeDbSeed) {
  const transportation = new Map(Object.entries(seed.transportation ?? {}));
  const tripUpdates: DocData[] = [];

  function entryRef(id: string) {
    return {
      id,
      delete: () => {
        transportation.delete(id);
        return Promise.resolve();
      },
      get: () =>
        Promise.resolve({
          data: () => transportation.get(id),
          exists: transportation.has(id),
          id,
        }),
      set: (data: DocData) => {
        transportation.set(id, { ...data });
        return Promise.resolve();
      },
      update: (data: DocData) => {
        const current = { ...(transportation.get(id) ?? {}) };
        for (const [key, value] of Object.entries(data)) {
          current[key] = isArrayRemove(value)
            ? ((current[key] as unknown[] | undefined) ?? []).filter(
                (item) => !value.arrayRemove.includes(item),
              )
            : value;
        }
        transportation.set(id, current);
        return Promise.resolve();
      },
    };
  }

  function query(filters: Filter[]) {
    return {
      get: () => {
        const ids = [...transportation.entries()]
          .filter(([, data]) =>
            filters.every(([field, value]) => data[field] === value),
          )
          .map(([id]) => id);
        return Promise.resolve({
          docs: ids.map((id) => ({
            data: () => transportation.get(id) ?? {},
            id,
            ref: entryRef(id),
          })),
          size: ids.length,
        });
      },
      where: (field: string, _op: "==", value: unknown) =>
        query([...filters, [field, value]]),
    };
  }

  const nonAccountIds = seed.nonAccountMembers ?? [];
  const tripRef = {
    collection: (name: string) => {
      if (name === "transportation") {
        return { doc: entryRef, ...query([]) };
      }
      const docs =
        name === "members"
          ? Object.fromEntries(
              Object.entries(seed.members).map(([id, data]) => [id, data]),
            )
          : Object.fromEntries(nonAccountIds.map((id) => [id, { id }]));
      return {
        doc: (id: string) => ({
          get: () =>
            Promise.resolve({ data: () => docs[id], exists: id in docs }),
        }),
        get: () =>
          Promise.resolve({ docs: Object.keys(docs).map((id) => ({ id })) }),
      };
    },
    id: "trip-1",
    update: (data: DocData) => {
      tripUpdates.push(data);
      return Promise.resolve();
    },
  };

  interface Writable {
    delete: () => Promise<void>;
    set: (data: DocData) => Promise<void>;
    update: (data: DocData) => Promise<void>;
  }

  const db = {
    collection: () => ({ doc: () => tripRef }),
    /** Reads run live; writes apply only once the callback resolves. */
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
        get: (ref) => ref.get(),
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
  };

  return { db, transportation, tripUpdates };
}
