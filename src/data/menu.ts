import { Product, ProductCategory } from '../types';

export const STATIC_PRODUCTS: Product[] = [
  // ======================
  // COFFEE (HOT)
  // ======================
  {
    id: 'coffee-americano-hot',
    name: 'Americano (Hot)',
    price: 60,
    category: ProductCategory.COFFEE_HOT,
    image: '/images/americano-hot.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'coffee-latte-hot',
    name: 'Latte (Hot)',
    price: 70,
    category: ProductCategory.COFFEE_HOT,
    image: '/images/latte-hot.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'coffee-cappuccino-hot',
    name: 'Cappuccino (Hot)',
    price: 70,
    category: ProductCategory.COFFEE_HOT,
    image: '/images/cappuccino-hot.jpg',
    available: true,
    customizable: true
  },

  // ======================
  // COFFEE (ICE)
  // ======================
  {
    id: 'coffee-americano-ice',
    name: 'Americano (Ice)',
    price: 70,
    category: ProductCategory.COFFEE_ICE,
    image: '/images/americano-ice.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'coffee-latte-ice',
    name: 'Latte (Ice)',
    price: 80,
    category: ProductCategory.COFFEE_ICE,
    image: '/images/latte-ice.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'coffee-cappuccino-ice',
    name: 'Cappuccino (Ice)',
    price: 80,
    category: ProductCategory.COFFEE_ICE,
    image: '/images/cappuccino-ice.jpg',
    available: true,
    customizable: true
  },

  // ======================
  // COFFEE (BLENDED)
  // ======================
  {
    id: 'coffee-americano-blended',
    name: 'Americano (Blended)',
    price: 85,
    category: ProductCategory.COFFEE_BLENDED,
    image: '/images/americano-blended.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'coffee-latte-blended',
    name: 'Latte (Blended)',
    price: 95,
    category: ProductCategory.COFFEE_BLENDED,
    image: '/images/latte-blended.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'coffee-cappuccino-blended',
    name: 'Cappuccino (Blended)',
    price: 95,
    category: ProductCategory.COFFEE_BLENDED,
    image: '/images/cappuccino-blended.jpg',
    available: true,
    customizable: true
  },

  // ======================
  // MILK (HOT)
  // ======================
  {
    id: 'milk-fresh-hot',
    name: 'Fresh Milk (Hot)',
    price: 50,
    category: ProductCategory.MILK_HOT,
    image: '/images/freshmilk-hot.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'milk-cocoa-hot',
    name: 'Cocoa Milk (Hot)',
    price: 60,
    category: ProductCategory.MILK_HOT,
    image: '/images/cocoa-hot.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'milk-greentea-hot',
    name: 'Green Tea Milk (Hot)',
    price: 65,
    category: ProductCategory.MILK_HOT,
    image: '/images/greentea-hot.jpg',
    available: true,
    customizable: true
  },

  // ======================
  // MILK (ICE)
  // ======================
  {
    id: 'milk-fresh-ice',
    name: 'Fresh Milk (Ice)',
    price: 60,
    category: ProductCategory.MILK_ICE,
    image: '/images/freshmilk-ice.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'milk-cocoa-ice',
    name: 'Cocoa Milk (Ice)',
    price: 70,
    category: ProductCategory.MILK_ICE,
    image: '/images/cocoa-ice.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'milk-greentea-ice',
    name: 'Green Tea Milk (Ice)',
    price: 75,
    category: ProductCategory.MILK_ICE,
    image: '/images/greentea-ice.jpg',
    available: true,
    customizable: true
  },

  // ======================
  // MILK (BLENDED)
  // ======================
  {
    id: 'milk-fresh-blended',
    name: 'Fresh Milk (Blended)',
    price: 75,
    category: ProductCategory.MILK_BLENDED,
    image: '/images/freshmilk-blended.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'milk-cocoa-blended',
    name: 'Cocoa Milk (Blended)',
    price: 85,
    category: ProductCategory.MILK_BLENDED,
    image: '/images/cocoa-blended.jpg',
    available: true,
    customizable: true
  },
  {
    id: 'milk-greentea-blended',
    name: 'Green Tea Milk (Blended)',
    price: 90,
    category: ProductCategory.MILK_BLENDED,
    image: '/images/greentea-blended.jpg',
    available: true,
    customizable: true
  },

  // ======================
  // CAKE
  // ======================
  {
    id: 'cake-croissant',
    name: 'Butter Croissant',
    price: 55,
    category: ProductCategory.CAKE,
    image: '/images/croissant.jpg',
    available: true,
    customizable: false
  },
  {
    id: 'cake-chocolate',
    name: 'Chocolate Fudge Cake',
    price: 85,
    category: ProductCategory.CAKE,
    image: '/images/chocolate-cake.jpg',
    available: true,
    customizable: false
  },
  {
    id: 'cake-strawberry',
    name: 'Strawberry Shortcake',
    price: 90,
    category: ProductCategory.CAKE,
    image: '/images/strawberry-cake.jpg',
    available: true,
    customizable: false
  }
];