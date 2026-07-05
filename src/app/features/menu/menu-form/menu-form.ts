import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MenuService } from '../../../core/services/menu.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OutletService } from '../../../core/services/outlet.service';
import { OUTLETS, outletLabel } from '../../../core/constants/outlets';
import { FormKeyboardDirective } from '../../../shared/directives/form-keyboard.directive';
import { PageLoading } from '../../../shared/page-loading/page-loading';

@Component({
  selector: 'app-menu-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FormKeyboardDirective, PageLoading],
  templateUrl: './menu-form.html',
})
export class MenuForm {
  private readonly fb = inject(FormBuilder);
  private readonly menuService = inject(MenuService);
  readonly outletService = inject(OutletService);
  private readonly notify = inject(NotificationService);
  readonly outletLabel = outletLabel;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly id = this.route.snapshot.paramMap.get('id');
  readonly isEdit = !!this.id;
  readonly submitting = signal(false);
  readonly loading = signal(this.isEdit);

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0)]],
    outletScope: ['current' as 'current' | 'both', Validators.required],
  });

  constructor() {
    if (this.isEdit && this.id) {
      firstValueFrom(this.menuService.get(this.id))
        .then((item) => {
          this.form.patchValue({
            name: item.name,
            price: item.price,
          });
        })
        .catch((err) => this.notify.error((err as Error).message))
        .finally(() => this.loading.set(false));
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notify.error('Please enter item name and price.');
      return;
    }
    this.submitting.set(true);
    const { name, price } = this.form.getRawValue();
    const itemName = name.trim();
    const itemPrice = Number(price);
    if (!itemName || Number.isNaN(itemPrice) || itemPrice < 0) {
      this.notify.error('Please enter a valid item name and price.');
      this.submitting.set(false);
      return;
    }
    try {
      if (this.isEdit && this.id) {
        await this.menuService.update(this.id, {
          name: itemName,
          price: itemPrice,
          outlet: this.outletService.outlet(),
        });
        this.notify.success('Menu item updated.');
      } else {
        const targets =
          this.form.getRawValue().outletScope === 'both'
            ? OUTLETS.map((o) => o.id)
            : [this.outletService.outlet()];

        for (const outlet of targets) {
          await this.menuService.create({ name: itemName, price: itemPrice, outlet });
        }

        const message =
          targets.length > 1
            ? 'Menu item added to both outlets.'
            : `Menu item added to ${outletLabel(targets[0])}.`;
        this.notify.success(message);
      }
      await this.router.navigate(['/menu']);
    } catch (err) {
      this.notify.error((err as Error).message);
    } finally {
      this.submitting.set(false);
    }
  }
}
