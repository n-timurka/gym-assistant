import { computed, ref, type Ref } from 'vue';
import {
  Collections,
  type AuthError,
  type AuthUser,
  type FirestoreDocument,
  type QueryOptions,
} from '@/types/firebase.types';

interface CollectionMockState<T extends FirestoreDocument = FirestoreDocument> {
  documents: Ref<T[]>;
  document: Ref<T | null>;
  loading: Ref<boolean>;
  error: Ref<string | null>;
  getAllResult?: T[] | ((options?: QueryOptions) => T[] | Promise<T[]>);
  getByIdResult?: T | null | ((id: string) => T | null | Promise<T | null>);
  onCreate?: (data: Omit<T, 'id'>) => string | null | Promise<string | null>;
  onUpdate?: (id: string, data: Partial<Omit<T, 'id'>>) => boolean | Promise<boolean>;
  onRemove?: (id: string) => boolean | Promise<boolean>;
  subscribers: Set<(docs: T[]) => void>;
}

const collectionStates = new Map<Collections, CollectionMockState>();

function getCollectionState<T extends FirestoreDocument>(
  collectionName: Collections,
): CollectionMockState<T> {
  let state = collectionStates.get(collectionName);
  if (!state) {
    state = {
      documents: ref<FirestoreDocument[]>([]),
      document: ref<FirestoreDocument | null>(null),
      loading: ref(false),
      error: ref<string | null>(null),
      subscribers: new Set(),
    };
    collectionStates.set(collectionName, state);
  }
  return state as unknown as CollectionMockState<T>;
}

const authCurrentUser = ref<AuthUser | null>(null);
const authLoading = ref(false);
const authError = ref<string | null>(null);
const authInitialized = ref(true);

export function setMockAuthUser(user: AuthUser | null) {
  authCurrentUser.value = user;
}

export function setMockCollection<T extends FirestoreDocument>(
  collectionName: Collections,
  docs: T[],
  options?: {
    document?: T | null;
    loading?: boolean;
    error?: string | null;
    getAllResult?: T[] | ((queryOpts?: QueryOptions) => T[] | Promise<T[]>);
    getByIdResult?: T | null | ((id: string) => T | null | Promise<T | null>);
    onCreate?: (data: Omit<T, 'id'>) => string | null | Promise<string | null>;
    onUpdate?: (id: string, data: Partial<Omit<T, 'id'>>) => boolean | Promise<boolean>;
    onRemove?: (id: string) => boolean | Promise<boolean>;
  },
) {
  const state = getCollectionState<T>(collectionName);
  state.documents.value = docs;
  if (options?.document !== undefined) state.document.value = options.document;
  if (options?.loading !== undefined) state.loading.value = options.loading;
  if (options?.error !== undefined) state.error.value = options.error;
  state.getAllResult = options?.getAllResult;
  state.getByIdResult = options?.getByIdResult;
  state.onCreate = options?.onCreate;
  state.onUpdate = options?.onUpdate;
  state.onRemove = options?.onRemove;

  state.subscribers.forEach((cb) => cb(docs));
}

export function resetComponentMocks() {
  Object.values(Collections).forEach((col) => {
    const state = getCollectionState(col);
    state.documents.value = [];
    state.document.value = null;
    state.loading.value = false;
    state.error.value = null;
    state.getAllResult = undefined;
    state.getByIdResult = undefined;
    state.onCreate = undefined;
    state.onUpdate = undefined;
    state.onRemove = undefined;
    state.subscribers.clear();
  });
  authCurrentUser.value = null;
  authLoading.value = false;
  authError.value = null;
  authInitialized.value = true;
}

export function useFirebase<T extends FirestoreDocument>(collectionName: Collections) {
  const state = getCollectionState<T>(collectionName);

  const getAll = async (options?: QueryOptions): Promise<T[]> => {
    if (typeof state.getAllResult === 'function') {
      const res = await state.getAllResult(options);
      state.documents.value = res;
      return res;
    }
    if (state.getAllResult !== undefined) {
      state.documents.value = state.getAllResult;
      return state.getAllResult;
    }
    return state.documents.value;
  };

  const getById = async (id: string): Promise<T | null> => {
    if (typeof state.getByIdResult === 'function') {
      const res = await state.getByIdResult(id);
      state.document.value = res;
      return res;
    }
    if (state.getByIdResult !== undefined) {
      state.document.value = state.getByIdResult;
      return state.getByIdResult;
    }
    const found = state.documents.value.find((d) => String(d.id) === String(id)) ?? null;
    state.document.value = found;
    return found;
  };

  const create = async (data: Omit<T, 'id'>): Promise<string | null> => {
    if (state.onCreate) {
      return state.onCreate(data);
    }
    const id = `mock-${Date.now()}`;
    state.documents.value = [...state.documents.value, { id, ...data } as T];
    state.subscribers.forEach((cb) => cb(state.documents.value));
    return id;
  };

  const update = async (id: string, data: Partial<Omit<T, 'id'>>): Promise<boolean> => {
    if (state.onUpdate) {
      return state.onUpdate(id, data);
    }
    state.documents.value = state.documents.value.map((d) =>
      String(d.id) === String(id) ? { ...d, ...data } : d,
    );
    if (state.document.value && String(state.document.value.id) === String(id)) {
      state.document.value = { ...state.document.value, ...data };
    }
    state.subscribers.forEach((cb) => cb(state.documents.value));
    return true;
  };

  const remove = async (id: string): Promise<boolean> => {
    if (state.onRemove) {
      return state.onRemove(id);
    }
    state.documents.value = state.documents.value.filter((d) => String(d.id) !== String(id));
    state.subscribers.forEach((cb) => cb(state.documents.value));
    return true;
  };

  const subscribe = (_options?: QueryOptions, callback?: (docs: T[]) => void) => {
    if (callback) {
      state.subscribers.add(callback);
      callback(state.documents.value);
    }
    return () => {
      if (callback) {
        state.subscribers.delete(callback);
      }
    };
  };

  const subscribeToDocument = (id: string, callback?: (doc: T | null) => void) => {
    const found = state.documents.value.find((d) => String(d.id) === String(id)) ?? state.document.value;
    if (callback) callback(found ?? null);
    return () => {};
  };

  return {
    documents: state.documents,
    document: state.document,
    loading: state.loading,
    error: state.error,
    getAll,
    getById,
    create,
    update,
    remove,
    subscribe,
    subscribeToDocument,
  };
}

export function useAuth() {
  const isAuthenticated = computed(() => authCurrentUser.value !== null);

  const login = async (): Promise<{ success: boolean; error?: AuthError }> => ({
    success: true,
  });
  const signup = async (): Promise<{ success: boolean; error?: AuthError }> => ({
    success: true,
  });
  const logout = async (): Promise<{ success: boolean; error?: AuthError }> => {
    authCurrentUser.value = null;
    return { success: true };
  };
  const resetPassword = async (): Promise<{ success: boolean; error?: AuthError }> => ({
    success: true,
  });
  const clearError = () => {
    authError.value = null;
  };

  return {
    currentUser: authCurrentUser,
    loading: authLoading,
    error: authError,
    isAuthenticated,
    authInitialized,
    login,
    signup,
    logout,
    resetPassword,
    clearError,
  };
}
