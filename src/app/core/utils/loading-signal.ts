import { computed, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, Observable, of } from 'rxjs';

/** Observable → signal that stays `undefined` until the first emission. */
export function loadSignal<T>(source: Observable<T>): Signal<T | undefined> {
  return toSignal(
    source.pipe(
      catchError((err) => {
        console.error('[loadSignal] Stream failed:', err);
        return of(undefined as T);
      }),
    ),
    { requireSync: false },
  );
}

export function orEmpty<T>(value: T[] | undefined): T[] {
  return value ?? [];
}

export function isDataLoading(...values: Signal<unknown | undefined>[]): Signal<boolean> {
  return computed(() => values.some((sig) => sig() === undefined));
}
