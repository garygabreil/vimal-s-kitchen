import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { MenuService } from '../../../core/services/menu.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OutletService } from '../../../core/services/outlet.service';
import { menuMatchesOutlet, outletLabel } from '../../../core/constants/outlets';
import { Pagination } from '../../../shared/pagination/pagination';
import { ListSearch } from '../../../shared/list-search/list-search';
import { PageLoading } from '../../../shared/page-loading/page-loading';
import { isDataLoading, loadSignal, orEmpty } from '../../../core/utils/loading-signal';
import { rowNumber as calcRowNumber } from '../../../core/utils/date-filter';
import {
  paginateItems,
  searchByFields,
  sortIconClass,
  sortItems,
  SortState,
  toggleSort,
} from '../../../core/utils/table-utils';

@Component({
  selector: 'app-menu-list',
  standalone: true,
  imports: [RouterLink, InrCurrencyPipe, Pagination, ListSearch, PageLoading],
  templateUrl: './menu-list.html',
})
export class MenuList {
  private readonly menuService = inject(MenuService);
  private readonly notify = inject(NotificationService);
  readonly outletService = inject(OutletService);
  readonly outletLabel = outletLabel;

  private readonly items = loadSignal(this.menuService.list());
  readonly loading = isDataLoading(this.items);
  readonly search = signal('');
  readonly sort = signal<SortState>({ key: 'name', direction: 'asc' });
  readonly pageSize = 10;
  readonly page = signal(1);

  readonly outletItems = computed(() =>
    orEmpty(this.items()).filter((m) => menuMatchesOutlet(m.outlet, this.outletService.outlet())),
  );

  readonly summary = computed(() => ({
    total: this.outletItems().length,
  }));

  readonly filtered = computed(() => {
    let rows = searchByFields(this.outletItems(), this.search(), [(m) => m.name]);
    return sortItems(rows, this.sort(), {
      name: (m) => m.name ?? '',
      price: (m) => m.price ?? 0,
    });
  });

  readonly paged = computed(() => paginateItems(this.filtered(), this.page(), this.pageSize));

  rowNumber(index: number): number {
    return calcRowNumber(this.page(), this.pageSize, index);
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  setSort(key: string): void {
    this.sort.update((s) => toggleSort(s, key));
    this.page.set(1);
  }

  sortIcon(key: string): string {
    return sortIconClass(key, this.sort());
  }

  async remove(id: string | undefined, name: string): Promise<void> {
    if (!id || !confirm(`Delete menu item "${name}"?`)) return;
    try {
      await this.menuService.remove(id);
      this.notify.success('Menu item deleted.');
    } catch (err) {
      this.notify.error((err as Error).message);
    }
  }
}
