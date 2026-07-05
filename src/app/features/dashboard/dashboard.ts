import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';
import { MenuService } from '../../core/services/menu.service';
import { BillService } from '../../core/services/bill.service';
import { OutletService } from '../../core/services/outlet.service';
import { outletLabel, menuMatchesOutlet } from '../../core/constants/outlets';
import { DayFilter } from '../../shared/day-filter/day-filter';
import { ListSearch } from '../../shared/list-search/list-search';
import { Pagination } from '../../shared/pagination/pagination';
import { PageLoading } from '../../shared/page-loading/page-loading';
import { isDataLoading, loadSignal, orEmpty } from '../../core/utils/loading-signal';
import {
  applyDayFilter,
  DayFilterMode,
  rowNumber as calcRowNumber,
  todayDateInput,
} from '../../core/utils/date-filter';
import {
  paginateItems,
  searchByFields,
  sortIconClass,
  sortItems,
  SortState,
  toggleSort,
} from '../../core/utils/table-utils';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, InrCurrencyPipe, DayFilter, ListSearch, Pagination, PageLoading],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly menuService = inject(MenuService);
  private readonly billService = inject(BillService);
  readonly outletService = inject(OutletService);

  private readonly menuItems = loadSignal(this.menuService.list());
  private readonly bills = loadSignal(this.billService.list());

  readonly loading = isDataLoading(this.menuItems, this.bills);
  readonly dayMode = signal<DayFilterMode>('today');
  readonly viewDate = signal(todayDateInput());
  readonly billsSearch = signal('');
  readonly billsSort = signal<SortState>({ key: 'createdAt', direction: 'desc' });
  readonly billsPage = signal(1);
  readonly pageSize = 5;
  readonly outletLabel = outletLabel;

  readonly outletMenu = computed(() =>
    orEmpty(this.menuItems()).filter((m) =>
      menuMatchesOutlet(m.outlet, this.outletService.outlet()),
    ),
  );

  readonly filteredBills = computed(() =>
    applyDayFilter(
      orEmpty(this.bills()).filter(
        (b) => (b.outlet ?? 'vimals-kitchen') === this.outletService.outlet(),
      ),
      (b) => b.createdAt,
      this.dayMode(),
      this.viewDate(),
    ),
  );

  readonly menuCount = computed(() => this.outletMenu().length);
  readonly billCount = computed(() => this.filteredBills().length);
  readonly totalBilled = computed(() =>
    this.filteredBills().reduce((sum, b) => sum + (b.total ?? 0), 0),
  );
  readonly gstTotal = computed(() =>
    this.filteredBills()
      .filter((b) => b.billingType === 'gst')
      .reduce((sum, b) => sum + this.billTaxTotal(b), 0),
  );

  readonly billsRows = computed(() => {
    const items = searchByFields(this.filteredBills(), this.billsSearch(), [
      (b) => b.billNo,
      (b) => b.customerName,
    ]);
    return sortItems(items, this.billsSort(), {
      billNo: (b) => b.billNo ?? '',
      customer: (b) => b.customerName ?? '',
      total: (b) => b.total ?? 0,
      createdAt: (b) => b.createdAt ?? 0,
    });
  });

  readonly pagedBills = computed(() =>
    paginateItems(this.billsRows(), this.billsPage(), this.pageSize),
  );

  setBillsSort(key: string): void {
    this.billsSort.update((s) => toggleSort(s, key));
    this.billsPage.set(1);
  }

  billsSortIcon(key: string): string {
    return sortIconClass(key, this.billsSort());
  }

  billsRowNumber(index: number): number {
    return calcRowNumber(this.billsPage(), this.pageSize, index);
  }

  onBillsSearch(value: string): void {
    this.billsSearch.set(value);
    this.billsPage.set(1);
  }

  private billTaxTotal(b: { taxTotal?: number; cgst?: number; sgst?: number; igst?: number }): number {
    return b.taxTotal ?? (b.cgst ?? 0) + (b.sgst ?? 0) + (b.igst ?? 0);
  }
}
