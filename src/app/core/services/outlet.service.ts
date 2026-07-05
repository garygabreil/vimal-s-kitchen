import { Injectable, computed, signal } from '@angular/core';
import { Outlet } from '../constants/outlets';

const STORAGE_KEY = 'rbs_selected_outlet';

@Injectable({ providedIn: 'root' })
export class OutletService {
  private readonly selected = signal<Outlet>(this.restore());

  readonly outlet = computed(() => this.selected());

  setOutlet(value: Outlet): void {
    this.selected.set(value);
    localStorage.setItem(STORAGE_KEY, value);
  }

  private restore(): Outlet {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === 'grill-land' || raw === 'vimals-kitchen') {
        return raw;
      }
    } catch {
      /* ignore */
    }
    return 'vimals-kitchen';
  }
}
