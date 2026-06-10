import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, signInWithEmailAndPassword, signOut as fbSignOut, User } from 'firebase/auth';
import { 
  getFirestore, 
  Firestore, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  collection, 
  query, 
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  getDocFromServer
} from 'firebase/firestore';
import { Order, OrderStatus, Product, Category, UserProfile, CategoryType } from './types';
import firebaseConfig from './firebase-applet-config.json';
import { STATIC_PRODUCTS } from './data/menu';

// 1. Operation & Error Types according to Firebase Integration Skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

// 2. State & Initialization Check
export const isFirebaseEnabled = 
  firebaseConfig.projectId && 
  firebaseConfig.projectId !== 'PLACEHOLDER_PROJECT_ID' && 
  firebaseConfig.apiKey !== 'PLACEHOLDER_API_KEY';

let app: FirebaseApp | null = null;
export let db: Firestore | null = null;
export let auth: Auth | null = null;

if (isFirebaseEnabled) {
  try {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApp();
    }
    db = getFirestore(app);
    auth = getAuth(app);
    
    // Validate connection on startup (Phase requirement from skill)
    const testConnection = async () => {
      try {
        if (db) {
          await getDocFromServer(doc(db, '_connection_test', 'startup'));
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.warn("Firebase client is currently offline. Real-time changes may be queued.");
        }
      }
    };
    testConnection();
  } catch (err) {
    console.error("Failed to initialize real Firebase services. Falling back to local mode.", err);
  }
}

// Global firestore error mapper
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ----------------------------------------------------
// LOCAL STORAGE FALLBACK SERVICE (For Instant Sandbox Verification)
// ----------------------------------------------------
const LOCAL_ORDERS_KEY = 'coffee_shop_orders_local';
const LOCAL_USER_KEY = 'coffee_shop_user_local';
const LOCAL_PRODUCTS_KEY = 'coffee_shop_products_local';

// Setup Mock Listeners
type ListenerCallback = (orders: Order[]) => void;
const mockListeners: Set<ListenerCallback> = new Set();

export const STATIC_CATEGORIES: Category[] = [
  { id: 'coffee_hot', name: '☕ Coffee (Hot)', parentGroup: 'coffee' },
  { id: 'coffee_cold', name: '❄️ Coffee (Cold)', parentGroup: 'coffee' },
  { id: 'coffee_blended', name: '🌀 Coffee (Blended)', parentGroup: 'coffee' },
  { id: 'milk_hot', name: '🥛 Milk (Hot)', parentGroup: 'milk' },
  { id: 'milk_cold', name: '❄️ Milk (Cold)', parentGroup: 'milk' },
  { id: 'milk_blended', name: '🌀 Milk (Blended)', parentGroup: 'milk' },
  { id: 'cake', name: '🍰 Cake', parentGroup: 'cake' }
];

const LOCAL_CATEGORIES_KEY = 'coffee_shop_categories_local';

type CategoryListenerCallback = (categories: Category[]) => void;
const mockCategoryListeners: Set<CategoryListenerCallback> = new Set();

export function loadLocalCategories(): Category[] {
  try {
    const raw = localStorage.getItem(LOCAL_CATEGORIES_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_CATEGORIES_KEY, JSON.stringify(STATIC_CATEGORIES));
      return STATIC_CATEGORIES;
    }
    return JSON.parse(raw) as Category[];
  } catch {
    return STATIC_CATEGORIES;
  }
}

export function saveLocalCategories(categories: Category[]) {
  localStorage.setItem(LOCAL_CATEGORIES_KEY, JSON.stringify(categories));
  mockCategoryListeners.forEach(listener => {
    try {
      listener([...categories]);
    } catch (e) {
      console.error(e);
    }
  });
}

type ProductListenerCallback = (products: Product[]) => void;
const mockProductListeners: Set<ProductListenerCallback> = new Set();

function loadLocalProducts(): Product[] {
  try {
    const raw = localStorage.getItem(LOCAL_PRODUCTS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(STATIC_PRODUCTS));
      return STATIC_PRODUCTS;
    }
    const parsed = JSON.parse(raw) as Product[];
    // Check if any product has an obsolete category to trigger refresh
    const hasObsolete = parsed.some(p => p.category === ('coffee' as any) || p.category === ('milk' as any));
    if (hasObsolete) {
      localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(STATIC_PRODUCTS));
      return STATIC_PRODUCTS;
    }
    return parsed;
  } catch {
    return STATIC_PRODUCTS;
  }
}

function saveLocalProducts(products: Product[]) {
  localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));
  mockProductListeners.forEach(listener => {
    try {
      listener([...products]);
    } catch (e) {
      console.error(e);
    }
  });
}

function loadLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) {
      // Seed an initial mock order for gorgeous visual layout
      const initial: Order[] = [
        {
          id: 'order-1001',
          orderNumber: 1001,
          status: 'preparing',
          note: 'ขอหวานน้อย ทานที่ร้านครับ',
          items: [
            { productId: 'coffee-latte', productName: 'Latte', quantity: 2, price: 70 }
          ],
          createdAt: Date.now() - 3 * 60000 // 3 mins ago
        },
        {
          id: 'order-1002',
          orderNumber: 1002,
          status: 'ready',
          note: 'กลับบ้าน ไม่ใส่หลอด',
          items: [
            { productId: 'coffee-americano', productName: 'Americano', quantity: 1, price: 60 },
            { productId: 'bakery-croissant', productName: 'Croissant', quantity: 2, price: 55 }
          ],
          createdAt: Date.now() - 10 * 60000 // 10 mins ago
        }
      ];
      localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveLocalOrders(orders: Order[]) {
  localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
  // Notify all active listeners
  mockListeners.forEach(listener => {
    try {
      listener([...orders]);
    } catch (e) {
      console.error(e);
    }
  });
}

function getNextOrderNumberLocal(orders: Order[]): number {
  if (orders.length === 0) return 1001;
  const max = Math.max(...orders.map(o => o.orderNumber));
  return max >= 1001 ? max + 1 : 1001;
}

// ----------------------------------------------------
// UNIFIED BUSINESS API INTERFACE (Firebase is used if available, else LocalStorage)
// ----------------------------------------------------

export async function createOrder(items: { productId: string; productName: string; quantity: number; price: number; }[], note: string): Promise<Order> {
  const normalizedItems = items.map(item => ({
    productId: item.productId,
    productName: item.productName,
    quantity: item.quantity,
    price: item.price
  }));

  if (isFirebaseEnabled && db) {
    const path = 'orders';
    try {
      // In Firestore, to get next orderNumber safely without complex counter entity,
      // we can fetch orders ordered by orderNumber desc limit 1, or use random transaction.
      // Since it's a client-first free-tier app, we can run a quick read block.
      const ordersCol = collection(db, 'orders');
      const q = query(ordersCol, orderBy('orderNumber', 'desc'), where('orderNumber', '>=', 1001));
      const querySnap = await getDocs(q);
      let nextNum = 1001;
      if (!querySnap.empty) {
        const topOrder = querySnap.docs[0].data();
        nextNum = (topOrder.orderNumber || 1000) + 1;
      }

      const orderId = `order-${nextNum}`;
      const newOrder: any = {
        orderNumber: nextNum,
        status: 'preparing' as OrderStatus,
        note: note || '',
        items: normalizedItems,
        createdAt: Timestamp.now() // Firestore native Timestamp
      };

      await setDoc(doc(db, 'orders', orderId), newOrder);
      
      // Return order mapped to App format
      return {
        id: orderId,
        orderNumber: nextNum,
        status: 'preparing',
        note: note || '',
        items: normalizedItems,
        createdAt: Date.now()
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  } else {
    // LocalStorage fallback
    const orders = loadLocalOrders();
    const nextNum = getNextOrderNumberLocal(orders);
    const orderId = `local-order-${nextNum}`;
    const newOrder: Order = {
      id: orderId,
      orderNumber: nextNum,
      status: 'preparing',
      note: note || '',
      items: normalizedItems,
      createdAt: Date.now()
    };
    orders.push(newOrder);
    saveLocalOrders(orders);
    return newOrder;
  }
}

export async function getOrder(orderNumber: number): Promise<Order | null> {
  if (isFirebaseEnabled && db) {
    const path = `orders`;
    try {
      const ordersCol = collection(db, 'orders');
      const q = query(ordersCol, where('orderNumber', '==', orderNumber));
      const querySnap = await getDocs(q);
      if (querySnap.empty) return null;
      
      const snapDoc = querySnap.docs[0];
      const data = snapDoc.data();
      return {
        id: snapDoc.id,
        orderNumber: data.orderNumber,
        status: data.status,
        note: data.note,
        items: data.items || [],
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : (data.createdAt || Date.now()),
        updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : data.updatedAt,
        cancelledReason: data.cancelledReason
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  } else {
    const orders = loadLocalOrders();
    const found = orders.find(o => o.orderNumber === orderNumber);
    return found || null;
  }
}

// Real-time tracking of a single order
export function subscribeToOrder(orderNumber: number, onUpdate: (order: Order | null) => void, onError: (err: any) => void): () => void {
  if (isFirebaseEnabled && db) {
    const path = `orders`;
    const q = query(collection(db, 'orders'), where('orderNumber', '==', orderNumber));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        onUpdate(null);
      } else {
        const snapDoc = snapshot.docs[0];
        const data = snapDoc.data();
        onUpdate({
          id: snapDoc.id,
          orderNumber: data.orderNumber,
          status: data.status,
          note: data.note,
          items: data.items || [],
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : (data.createdAt || Date.now()),
          updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : data.updatedAt,
          cancelledReason: data.cancelledReason
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
      onError(error);
    });
    return unsubscribe;
  } else {
    // LocalStorage simulation with instant notification
    const checkAndNotify = () => {
      const orders = loadLocalOrders();
      const found = orders.find(o => o.orderNumber === orderNumber) || null;
      onUpdate(found);
    };

    checkAndNotify(); // initial fire

    const mockListener = () => {
      checkAndNotify();
    };
    mockListeners.add(mockListener);

    return () => {
      mockListeners.delete(mockListener);
    };
  }
}

// Real-time tracking of all orders for dashboard
export function subscribeToAllOrders(onUpdate: (orders: Order[]) => void, onError: (err: any) => void): () => void {
  if (isFirebaseEnabled && db) {
    const path = `orders`;
    const q = query(collection(db, 'orders'), orderBy('orderNumber', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersList: Order[] = snapshot.docs.map(snapDoc => {
        const data = snapDoc.data();
        return {
          id: snapDoc.id,
          orderNumber: data.orderNumber,
          status: data.status,
          note: data.note,
          items: data.items || [],
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : (data.createdAt || Date.now()),
          updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : data.updatedAt,
          cancelledReason: data.cancelledReason
        };
      });
      onUpdate(ordersList);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
      onError(error);
    });
    return unsubscribe;
  } else {
    // LocalStorage real-time simulation
    const deliver = () => {
      onUpdate(loadLocalOrders().reverse()); // Show newest first in staff lists
    };
    deliver(); // Initial deliver

    const mockListener = () => {
      deliver();
    };
    mockListeners.add(mockListener);
    return () => {
      mockListeners.delete(mockListener);
    };
  }
}

export async function updateOrderStatus(id: string, status: OrderStatus, cancelledReason?: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    const path = `orders/${id}`;
    try {
      const docRef = doc(db, 'orders', id);
      const updateData: any = {
        status,
        updatedAt: Timestamp.now()
      };
      if (status === 'cancelled' && cancelledReason) {
        updateData.cancelledReason = cancelledReason;
      }
      await updateDoc(docRef, updateData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const orders = loadLocalOrders();
    const idx = orders.findIndex(o => o.id === id);
    if (idx !== -1) {
      orders[idx].status = status;
      orders[idx].updatedAt = Date.now();
      if (status === 'cancelled' && cancelledReason) {
        orders[idx].cancelledReason = cancelledReason;
      }
      saveLocalOrders(orders);
    }
  }
}

// Menu fetching
export async function getProducts(): Promise<Product[]> {
  if (isFirebaseEnabled && db) {
    try {
      const q = query(collection(db, 'products'), orderBy('name', 'asc'));
      const querySnap = await getDocs(q);
      if (querySnap.empty) {
        // Seed first
        for (const item of STATIC_PRODUCTS) {
          await setDoc(doc(db, 'products', item.id), item);
        }
        return STATIC_PRODUCTS;
      }
      return querySnap.docs.map(snapDoc => {
        const data = snapDoc.data();
        return {
          id: snapDoc.id,
          name: data.name || '',
          price: Number(data.price) || 0,
          category: (data.category || 'coffee_hot') as CategoryType
        };
      });
    } catch {
      return STATIC_PRODUCTS;
    }
  } else {
    return loadLocalProducts();
  }
}

export function subscribeToProducts(onUpdate: (products: Product[]) => void, onError: (err: any) => void): () => void {
  if (isFirebaseEnabled && db) {
    const path = 'products';
    const q = query(collection(db, 'products'));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        onUpdate(STATIC_PRODUCTS);
        // Concurrently populate Firestore database
        for (const item of STATIC_PRODUCTS) {
          try {
            await setDoc(doc(db!, 'products', item.id), item);
          } catch (e) {
            console.error('Error seeding products:', e);
          }
        }
      } else {
        const prodList: Product[] = snapshot.docs.map(snapDoc => {
          const data = snapDoc.data();
          return {
            id: snapDoc.id,
            name: data.name || '',
            price: Number(data.price) || 0,
            category: (data.category || 'coffee_hot') as CategoryType
          };
        });
        // Sort alphabetically by name
        prodList.sort((a, b) => a.name.localeCompare(b.name, 'th'));
        onUpdate(prodList);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
      onError(error);
    });
    return unsubscribe;
  } else {
    const deliver = () => {
      onUpdate(loadLocalProducts());
    };
    deliver();
    const mockListener = () => {
      deliver();
    };
    mockProductListeners.add(mockListener);
    return () => {
      mockProductListeners.delete(mockListener);
    };
  }
}

export async function addProduct(product: Omit<Product, 'id'>): Promise<void> {
  const cleanCategory = product.category;
  const id = `${cleanCategory}-${Date.now()}`;
  const newProduct: Product = { id, ...product };

  if (isFirebaseEnabled && db) {
    const path = `products/${id}`;
    try {
      await setDoc(doc(db, 'products', id), newProduct);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const products = loadLocalProducts();
    products.push(newProduct);
    saveLocalProducts(products);
  }
}

export async function updateProduct(id: string, updatedParams: Partial<Product>): Promise<void> {
  if (isFirebaseEnabled && db) {
    const path = `products/${id}`;
    try {
      await updateDoc(doc(db, 'products', id), updatedParams as any);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const products = loadLocalProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx !== -1) {
      products[idx] = { ...products[idx], ...updatedParams };
      saveLocalProducts(products);
    }
  }
}

export async function deleteProduct(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    const path = `products/${id}`;
    try {
      await deleteDoc(doc(db, 'products', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  } else {
    const products = loadLocalProducts();
    const filtered = products.filter(p => p.id !== id);
    saveLocalProducts(filtered);
  }
}

export function subscribeToCategories(onUpdate: (categories: Category[]) => void, onError: (err: any) => void): () => void {
  if (isFirebaseEnabled && db) {
    const path = 'categories';
    const q = query(collection(db, 'categories'));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        onUpdate(STATIC_CATEGORIES);
        // Concurrently populate Firestore database
        for (const item of STATIC_CATEGORIES) {
          try {
            await setDoc(doc(db!, 'categories', item.id), item);
          } catch (e) {
            console.error('Error seeding categories:', e);
          }
        }
      } else {
        const catList: Category[] = snapshot.docs.map(snapDoc => {
          const data = snapDoc.data();
          return {
            id: snapDoc.id,
            name: data.name || '',
            parentGroup: (data.parentGroup || 'other') as any
          };
        });
        onUpdate(catList);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
      onError(error);
    });
    return unsubscribe;
  } else {
    const deliver = () => {
      onUpdate(loadLocalCategories());
    };
    deliver();
    const mockListener = () => {
      deliver();
    };
    mockCategoryListeners.add(mockListener);
    return () => {
      mockCategoryListeners.delete(mockListener);
    };
  }
}

export async function addCategory(category: Category): Promise<void> {
  if (isFirebaseEnabled && db) {
    const path = `categories/${category.id}`;
    try {
      await setDoc(doc(db, 'categories', category.id), category);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const categories = loadLocalCategories();
    if (!categories.some(c => c.id === category.id)) {
      categories.push(category);
      saveLocalCategories(categories);
    }
  }
}

export async function updateCategory(id: string, updatedParams: Partial<Category>): Promise<void> {
  if (isFirebaseEnabled && db) {
    const path = `categories/${id}`;
    try {
      await updateDoc(doc(db, 'categories', id), updatedParams as any);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const categories = loadLocalCategories();
    const idx = categories.findIndex(c => c.id === id);
    if (idx !== -1) {
      categories[idx] = { ...categories[idx], ...updatedParams };
      saveLocalCategories(categories);
    }
  }
}

export async function deleteCategory(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    const path = `categories/${id}`;
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  } else {
    const categories = loadLocalCategories();
    const filtered = categories.filter(c => c.id !== id);
    saveLocalCategories(filtered);
  }
}

// ----------------------------------------------------
// LOCAL AUTH SERVICE FOR GUESTS/STAFF/ADMIN
// ----------------------------------------------------
export interface AuthUser {
  uid: string;
  email: string;
  role: 'admin' | 'staff';
  displayName: string;
}

export async function localLogin(email: string, password?: string): Promise<AuthUser> {
  // Check input values
  const cleanEmail = email.trim().toLowerCase();
  
  if (isFirebaseEnabled && auth) {
    try {
      // Standard email & password firebase login
      const credentials = await signInWithEmailAndPassword(auth, cleanEmail, password || '');
      // Check user record roles
      let role: 'admin' | 'staff' = 'staff';
      if (cleanEmail.includes('admin')) {
        role = 'admin';
      }
      
      const userDocRef = doc(db!, 'users', credentials.user.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        const d = userDoc.data();
        if (d.role === 'admin' || d.role === 'staff') {
          role = d.role;
        }
      } else {
        // Create user record
        await setDoc(userDocRef, {
          email: cleanEmail,
          role: role,
          displayName: credentials.user.displayName || cleanEmail.split('@')[0],
          photoURL: credentials.user.photoURL || ''
        });
      }

      return {
        uid: credentials.user.uid,
        email: cleanEmail,
        role: role,
        displayName: credentials.user.displayName || cleanEmail.split('@')[0]
      };
    } catch (error) {
      console.error(error);
      throw new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง (Unauthorized)");
    }
  } else {
    // Local fallback accounts
    if (cleanEmail === 'admin@coffeeshop.com') {
      const user: AuthUser = {
        uid: 'local-admin-uid',
        email: cleanEmail,
        role: 'admin',
        displayName: 'บุคลากร Admin'
      };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
      return user;
    } else if (cleanEmail === 'staff@coffeeshop.com') {
      const user: AuthUser = {
        uid: 'local-staff-uid',
        email: cleanEmail,
        role: 'staff',
        displayName: 'พนักงานบาริสต้า'
      };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
      return user;
    } else {
      throw new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง (โปรดทดลองใช้ admin@coffeeshop.com หรือ staff@coffeeshop.com)");
    }
  }
}

export async function localLogout(): Promise<void> {
  if (isFirebaseEnabled && auth) {
    await fbSignOut(auth);
  } else {
    localStorage.removeItem(LOCAL_USER_KEY);
  }
}

export function getCurrentUserLocal(): AuthUser | null {
  if (isFirebaseEnabled && auth) {
    const user = auth.currentUser;
    if (!user) return null;
    let role: 'admin' | 'staff' = 'staff';
    if (user.email?.includes('admin')) {
      role = 'admin';
    }
    return {
      uid: user.uid,
      email: user.email || '',
      role: role,
      displayName: user.displayName || user.email?.split('@')[0] || 'User'
    };
  } else {
    try {
      const raw = localStorage.getItem(LOCAL_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
