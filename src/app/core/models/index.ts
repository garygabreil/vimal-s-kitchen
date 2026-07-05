export interface AppUser {
  name: string;
  username: string;
  role: 'admin' | 'staff';
}

export type Outlet = 'grill-land' | 'vimals-kitchen';

export interface MenuItem {
  id?: string;
  name: string;
  price: number;
  outlet?: Outlet;
  createdAt?: number;
}

export interface BillItem {
  menuItemId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export type BillStatus = 'unpaid' | 'paid' | 'partial';
export type BillingType = 'gst' | 'non-gst';
export type GstType = 'cgst_sgst' | 'igst';

export interface Bill {
  id?: string;
  billNo: string;
  outlet: Outlet;
  customerName?: string;
  items: BillItem[];
  billingType: BillingType;
  gstType?: GstType;
  gstPercent: number;
  customerGstin?: string;
  status: BillStatus;
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  taxTotal: number;
  total: number;
  createdAt?: number;
}
