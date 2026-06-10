export type OrderStatus = 'preparing' | 'ready' | 'cancelled';
export type CategoryType = string;

export interface Category {
  id: string;
  name: string;
  parentGroup: 'coffee' | 'milk' | 'cake' | 'other';
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: CategoryType;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string; // Document ID
  orderNumber: number;
  status: OrderStatus;
  note: string;
  items: OrderItem[];
  createdAt: number; // TS or number
  updatedAt?: number;
  cancelledReason?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: 'admin' | 'staff' | 'customer';
  displayName?: string;
}
