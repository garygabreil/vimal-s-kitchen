import { AfterViewInit, Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BillService } from '../../../core/services/bill.service';
import { MenuService } from '../../../core/services/menu.service';
import { OutletService } from '../../../core/services/outlet.service';
import { NotificationService } from '../../../core/services/notification.service';
import { menuMatchesOutlet, outletLabel } from '../../../core/constants/outlets';
import { BillingType, BillItem, GstType } from '../../../core/models';
import { InrCurrencyPipe, formatInr } from '../../../shared/pipes/inr-currency.pipe';
import { SearchableSelect, SelectOption } from '../../../shared/searchable-select/searchable-select';
import { FormKeyboardDirective } from '../../../shared/directives/form-keyboard.directive';
import { PageLoading } from '../../../shared/page-loading/page-loading';
import { loadSignal, orEmpty } from '../../../core/utils/loading-signal';

@Component({
  selector: 'app-bill-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    InrCurrencyPipe,
    SearchableSelect,
    FormKeyboardDirective,
    PageLoading,
  ],
  templateUrl: './bill-form.html',
  styleUrl: './bill-form.scss',
})
export class BillForm implements OnInit, AfterViewInit {
  private readonly fb = inject(FormBuilder);
  private readonly billService = inject(BillService);
  private readonly menuService = inject(MenuService);
  readonly outletService = inject(OutletService);
  private readonly notify = inject(NotificationService);
  readonly outletLabel = outletLabel;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly menuItems = loadSignal(this.menuService.list());
  readonly id = this.route.snapshot.paramMap.get('id');
  readonly isEdit = !!this.id;
  readonly submitting = signal(false);
  readonly recordLoading = signal(this.isEdit);
  readonly formTick = signal(0);

  readonly loading = computed(() => this.isEdit && this.recordLoading());

  readonly outletMenu = computed(() =>
    orEmpty(this.menuItems()).filter((m) =>
      menuMatchesOutlet(m.outlet, this.outletService.outlet()),
    ),
  );

  readonly itemOptions = computed<SelectOption[]>(() =>
    this.outletMenu().map((m) => ({
      value: m.name,
      label: m.name,
      sublabel: formatInr(m.price),
      data: { menuItemId: m.id ?? '', unitPrice: m.price },
    })),
  );

  readonly form = this.fb.nonNullable.group({
    customerName: [''],
    billingType: ['non-gst' as BillingType, Validators.required],
    gstType: ['cgst_sgst' as GstType],
    gstPercent: [5, [Validators.min(0), Validators.max(28)]],
    items: this.fb.array([this.createItemRow()]),
  });

  constructor() {
    effect(() => {
      orEmpty(this.menuItems());
      if (this.isEdit && !this.recordLoading()) {
        this.hydrateItemPrices();
      }
    });
  }

  readonly totals = computed(() => {
    this.formTick();
    return this.calcTotals(this.form.getRawValue());
  });

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  ngOnInit(): void {
    this.form.valueChanges.subscribe(() => this.formTick.update((n) => n + 1));

    if (!this.isEdit) {
      this.ensureMinimumItems();
    }

    if (this.isEdit && this.id) {
      this.billService
        .getById(this.id)
        .then((bill) => {
          if (!bill) {
            throw new Error('Bill not found.');
          }
          this.items.clear();
          for (const item of bill.items ?? []) {
            this.items.push(this.createItemRow(this.normalizeBillItem(item)));
          }
          if (!this.items.length) {
            this.items.push(this.createItemRow());
          }
          this.form.patchValue({
            customerName: bill.customerName ?? '',
            billingType: bill.billingType,
            gstType: bill.gstType ?? 'cgst_sgst',
            gstPercent: bill.gstPercent,
          });
          this.hydrateItemPrices();
          this.formTick.update((n) => n + 1);
        })
        .catch((err) => this.notify.error((err as Error).message))
        .finally(() => this.recordLoading.set(false));
    }
  }

  ngAfterViewInit(): void {
    if (!this.isEdit) {
      setTimeout(() => this.focusItemInput(0), 0);
    }
  }

  private ensureMinimumItems(): void {
    if (this.items.length === 0) {
      this.items.push(this.createItemRow());
    }
  }

  createItemRow(data?: Partial<BillItem>) {
    const normalized = data ? this.normalizeBillItem(data) : null;
    return this.fb.nonNullable.group({
      menuItemId: [normalized?.menuItemId ?? ''],
      description: [normalized?.description ?? '', Validators.required],
      quantity: [normalized?.quantity ?? 1, [Validators.required, Validators.min(1)]],
      unitPrice: [normalized?.unitPrice ?? 0, [Validators.required, Validators.min(0)]],
    });
  }

  private normalizeBillItem(item: Partial<BillItem> & { price?: number }): BillItem {
    return {
      menuItemId: String(item.menuItemId ?? ''),
      description: String(item.description ?? '').trim().toUpperCase(),
      quantity: Math.max(1, Number(item.quantity ?? 1)),
      unitPrice: Number(item.unitPrice ?? item.price ?? 0),
    };
  }

  private hydrateItemPrices(): void {
    if (!this.outletMenu().length) {
      return;
    }
    for (let i = 0; i < this.items.length; i++) {
      const row = this.items.at(i);
      const description = String(row.get('description')?.value ?? '').trim();
      if (!description) {
        continue;
      }
      const currentPrice = Number(row.get('unitPrice')?.value);
      if (currentPrice > 0) {
        continue;
      }
      const menu = this.outletMenu().find(
        (m) => m.name.toLowerCase() === description.toLowerCase(),
      );
      if (menu) {
        row.patchValue({
          unitPrice: menu.price,
          menuItemId: menu.id ?? row.get('menuItemId')?.value ?? '',
        });
      }
    }
  }

  addItem(focusItem = false): void {
    this.items.push(this.createItemRow());
    if (focusItem) {
      const index = this.items.length - 1;
      setTimeout(() => this.focusItemInput(index), 0);
    }
  }

  removeItem(index: number): void {
    if (this.items.length > 1) {
      this.items.removeAt(index);
    }
    this.ensureMinimumItems();
  }

  itemValue(index: number): string {
    return this.items.at(index).get('description')?.value ?? '';
  }

  onItemValue(index: number, name: string): void {
    if (!name.trim()) {
      return;
    }
    const row = this.items.at(index);
    row.get('description')?.setValue(name);
    row.get('description')?.markAsDirty();
    this.applyMenuToRow(index, name);
  }

  onItemSelect(index: number, opt: SelectOption): void {
    this.applyMenuToRow(index, opt.value, opt.data);
  }

  private applyMenuToRow(
    index: number,
    name: string,
    data?: Record<string, unknown>,
  ): void {
    const row = this.items.at(index);
    const menu = this.outletMenu().find((m) => m.name.toLowerCase() === name.trim().toLowerCase());
    const unitPrice = (data?.['unitPrice'] as number) ?? menu?.price ?? row.get('unitPrice')?.value;
    const menuItemId = (data?.['menuItemId'] as string) ?? menu?.id ?? '';
    row.patchValue({
      description: name.trim().toUpperCase(),
      unitPrice,
      menuItemId,
    });
  }

  onPriceTab(index: number, event: KeyboardEvent): void {
    if (event.key !== 'Tab' || event.shiftKey || index !== this.items.length - 1) {
      return;
    }
    event.preventDefault();
    this.addItem(true);
  }

  private focusItemInput(index: number): void {
    document.getElementById(`bill-item-${index}`)?.focus();
  }

  lineTotal(index: number): number {
    const row = this.items.at(index).getRawValue();
    return (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
  }

  private calcTotals(raw: ReturnType<typeof this.form.getRawValue>) {
    const subtotal = raw.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    if (raw.billingType === 'gst') {
      const tax = (subtotal * raw.gstPercent) / 100;
      if (raw.gstType === 'igst') {
        igst = tax;
      } else {
        cgst = tax / 2;
        sgst = tax / 2;
      }
    }
    const taxTotal = cgst + sgst + igst;
    return { subtotal, cgst, sgst, igst, taxTotal, total: subtotal + taxTotal };
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    const raw = this.form.getRawValue();
    const totals = this.calcTotals(raw);
    const outlet = this.outletService.outlet();
    const payload = {
      outlet,
      billingType: raw.billingType,
      gstPercent: raw.billingType === 'gst' ? raw.gstPercent : 0,
      items: raw.items.map((i) => ({
        description: i.description,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        ...(i.menuItemId ? { menuItemId: i.menuItemId } : {}),
      })),
      ...totals,
      ...(raw.customerName.trim() ? { customerName: raw.customerName.trim() } : {}),
      ...(raw.billingType === 'gst' && raw.gstType ? { gstType: raw.gstType } : {}),
      ...(!this.isEdit ? { status: 'unpaid' as const } : {}),
    };
    try {
      if (this.isEdit && this.id) {
        await this.billService.update(this.id, payload);
        this.notify.success('Bill updated.');
      } else {
        const billNo = await this.billService.nextBillNo(outlet);
        await this.billService.create({ ...payload, billNo } as never);
        this.notify.success('Bill created.');
      }
      await this.router.navigate(['/bills']);
    } catch (err) {
      this.notify.error((err as Error).message);
    } finally {
      this.submitting.set(false);
    }
  }
}
