import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Bill } from '../models';
import { outletBillPrefix } from '../constants/outlets';
import { FirestoreCrudService } from './firestore-crud.service';

@Injectable({ providedIn: 'root' })
export class BillService extends FirestoreCrudService<Bill> {
  constructor() {
    super('bills');
  }

  async nextBillNo(outlet: Bill['outlet']): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `${outletBillPrefix(outlet)}-${year}-`;
    const bills = await firstValueFrom(this.list());
    const seq = bills
      .filter((b) => b.billNo?.startsWith(prefix))
      .reduce((max, b) => {
        const num = parseInt(b.billNo.replace(prefix, ''), 10);
        return Number.isFinite(num) && num > max ? num : max;
      }, 0);
    return `${prefix}${String(seq + 1).padStart(4, '0')}`;
  }
}
