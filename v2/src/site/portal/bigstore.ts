// 큰 데이터(Figma에서 읽은 component.json 전체 · 레이어 포함, 수 MB) 저장소.
// localStorage(약 5MB)에 넣으면 넘치므로 브라우저 IndexedDB에 두고, 화면은 메모리에 올린 것을 바로 읽는다.
const DB = 'bss-ds-v2.big';
const STORE = 'blobs';
const cache = new Map<string, unknown>();

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const q = fn(db.transaction(STORE, mode).objectStore(STORE));
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}

/** 메모리에 올린 것 (없으면 null · loadBig로 먼저 올린다) */
export const getBig = <T = unknown>(id: string): T | null => (cache.get(id) as T) ?? null;

export async function putBig(id: string, data: unknown) {
  cache.set(id, data);
  try {
    await tx('readwrite', (s) => s.put(data, id));
  } catch {
    /* 저장 못 해도 이번 화면에서는 메모리로 동작 */
  }
}

/** 아직 메모리에 없는 것을 IndexedDB에서 올린다. 하나라도 새로 올렸으면 true */
export async function loadBig(ids: string[]): Promise<boolean> {
  let added = false;
  for (const id of ids) {
    if (cache.has(id)) continue;
    try {
      const v = await tx('readonly', (s) => s.get(id));
      if (v !== undefined) {
        cache.set(id, v);
        added = true;
      }
    } catch {
      /* IndexedDB를 못 쓰는 브라우저 */
    }
  }
  return added;
}

/** 전부 지우기 (데이터 버전이 바뀌어 포털 상태를 새로 시작할 때) */
export async function clearBig() {
  cache.clear();
  try {
    await tx('readwrite', (s) => s.clear());
  } catch {
    /* 무시 */
  }
}
