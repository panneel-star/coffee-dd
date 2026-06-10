import React, { useState, useTransition, useEffect } from 'react';
import { ShoppingBag, Coffee, Cake, AlertTriangle, CheckCircle, Milk } from 'lucide-react';
import { Product, OrderItem, Order, Category, CategoryType } from '../types';
import { createOrder, subscribeToProducts, subscribeToCategories } from '../firebase';
import { motion } from 'motion/react';

interface CustomerOrderViewProps {
  onOrderCreated: (order: Order) => void;
  onNavigateToTrack: (orderNumber: number) => void;
}

export default function CustomerOrderView({ onOrderCreated, onNavigateToTrack }: CustomerOrderViewProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<'all' | 'coffee' | 'milk' | 'cake'>('all');
  const [cart, setCart] = useState<{ [productId: string]: number }>({});
  const [notes, setNotes] = useState<{ [productId: string]: string }>({});
  const [customNote, setCustomNote] = useState('');
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState('');

  // Parent category helper to group specific subcategories
  const getParentCategory = (category: CategoryType): 'coffee' | 'milk' | 'cake' => {
    const found = categories.find(c => c.id === category);
    if (found) {
      if (found.parentGroup === 'other') return 'cake';
      return found.parentGroup as 'coffee' | 'milk' | 'cake';
    }
    if (category.startsWith('coffee_') || category.includes('coffee')) return 'coffee';
    if (category.startsWith('milk_') || category.includes('milk')) return 'milk';
    return 'cake';
  };

  // Aesthetic category label helper
  const getCategoryLabel = (category: CategoryType): string => {
    const found = categories.find(c => c.id === category);
    return found ? found.name : category;
  };

  useEffect(() => {
    const unsubProducts = subscribeToProducts(
      (loaded) => {
        setProducts(loaded);
      },
      (err) => {
        console.error(err);
      }
    );
    const unsubCategories = subscribeToCategories(
      (loaded) => {
        setCategories(loaded);
      },
      (err) => {
        console.error(err);
      }
    );
    return () => {
      unsubProducts();
      unsubCategories();
    };
  }, []);
  
  // Quick pre-set note tags in English
  const PRESET_NOTES = ['Less Sweet', 'No Sugar', 'Normal Sweet', 'Extra Hot', 'Extra Shot', 'Dine-in', 'Takeaway'];

  const addToCart = (product: Product) => {
    setCart(prev => ({ ...prev, [product.id]: (prev[product.id] || 0) + 1 }));
  };

  const removeFromCart = (product: Product) => {
    setCart(prev => {
      const copy = { ...prev };
      if (!copy[product.id]) return prev;
      if (copy[product.id] <= 1) {
        delete copy[product.id];
      } else {
        copy[product.id]--;
      }
      return copy;
    });
  };

  const removeFromCartByKey = (productId: string) => {
    setCart(prev => {
      const copy = { ...prev };
      if (!copy[productId]) return prev;
      if (copy[productId] <= 1) {
        delete copy[productId];
      } else {
        copy[productId]--;
      }
      return copy;
    });
  };

  const addMoreFromCartByKey = (productId: string) => {
    setCart(prev => ({ ...prev, [productId]: (prev[productId] || 0) + 1 }));
  };

  const updateProductNote = (productId: string, selectNote: string) => {
    setNotes(prev => {
      const current = prev[productId] || '';
      const notesArray = current ? current.split(', ') : [];
      if (notesArray.includes(selectNote)) {
        const filtered = notesArray.filter(n => n !== selectNote);
        return { ...prev, [productId]: filtered.join(', ') };
      } else {
        notesArray.push(selectNote);
        return { ...prev, [productId]: notesArray.join(', ') };
      }
    });
  };

  const getCartTotal = () => {
    return Object.entries(cart).reduce((total, [productId, quantity]) => {
      const product = products.find(p => p.id === productId);
      const qty = Number(quantity);
      if (!product) return total;
      return total + (product.price * qty);
    }, 0);
  };

  const handlePlaceOrder = () => {
    const cartItems = Object.entries(cart)
      .map(([productId, quantity]) => {
        const product = products.find(p => p.id === productId);
        if (!product) return null;
        
        const itemNote = notes[productId] || '';
        const noteLabel = itemNote ? ` (${itemNote})` : '';
        const itemDisplayName = `${product.name}${noteLabel}`.trim();
        
        return {
          productId: product.id,
          productName: itemDisplayName,
          quantity: Number(quantity),
          price: product.price
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (cartItems.length === 0) {
      setErrorMsg('กรุณาเลือกเมนูอาหารหรือเครื่องดื่มอย่างน้อย 1 รายการเพื่อสั่งซื้อ (Please select at least 1 item)');
      return;
    }

    setErrorMsg('');
    const compiledNote = customNote.trim();

    startTransition(async () => {
      try {
        const orderResult = await createOrder(cartItems, compiledNote);
        onOrderCreated(orderResult);
        setCart({});
        setNotes({});
        setCustomNote('');
      } catch (err: any) {
        console.error(err);
        setErrorMsg('เกิดข้อผิดพลาดในการส่งคำสั่งซื้อ กรุณาลองใหม่อีกครั้ง');
      }
    });
  };

  // Organize display category headings and groups
  const productCategories: { id: 'coffee' | 'milk' | 'cake'; label: string; icon: React.ReactNode }[] = [
    { id: 'coffee', label: 'COFFEE', icon: <Coffee className="w-4 h-4" /> },
    { id: 'milk', label: 'MILK', icon: <Milk className="w-4 h-4" /> },
    { id: 'cake', label: 'CAKE', icon: <Cake className="w-4 h-4" /> }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8" id="customer-order-container">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Menu Items */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl p-6 shadow-xs border border-coffee-accent/40 mb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-4xl font-semibold italic font-heading text-coffee-dark">☕ MENU</h2>
                <p className="text-sm text-coffee-light/90 mt-1 font-sans">
                  คัดสรรเมล็ดกาแฟออร์แกนิกเกรดพรีเมียมและเบเบอรี่อบสดใหม่ทุกวัน
                </p>
              </div>
              
              {/* Category selector switches */}
              <div className="flex bg-coffee-warm rounded-full p-1 self-start md:self-auto border border-coffee-accent/20">
                <button 
                  id="tab-all-products"
                  onClick={() => setActiveCategory('all')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wider uppercase transition-all duration-300 cursor-pointer ${activeCategory === 'all' ? 'bg-coffee-dark text-white shadow-sm' : 'text-coffee-medium hover:text-coffee-dark'}`}
                >
                  ALL
                </button>
                {productCategories.map(cat => (
                  <button 
                    key={cat.id}
                    id={`tab-${cat.id}-category`}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wider uppercase transition-all duration-300 flex items-center gap-1.5 cursor-pointer ${activeCategory === cat.id ? 'bg-coffee-dark text-white shadow-sm' : 'text-coffee-medium hover:text-coffee-dark'}`}
                  >
                    {cat.icon}
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Render grouped items by Category */}
            <div className="space-y-8">
              {productCategories
                .filter(cat => activeCategory === 'all' || activeCategory === cat.id)
                .map(cat => {
                  const categoryProducts = products.filter(p => getParentCategory(p.category) === cat.id);
                  if (categoryProducts.length === 0) return null;

                  return (
                    <div key={cat.id} className="space-y-4">
                      {/* Category Title Heading */}
                      <div className="flex items-center gap-2 border-b border-coffee-accent/20 pb-2">
                        <span className="p-1 px-1.5 rounded-lg bg-coffee-warm text-coffee-dark">
                          {cat.icon}
                        </span>
                        <h3 className="serif text-xl font-black tracking-widest text-coffee-dark uppercase">
                          {cat.label}
                        </h3>
                      </div>

                      {/* Products Grid inside this category */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {categoryProducts.map((product) => {
                          const isBeverage = getParentCategory(product.category) !== 'cake';
                          const quantity = cart[product.id] || 0;
                          const displayPrice = product.price;

                          return (
                            <motion.div 
                              layout
                              key={product.id}
                              id={`menu-item-${product.id}`}
                              className="flex flex-col justify-between p-5 rounded-2xl bg-white border border-coffee-accent hover:border-coffee-medium hover:shadow-md transition-all duration-300 group"
                            >
                              <div className="flex justify-between items-start mb-3 gap-2">
                                <div className="space-y-1 flex-1">
                                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-coffee-warm text-coffee-dark">
                                    {getCategoryLabel(product.category)}
                                  </span>
                                  <h4 className="serif text-2xl font-semibold italic text-coffee-dark group-hover:text-coffee-medium transition-colors mt-1">
                                    {product.name}
                                  </h4>
                                  <p className="serif text-xl font-bold text-coffee-medium">
                                    ฿ {displayPrice}
                                  </p>
                                </div>

                                {/* Custom quick tag note customize selection */}
                                {isBeverage && quantity > 0 && (
                                  <div className="flex flex-col gap-1 items-end shrink-0">
                                    <span className="text-[9px] text-gray-400 font-bold uppercase">PRESETS:</span>
                                    <div className="flex flex-wrap gap-1 max-w-[120px] justify-end">
                                      {['Less Sweet', 'No Sugar', 'Extra Shot'].map((noteTag) => {
                                        const hasNote = (notes[product.id] || '').includes(noteTag);
                                        return (
                                          <button
                                            key={noteTag}
                                            onClick={() => updateProductNote(product.id, noteTag)}
                                            className={`text-[9px] px-1.5 py-0.5 rounded border transition-all cursor-pointer ${
                                              hasNote ? 'bg-coffee-light text-white border-transparent' : 'bg-white text-coffee-light border-coffee-accent/30 hover:bg-coffee-warm/50'
                                            }`}
                                          >
                                            {noteTag}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Ordering button controllers */}
                              <div className="flex items-center justify-end mt-4">
                                {quantity > 0 ? (
                                  <div className="flex items-center gap-3 bg-white rounded-full px-3 py-1.5 shadow-xs border border-coffee-accent/40">
                                    <button 
                                      id={`btn-remove-${product.id}`}
                                      onClick={() => removeFromCart(product)}
                                      className="w-7 h-7 bg-coffee-warm text-coffee-dark rounded-full flex items-center justify-center font-bold hover:bg-coffee-accent/50 active:scale-95 transition-all text-sm cursor-pointer"
                                    >
                                      -
                                    </button>
                                    <span id={`qty-badge-${product.id}`} className="font-bold text-coffee-dark px-1 text-sm min-w-[14px] text-center">
                                      {quantity}
                                    </span>
                                    <button 
                                      id={`btn-add-more-${product.id}`}
                                      onClick={() => addToCart(product)}
                                      className="w-7 h-7 bg-coffee-dark text-white rounded-full flex items-center justify-center font-bold hover:bg-coffee-medium active:scale-95 transition-all text-sm cursor-pointer"
                                    >
                                      +
                                    </button>
                                  </div>
                                ) : (
                                  <button 
                                    id={`btn-order-${product.id}`}
                                    onClick={() => addToCart(product)}
                                    className="px-4 py-2 bg-coffee-dark text-white rounded-full text-xs font-semibold uppercase hover:bg-coffee-medium font-heading transition-all duration-300 shadow-xs hover:shadow-sm cursor-pointer"
                                  >
                                    + Add Item
                                  </button>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Right Column: Floating Order Basket */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-coffee-accent/40 sticky top-6">
            <h3 className="text-xl font-bold font-heading text-coffee-dark flex items-center gap-2 pb-4 border-b border-coffee-accent/20">
              <ShoppingBag className="w-5 h-5 text-coffee-light" />
              ตะกร้าสินค้า / Basket ({Object.values(cart).reduce((a, b) => Number(a) + Number(b), 0)} ชิ้น)
            </h3>

            {Object.keys(cart).length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <Coffee className="w-12 h-12 stroke-[1.2] mx-auto text-coffee-light/50 mb-3" />
                <p className="text-sm font-semibold text-coffee-medium">ไม่มีสินค้าในตะกร้า</p>
                <p className="text-xs text-gray-450 mt-1">กรุณาเลือกเครื่องดื่มและเค้กแสนอร่อยด้านซ้ายมือได้เลย!</p>
              </div>
            ) : (
              <div className="mt-4 flex flex-col justify-between h-auto">
                <div className="max-h-[350px] overflow-y-auto space-y-4 pr-1">
                  {Object.entries(cart).map(([productId, quantity]) => {
                    const product = products.find(p => p.id === productId);
                    if (!product) return null;

                    const itemUnitTotal = product.price;
                    const itemGrandTotal = itemUnitTotal * Number(quantity);

                    return (
                      <div key={productId} className="flex justify-between items-start pb-4 border-b border-coffee-warm/50 last:border-0 last:pb-0">
                        <div className="space-y-1">
                          <p className="font-extrabold text-sm text-coffee-dark">
                            {product.name} 
                          </p>
                          {notes[productId] && (
                            <p className="text-[10px] text-coffee-light bg-coffee-warm/40 px-2 py-0.5 rounded-md inline-block font-medium">
                              🏷️ {notes[productId]}
                            </p>
                          )}
                          <p className="text-xs text-gray-400">฿ {itemUnitTotal} × {quantity}</p>
                        </div>
                        <div className="text-right flex flex-col items-end">
                          <p className="font-extrabold text-sm text-coffee-dark font-mono">฿ {itemGrandTotal}</p>
                          <div className="flex gap-2.5 mt-2 justify-end">
                            <button
                              onClick={() => removeFromCartByKey(productId)}
                              className="text-[10px] text-gray-400 hover:text-red-500 transition-colors uppercase font-bold cursor-pointer"
                            >
                              Less
                            </button>
                            <span>|</span>
                            <button
                              onClick={() => addMoreFromCartByKey(productId)}
                              className="text-[10px] text-coffee-light hover:text-coffee-dark transition-colors uppercase font-bold cursor-pointer"
                            >
                              More
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Preset Instructions and textarea */}
                <div className="mt-6 border-t border-coffee-warm/80 pt-4">
                  <label className="text-xs font-extrabold text-coffee-medium block mb-2">💡 หมายเหตุเพิ่มเติม / SPECIAL REQUESTS:</label>
                  <div className="flex flex-wrap gap-1 mb-3">
                    {PRESET_NOTES.map(preset => {
                      const isSelected = customNote.includes(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setCustomNote(prev => prev.replace(preset, '').replace(/,\s*,/g, ',').trim());
                            } else {
                              setCustomNote(prev => prev ? `${prev}, ${preset}` : preset);
                            }
                          }}
                          className={`text-[9px] px-2 py-1 rounded-full border transition-all duration-200 uppercase tracking-wide font-extrabold cursor-pointer ${
                            isSelected ? 'bg-coffee-dark text-white border-transparent' : 'bg-coffee-warm/40 text-coffee-medium border-coffee-accent/45 hover:bg-coffee-accent/20'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>

                  <textarea
                    id="input-cart-note"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="เช่น ระดับความหวาน, รับถุงกระดาษ, ทานที่ร้าน หรือนำกลับบ้าน..."
                    className="w-full text-xs p-3 border border-coffee-accent/40 rounded-xl bg-coffee-warm/20 focus:bg-white focus:outline-none focus:ring-1 focus:ring-coffee-light duration-300 resize-none h-16 min-h-[50px] font-medium"
                  />
                </div>

                {/* Confirm Checkout Order details */}
                <div className="mt-6 pt-4 border-t border-coffee-warm">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-xs font-bold text-gray-400 uppercase">ยอดรวมสุทธิ / Grand Total:</span>
                    <span id="label-cart-total" className="text-2xl font-black text-coffee-dark font-heading font-mono">
                      ฿ {getCartTotal()}
                    </span>
                  </div>

                  {errorMsg && (
                    <div id="cart-error-message" className="mb-4 p-3 bg-red-50 rounded-xl border border-red-200 text-xs text-red-600 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <button
                    id="btn-place-order"
                    disabled={isPending}
                    onClick={handlePlaceOrder}
                    className="w-full py-3.5 bg-coffee-dark hover:bg-coffee-medium text-white rounded-2xl font-bold font-heading text-xs uppercase tracking-wider transition-all duration-300 shadow-md hover:shadow-lg active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isPending ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        กำลังสั่งซื้อ / Placing Order...
                      </span>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" /> สั่งซื้อสินค้า / Place Order
                      </>
                    )}
                  </button>
                  <p className="text-[10px] text-gray-400 text-center mt-2.5">
                    * คุณจะได้รับหมายเลขคิวคำสั่งซื้อทันทีหลังจากยืนยันรายการ
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
