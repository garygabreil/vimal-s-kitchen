import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';
import { BillService } from '../../core/services/bill.service';
import { MenuService } from '../../core/services/menu.service';
import { OutletService } from '../../core/services/outlet.service';
import { menuMatchesOutlet, outletLabel } from '../../core/constants/outlets';
import { PageLoading } from '../../shared/page-loading/page-loading';
import { isDataLoading, loadSignal, orEmpty } from '../../core/utils/loading-signal';
import { isInDateRange, todayDateInput } from '../../core/utils/date-filter';

type ReportTab = 'revenue' | 'menu';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [FormsModule, InrCurrencyPipe, PageLoading],
  templateUrl: './reports.html',
})
export class Reports {
  private readonly billService = inject(BillService);
  private readonly menuService = inject(MenuService);
  readonly outletService = inject(OutletService);
  readonly outletLabel = outletLabel;

  private readonly bills = loadSignal(this.billService.list());
  private readonly menuItems = loadSignal(this.menuService.list());

  readonly loading = isDataLoading(this.bills, this.menuItems);
  readonly tab = signal<ReportTab>('revenue');
  readonly fromDate = signal(todayDateInput());
  readonly toDate = signal(todayDateInput());

  readonly outletBills = computed(() =>
    orEmpty(this.bills()).filter(
      (b) => (b.outlet ?? 'vimals-kitchen') === this.outletService.outlet(),
    ),
  );

  readonly revenueReport = computed(() => {
    const bills = this.outletBills().filter((b) =>
      isInDateRange(b.createdAt, this.fromDate(), this.toDate()),
    );
    return {
      count: bills.length,
      total: bills.reduce((s, b) => s + (b.total ?? 0), 0),
      gst: bills
        .filter((b) => b.billingType === 'gst')
        .reduce((s, b) => s + this.billTaxTotal(b), 0),
    };
  });

  readonly menuReport = computed(() => ({
    total: orEmpty(this.menuItems()).filter((m) =>
      menuMatchesOutlet(m.outlet, this.outletService.outlet()),
    ).length,
  }));

  setTab(value: ReportTab): void {
    this.tab.set(value);
  }

  private billTaxTotal(b: { taxTotal?: number; cgst?: number; sgst?: number; igst?: number }): number {
    return b.taxTotal ?? (b.cgst ?? 0) + (b.sgst ?? 0) + (b.igst ?? 0);
  }
}
