import { inject } from '@angular/core';
import {
  CollectionReference,
  Firestore,
  addDoc,
  collection,
  deleteDoc,
  doc,
  docData,
  getDoc,
  getDocs,
  updateDoc,
} from '@angular/fire/firestore';
import { Observable, ReplaySubject } from 'rxjs';
import { omitUndefinedDeep } from '../utils/firestore-payload';

/**
 * Generic Firestore CRUD helper. Extend it with a concrete entity type and
 * collection name to get list/get/create/update/delete out of the box.
 */
export abstract class FirestoreCrudService<T extends { id?: string; createdAt?: number }> {
  protected readonly firestore = inject(Firestore);
  protected readonly ref: CollectionReference;
  private readonly listData$ = new ReplaySubject<T[]>(1);
  private listBootstrapped = false;

  protected constructor(protected readonly collectionName: string) {
    this.ref = collection(this.firestore, collectionName);
  }

  list(): Observable<T[]> {
    if (!this.listBootstrapped) {
      this.listBootstrapped = true;
      void this.reloadList();
    }
    return this.listData$.asObservable();
  }

  protected async reloadList(): Promise<void> {
    try {
      const snap = await getDocs(this.ref);
      const items = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as object) }) as T)
        .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      this.listData$.next(items);
    } catch (err) {
      console.error(`[Firestore] Failed to load "${this.collectionName}":`, err);
      this.listData$.next([]);
    }
  }

  get(id: string): Observable<T> {
    const ref = doc(this.firestore, `${this.collectionName}/${id}`);
    return docData(ref, { idField: 'id' }) as Observable<T>;
  }

  async getById(id: string): Promise<T | null> {
    const ref = doc(this.firestore, `${this.collectionName}/${id}`);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return null;
    }
    return { id: snap.id, ...(snap.data() as object) } as T;
  }

  async create(data: T): Promise<unknown> {
    const payload = omitUndefinedDeep({ ...data, createdAt: Date.now() } as T);
    delete (payload as { id?: string }).id;
    const result = await addDoc(this.ref, payload as Record<string, unknown>);
    await this.reloadList();
    return result;
  }

  async update(id: string, data: Partial<T>): Promise<void> {
    const ref = doc(this.firestore, `${this.collectionName}/${id}`);
    const payload = omitUndefinedDeep({ ...data });
    delete (payload as { id?: string }).id;
    await updateDoc(ref, payload as Record<string, unknown>);
    await this.reloadList();
  }

  async remove(id: string): Promise<void> {
    const ref = doc(this.firestore, `${this.collectionName}/${id}`);
    await deleteDoc(ref);
    await this.reloadList();
  }
}
