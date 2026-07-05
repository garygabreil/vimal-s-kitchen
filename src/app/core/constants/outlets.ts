export type Outlet = 'grill-land' | 'vimals-kitchen';

export interface OutletOption {
  id: Outlet;
  label: string;
  shortLabel: string;
  billPrefix: string;
}

export const OUTLETS: OutletOption[] = [
  { id: 'grill-land', label: 'Grill Land', shortLabel: 'GL', billPrefix: 'GL' },
  { id: 'vimals-kitchen', label: "Vimal's Kitchen", shortLabel: 'VK', billPrefix: 'VK' },
];

export function outletLabel(id: Outlet | string | undefined): string {
  return OUTLETS.find((o) => o.id === id)?.label ?? "Vimal's Kitchen";
}

export function outletBillPrefix(id: Outlet | string | undefined): string {
  return OUTLETS.find((o) => o.id === id)?.billPrefix ?? 'VK';
}

/** Legacy menu rows without outlet belong to Vimal's Kitchen. */
export function menuMatchesOutlet(itemOutlet: Outlet | undefined, selected: Outlet): boolean {
  const raw = itemOutlet as unknown;
  let resolved: Outlet;
  if (typeof raw === 'string') {
    resolved = raw as Outlet;
  } else if (raw && typeof raw === 'object' && 'id' in raw) {
    resolved = (raw as { id: Outlet }).id;
  } else {
    resolved = 'vimals-kitchen';
  }
  return resolved === selected;
}
