import { Injectable } from '@angular/core';
import { MenuItem } from '../models';
import { FirestoreCrudService } from './firestore-crud.service';

@Injectable({ providedIn: 'root' })
export class MenuService extends FirestoreCrudService<MenuItem> {
  constructor() {
    super('menuItems');
  }
}
