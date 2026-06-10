export type OrderStatus = 'preparing' | 'ready' | 'cancelled';
export type CategoryType = string;

export enum ProductCategory {
  COFFEE_HOT = 'coffee_hot',
  COFFEE_ICE = 'coffee_cold',
  COFFEE_BLENDED = 'coffee_blended',
  MILK_HOT = 'milk_hot',
  MILK_ICE = 'milk_cold',
  MILK_BLENDED = 'milk_blended',
  CAKE = 'cake'
}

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
  image?: string;
  available?: boolean;
  customizable?: boolean;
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
