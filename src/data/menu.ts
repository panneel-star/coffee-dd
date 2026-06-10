import { Product } from '../types';

export const STATIC_PRODUCTS: Product[] = [
  // COFFEE (Hot)
  {
    id: 'coffee-americano-hot',
    name: 'Americano (Hot)',
    price: 60,
    category: 'coffee_hot'
  },
  {
    id: 'coffee-latte-hot',
    name: 'Latte (Hot)',
    price: 70,
    category: 'coffee_hot'
  },
  {
    id: 'coffee-cappuccino-hot',
    name: 'Cappuccino (Hot)',
    price: 70,
    category: 'coffee_hot'
  },
  // COFFEE (Cold)
  {
    id: 'coffee-americano-cold',
    name: 'Americano (Cold)',
    price: 70,
    category: 'coffee_cold'
  },
  {
    id: 'coffee-latte-cold',
    name: 'Latte (Cold)',
    price: 80,
    category: 'coffee_cold'
  },
  {
    id: 'coffee-cappuccino-cold',
    name: 'Cappuccino (Cold)',
    price: 80,
    category: 'coffee_cold'
  },
  // COFFEE (Blen)
  {
    id: 'coffee-americano-blen',
    name: 'Americano (Blen)',
    price: 85,
    category: 'coffee_blended'
  },
  {
    id: 'coffee-latte-blen',
    name: 'Latte (Blen)',
    price: 95,
    category: 'coffee_blended'
  },
  {
    id: 'coffee-cappuccino-blen',
    name: 'Cappuccino (Blen)',
    price: 95,
    category: 'coffee_blended'
  },

  // MILK (Hot)
  {
    id: 'milk-fresh-hot',
    name: 'Fresh Milk (Hot)',
    price: 50,
    category: 'milk_hot'
  },
  {
    id: 'milk-cocoa-hot',
    name: 'Cocoa Milk (Hot)',
    price: 60,
    category: 'milk_hot'
  },
  {
    id: 'milk-greentea-hot',
    name: 'Green Tea Milk (Hot)',
    price: 65,
    category: 'milk_hot'
  },
  // MILK (Cold)
  {
    id: 'milk-fresh-cold',
    name: 'Fresh Milk (Cold)',
    price: 60,
    category: 'milk_cold'
  },
  {
    id: 'milk-cocoa-cold',
    name: 'Cocoa Milk (Cold)',
    price: 70,
    category: 'milk_cold'
  },
  {
    id: 'milk-greentea-cold',
    name: 'Green Tea Milk (Cold)',
    price: 75,
    category: 'milk_cold'
  },
  // MILK (Blen)
  {
    id: 'milk-fresh-blen',
    name: 'Fresh Milk (Blen)',
    price: 75,
    category: 'milk_blended'
  },
  {
    id: 'milk-cocoa-blen',
    name: 'Cocoa Milk (Blen)',
    price: 85,
    category: 'milk_blended'
  },
  {
    id: 'milk-greentea-blen',
    name: 'Green Tea Milk (Blen)',
    price: 90,
    category: 'milk_blended'
  },

  // CAKE
  {
    id: 'cake-croissant',
    name: 'Butter Croissant',
    price: 55,
    category: 'cake'
  },
  {
    id: 'cake-chocolate',
    name: 'Chocolate Fudge Cake',
    price: 85,
    category: 'cake'
  },
  {
    id: 'cake-strawberry',
    name: 'Strawberry Shortcake',
    price: 90,
    category: 'cake'
  }
];
