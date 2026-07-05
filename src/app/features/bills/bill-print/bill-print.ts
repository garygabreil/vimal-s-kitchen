import { Component, HostListener, inject, OnInit, signal, ViewEncapsulation } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BillService } from '../../../core/services/bill.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Bill } from '../../../core/models';
import { outletLabel } from '../../../core/constants/outlets';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { PageLoading } from '../../../shared/page-loading/page-loading';
import { isTypingTarget } from '../../../core/utils/focus-nav';

@Component({
  selector: 'app-bill-print',
  standalone: true,
  imports: [DatePipe, InrCurrencyPipe, PageLoading, RouterLink],
  templateUrl: './bill-print.html',
  styleUrl: './bill-print.scss',
  encapsulation: ViewEncapsulation.None,
})
export class BillPrint implements OnInit {
  private readonly billService = inject(BillService);
  private readonly notify = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly bill = signal<Bill | null>(null);
  readonly year = new Date().getFullYear();
  readonly outletLabel = outletLabel;

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      return;
    }
    try {
      const bill = await this.billService.getById(id);
      this.bill.set(bill);
      if (!bill) {
        this.notify.error('Bill not found.');
      }
    } catch (err) {
      this.notify.error((err as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  taxTotal(b: Bill): number {
    return b.taxTotal ?? (b.cgst ?? 0) + (b.sgst ?? 0) + (b.igst ?? 0);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.loading() || !this.bill()) return;
    if (isTypingTarget(event.target)) return;
    if (event.key === 'Enter' || (event.key.toLowerCase() === 'p' && (event.ctrlKey || event.metaKey))) {
      event.preventDefault();
      this.print();
    }
  }

  print(): void {
    window.print();
  }
}
