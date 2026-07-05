import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { BillService } from '../../../core/services/bill.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OutletService } from '../../../core/services/outlet.service';
import { outletLabel } from '../../../core/constants/outlets';
import { Pagination } from '../../../shared/pagination/pagination';
import { DayFilter } from '../../../shared/day-filter/day-filter';
import { ListSearch } from '../../../shared/list-search/list-search';
import { PageLoading } from '../../../shared/page-loading/page-loading';
import { isDataLoading, loadSignal, orEmpty } from '../../../core/utils/loading-signal';
import {
  applyDayFilter,
  DayFilterMode,
  rowNumber as calcRowNumber,
  todayDateInput,
} from '../../../core/utils/date-filter';
import {
  paginateItems,
  searchByFields,
  sortIconClass,
  sortItems,
  SortState,
  toggleSort,
} from '../../../core/utils/table-utils';

@Component({
  selector: 'app-bill-list',
  standalone: true,
  imports: [RouterLink, InrCurrencyPipe, Pagination, DayFilter, ListSearch, PageLoading],
  templateUrl: './bill-list.html',
})
export class BillList {
  private readonly billService = inject(BillService);
  private readonly notify = inject(NotificationService);
  readonly outletService = inject(OutletService);
  readonly outletLabel = outletLabel;

  private readonly bills = loadSignal(this.billService.list());
  readonly loading = isDataLoading(this.bills);
  readonly dayMode = signal<DayFilterMode>('today');
  readonly viewDate = signal(todayDateInput());
  readonly search = signal('');
  readonly sort = signal<SortState>({ key: 'createdAt', direction: 'desc' });
  readonly pageSize = 8;
  readonly page = signal(1);

  readonly dayFiltered = computed(() =>
    applyDayFilter(
      orEmpty(this.bills()).filter(
        (b) => (b.outlet ?? 'vimals-kitchen') === this.outletService.outlet(),
      ),
      (b) => b.createdAt,
      this.dayMode(),
      this.viewDate(),
    ),
  );

  readonly summary = computed(() => {
    const items = this.dayFiltered();
    return {
      total: items.length,
      billed: items.reduce((sum, b) => sum + (b.total ?? 0), 0),
    };
  });

  readonly filtered = computed(() => {
    let rows = searchByFields(this.dayFiltered(), this.search(), [
      (b) => b.billNo,
      (b) => b.customerName,
    ]);
    return sortItems(rows, this.sort(), {
      billNo: (b) => b.billNo ?? '',
      customer: (b) => b.customerName ?? '',
      total: (b) => b.total ?? 0,
      createdAt: (b) => b.createdAt ?? 0,
    });
  });

  readonly paged = computed(() => paginateItems(this.filtered(), this.page(), this.pageSize));

  rowNumber(index: number): number {
    return calcRowNumber(this.page(), this.pageSize, index);
  }

  onDayFilterChange(): void {
    this.page.set(1);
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

  async remove(id: string | undefined, billNo: string): Promise<void> {
    if (!id || !confirm(`Delete bill ${billNo}?`)) return;
    try {
      await this.billService.remove(id);
      this.notify.success('Bill deleted.');
    } catch (err) {
      this.notify.error((err as Error).message);
    }
  }
}
