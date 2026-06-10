import React, { useState, useEffect } from 'react';
import { Search, ShoppingBag, TrendingUp, AlertTriangle, XCircle, Trash2, ShieldCheck, Filter, Clock, Ban, HelpCircle, Download, Edit, Plus, Save, RotateCcw } from 'lucide-react';
import { CategoryType, Order, OrderStatus, Product, Category } from '../types';
import { subscribeToAllOrders, updateOrderStatus, subscribeToProducts, addProduct, updateProduct, deleteProduct, subscribeToCategories, addCategory, updateCategory, deleteCategory } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';

interface AdminDashboardViewProps {
  userEmail: string;
  onLogout: () => void;
}

export default function AdminDashboardView({ userEmail, onLogout }: AdminDashboardViewProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Dashboard view toggle tab
  const [activeTab, setActiveTab] = useState<'orders' | 'products'>('orders');
  const [activeSubTab, setActiveSubTab] = useState<'products' | 'categories'>('products');

  // Product management states
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  
  // Create New Product states
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductCategory, setNewProductCategory] = useState<CategoryType>('');
  const [isAddingProduct, setIsAddingProduct] = useState(false);

  // Edit Existing Product state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editProductName, setEditProductName] = useState('');
  const [editProductPrice, setEditProductPrice] = useState('');
  const [editProductCategory, setEditProductCategory] = useState<CategoryType>('');
  const [isUpdatingProduct, setIsUpdatingProduct] = useState(false);

  // Category management states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newCategoryParentGroup, setNewCategoryParentGroup] = useState<'coffee' | 'milk' | 'cake' | 'other'>('coffee');
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  // Edit Existing Category state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editCategoryParentGroup, setEditCategoryParentGroup] = useState<'coffee' | 'milk' | 'cake' | 'other'>('coffee');
  const [isUpdatingCategory, setIsUpdatingCategory] = useState(false);

  // Filters & State Management
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [cancelReasonText, setCancelReasonText] = useState('');
  const [cancelPresetReason, setCancelPresetReason] = useState('ลูกค้าเปลี่ยนใจ (Change Mind)');

  // Preset cancellation reasons
  const PRESET_CANCEL_REASONS = [
    'ลูกค้าเปลี่ยนใจ (Change Mind)',
    'สินค้าพรีเมียมหมดชั่วคราว (Out of Stock)',
    'คิวรอนานเกินไป (Wait too long)',
    'ทำออเดอร์ผิดพลาดซ้ำซ้อน (Barista error)',
    'ต้องการสั่งทำรายการใหม่ทดแทน (Reorder)'
  ];

  // Subscribe to products and categories
  useEffect(() => {
    const unsubProducts = subscribeToProducts(
      (loaded) => {
        setProductsList(loaded);
      },
      (err) => {
        console.error(err);
        setErrorMsg('ไม่สามารถดึงข้อมูลรายการเมนูได้ คาดว่าฐานข้อมูลผลิตภัณฑ์ออฟไลน์');
      }
    );

    const unsubCategories = subscribeToCategories(
      (loaded) => {
        setCategoriesList(loaded);
        if (loaded.length > 0) {
          setNewProductCategory(prev => prev || loaded[0].id);
        }
      },
      (err) => {
        console.error(err);
        setErrorMsg('ไม่สามารถดึงข้อมูลหมวดหมู่สินค้าได้');
      }
    );

    return () => {
      unsubProducts();
      unsubCategories();
    };
  }, []);

  // Add Product Handler
  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) {
      setErrorMsg('กรุณากรอกชื่อเมนูอาหาร/เครื่องดื่ม');
      return;
    }
    const parsedPrice = Number(newProductPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg('กรุณากรอกราคาให้ถูกต้อง (มากกว่า 0)');
      return;
    }

    setIsAddingProduct(true);
    setErrorMsg('');
    try {
      await addProduct({
        name: newProductName.trim(),
        price: parsedPrice,
        category: newProductCategory
      });
      setNewProductName('');
      setNewProductPrice('');
    } catch (err) {
      console.error(err);
      setErrorMsg('เกิดข้อผิดพลาด ไม่สามารถเพิ่มเมนูใหม่ในระบบ');
    } finally {
      setIsAddingProduct(false);
    }
  };

  // Start Editing Product
  const startEditingProduct = (product: Product) => {
    setEditingProductId(product.id);
    setEditProductName(product.name);
    setEditProductPrice(String(product.price));
    setEditProductCategory(product.category);
  };

  // Update Product Handler
  const handleUpdateProductSubmit = async (id: string) => {
    if (!editProductName.trim()) {
      setErrorMsg('กรุณากรอกชื่อเมนู');
      return;
    }
    const parsedPrice = Number(editProductPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg('กรุณากรอกราคาให้ถูกต้อง (มากกว่า 0)');
      return;
    }

    setIsUpdatingProduct(true);
    setErrorMsg('');
    try {
      await updateProduct(id, {
        name: editProductName.trim(),
        price: parsedPrice,
        category: editProductCategory
      });
      setEditingProductId(null);
    } catch (err) {
      console.error(err);
      setErrorMsg('เกิดข้อผิดพลาด ไม่สามารถอัปเดตเมนูสินค้า');
    } finally {
      setIsUpdatingProduct(false);
    }
  };

  // Delete Product Handler
  const handleDeleteProduct = async (id: string, name: string) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลด/ลบเมนู "${name}"?`)) {
      setErrorMsg('');
      try {
        await deleteProduct(id);
      } catch (err) {
        console.error(err);
        setErrorMsg('ไม่สามารถลบรายการเมนูนี้ได้');
      }
    }
  };

  // Add Category Handler
  const handleAddCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      setErrorMsg('กรุณากรอกชื่อหมวดหมู่');
      return;
    }
    const catId = newCategoryId.trim() ? newCategoryId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') : `cat_${Date.now()}`;
    
    setIsAddingCategory(true);
    setErrorMsg('');
    try {
      await addCategory({
        id: catId,
        name: newCategoryName.trim(),
        parentGroup: newCategoryParentGroup
      });
      setNewCategoryName('');
      setNewCategoryId('');
    } catch (err) {
      console.error(err);
      setErrorMsg('เกิดข้อผิดพลาด ไม่สามารถเพิ่มหมวดหมู่ใหม่');
    } finally {
      setIsAddingCategory(false);
    }
  };

  // Start Editing Category
  const startEditingCategory = (category: Category) => {
    setEditingCategoryId(category.id);
    setEditCategoryName(category.name);
    setEditCategoryParentGroup(category.parentGroup);
  };

  // Update Category Handler
  const handleUpdateCategorySubmit = async (id: string) => {
    if (!editCategoryName.trim()) {
      setErrorMsg('กรุณากรอกชื่อหมวดหมู่');
      return;
    }

    setIsUpdatingCategory(true);
    setErrorMsg('');
    try {
      await updateCategory(id, {
        name: editCategoryName.trim(),
        parentGroup: editCategoryParentGroup
      });
      setEditingCategoryId(null);
    } catch (err) {
      console.error(err);
      setErrorMsg('เกิดข้อผิดพลาด ไม่สามารถอัปเดตหมวดหมู่');
    } finally {
      setIsUpdatingCategory(false);
    }
  };

  // Delete Category Handler
  const handleDeleteCategory = async (id: string, name: string) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบหมวดหมู่ "${name}"?`)) {
      setErrorMsg('');
      try {
        await deleteCategory(id);
      } catch (err) {
        console.error(err);
        setErrorMsg('ไม่สามารถลบหมวดหมู่นี้ได้');
      }
    }
  };

  // Export to Excel CSV Handler
  const handleExportToExcel = () => {
    if (orders.length === 0) {
      alert("ไม่มีข้อมูลคำสั่งซื้อที่จะส่งออก");
      return;
    }
    
    const headers = [
      "Queue ID (หมายเลขคิว)",
      "Order Date & Time (วันเวลาที่สั่งชื้อ)",
      "Items Ordered (รายการเมนูสินค้า)",
      "Total Revenue (ยอดรวมสุทธิ)",
      "Status (สถานะ)",
      "Customer Instruction (หมายเหตุลูกค้า)",
      "Cancelled Reason (เหตุผลยกเลิก)"
    ];

    const rows = orders.map(order => {
      const dateStr = new Date(order.createdAt).toLocaleString('th-TH');
      const orderTotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const itemsStr = order.items.map(item => `${item.productName} (x${item.quantity})`).join(' | ');
      
      let statusText = '';
      if (order.status === 'preparing') statusText = 'กำลังเตรียมปรุง';
      else if (order.status === 'ready') statusText = 'DONE';
      else if (order.status === 'cancelled') statusText = 'ยกเลิกคำสั่งซื้อ';

      return [
        `#${order.orderNumber}`,
        `"${dateStr}"`,
        `"${itemsStr.replace(/"/g, '""')}"`,
        `${orderTotal}`,
        `"${statusText}"`,
        `"${(order.note || '').replace(/"/g, '""')}"`,
        `"${(order.cancelledReason || '').replace(/"/g, '""')}"`
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Brew_Bean_Admin_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    const unsubscribe = subscribeToAllOrders(
      (ordersList) => {
        setOrders(ordersList);
      },
      (err) => {
        console.error(err);
        setErrorMsg('เกิดข้อผิดพลาดในการตรวจสอบข้อมูล แอดมินต้องสิทธิ์ถูกต้อง');
      }
    );
    return () => unsubscribe();
  }, []);

  const handleCancelOrderSubmit = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const finalReason = cancelReasonText.trim() || cancelPresetReason;
    
    try {
      await updateOrderStatus(id, 'cancelled', finalReason);
      setCancellingOrderId(null);
      setCancelReasonText('');
    } catch (err) {
      console.error(err);
      setErrorMsg('เกิดข้อผิดพลาด ไม่สามารถยกเลิกคำสั่งซื้อนี้ในฐานข้อมูล');
    }
  };

  // ----------------------------------------------------
  // ADVANCED ANALYTICS (DYNAMICAL KPIS CALCULATION)
  // ----------------------------------------------------
  const nonCancelledOrders = orders.filter(o => o.status !== 'cancelled');
  
  // Total Revenue calculation
  const totalRevenue = nonCancelledOrders.reduce((sum, order) => {
    const orderSum = order.items.reduce((itemSum, item) => itemSum + (item.price * item.quantity), 0);
    return sum + orderSum;
  }, 0);

  // Popular product calculation
  const productSalesMap: { [name: string]: number } = {};
  nonCancelledOrders.forEach(order => {
    order.items.forEach(item => {
      productSalesMap[item.productName] = (productSalesMap[item.productName] || 0) + item.quantity;
    });
  });
  
  let topProduct = 'ยังไม่มีข้อมูล';
  let topProductQty = 0;
  Object.entries(productSalesMap).forEach(([name, qty]) => {
    if (qty > topProductQty) {
      topProduct = name;
      topProductQty = qty;
    }
  });

  // Filter logic
  const filteredOrders = orders.filter(order => {
    // 1. Filter status
    if (statusFilter !== 'all' && order.status !== statusFilter) return false;
    
    // 2. Search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchNumber = String(order.orderNumber).toLowerCase().includes(term);
      const matchNote = order.note.toLowerCase().includes(term);
      const matchItems = order.items.some(item => item.productName.toLowerCase().includes(term));
      return matchNumber || matchNote || matchItems;
    }
    
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8" id="admin-dashboard-container">
      
      {/* Top Banner Toolbar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white rounded-3xl p-6 shadow-xs border border-coffee-accent mb-8 gap-4">
        <div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5 text-coffee-medium" />
            <span className="text-xs font-bold text-coffee-medium uppercase tracking-wider">Brew & Bean Headquarters</span>
          </div>
          <h2 className="serif text-4xl font-semibold italic text-coffee-dark mt-1">
            Admin
          </h2>
          <p className="text-sm text-coffee-light mt-1">
            ดูภาพรวมยอดขาย กรองสิทธิ์วิเคราะห์ ยกเลิกคิว และติดตามรายการย้อนหลังครบสูตร
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="text-right">
            <p className="text-xs text-gray-400">เข้าใช้งานด้วยสิทธิ์แอดมิน:</p>
            <p className="text-xs font-extrabold text-coffee-medium">{userEmail}</p>
          </div>
          
          <button
            onClick={handleExportToExcel}
            id="btn-admin-export-excel"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl uppercase tracking-wider transition-colors select-none flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export เป็น Excel
          </button>

          <button
            onClick={onLogout}
            id="btn-admin-logout"
            className="px-4 py-2 bg-coffee-dark hover:bg-gray-800 text-white font-bold text-xs rounded-xl uppercase tracking-wider transition-colors select-none cursor-pointer"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-sm text-rose-750 rounded-xl flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 📊 KPI Bento Box Grid Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        
        {/* KPI 1: Revenue */}
        <div className="bg-gradient-to-br from-coffee-dark to-coffee-medium text-white rounded-3xl p-5 shadow-sm border border-coffee-accent/20">
          <span className="text-[11px] font-bold tracking-wider text-coffee-accent/80 uppercase">ยอดขายสุทธิทั้งหมด</span>
          <h4 className="serif text-4xl font-semibold italic mt-2">฿ {totalRevenue.toLocaleString()}</h4>
          <p className="text-[10px] text-coffee-accent mt-2 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> จากออเดอร์ที่จัดเตรียมสำเร็จและรอรับ
          </p>
        </div>

        {/* KPI 2: Total Active Orders */}
        <div className="bg-white rounded-3xl p-5 border border-coffee-accent shadow-xs">
          <span className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">ออเดอร์ให้บริการอยู่</span>
          <h4 className="serif text-4xl font-semibold italic mt-2 text-coffee-dark">
            {orders.filter(o => o.status === 'preparing' || o.status === 'ready').length} <span className="text-xs font-sans tracking-normal not-italic font-medium text-gray-450">คิว</span>
          </h4>
          <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> กำลังปรุง {orders.filter(o => o.status === 'preparing').length} | DONE {orders.filter(o => o.status === 'ready').length}
          </p>
        </div>

        {/* KPI 3: Cancelled orders rate */}
        <div className="bg-white rounded-3xl p-5 border border-coffee-accent shadow-xs">
          <span className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">รายการถูกยกเลิก (Cancelled)</span>
          <h4 className="serif text-4xl font-semibold italic mt-2 text-rose-600">
            {orders.filter(o => o.status === 'cancelled').length} <span className="text-xs font-sans tracking-normal not-italic font-medium text-gray-450">คิว</span>
          </h4>
          <p className="text-[10px] text-rose-500 mt-2 flex items-center gap-1 font-semibold">
            🚫 คิดเป็นอัตราเสียเสียดทาน {orders.length > 0 ? Math.round((orders.filter(o => o.status === 'cancelled').length / orders.length) * 100) : 0}% ของคิวรวม
          </p>
        </div>

        {/* KPI 4: Popular product */}
        <div className="bg-white rounded-3xl p-5 border border-coffee-accent shadow-xs">
          <span className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">สินค้าขายดีอันดับหนึ่ง</span>
          <h4 className="serif text-2xl font-semibold italic mt-2 text-coffee-medium truncate" title={topProduct}>
            {topProduct}
          </h4>
          <p className="text-[10px] text-gray-400 mt-2">
            🍕 จำนวนปรุงส่งมอบสุทธิ: <b>{topProductQty} ชิ้น</b> ในวันนี้
          </p>
        </div>

      </div>

      {/* 🧭 Admin HQ Navigation Tabs Switcher */}
      <div className="flex border-b border-coffee-accent/25 mb-8 gap-2 overflow-x-auto" id="admin-tabs-nav">
        <button
          onClick={() => {
            setActiveTab('orders');
            setErrorMsg('');
          }}
          className={`pb-3.5 px-6 text-sm font-extrabold flex items-center gap-2 transition-all border-b-2 tracking-wide select-none cursor-pointer ${
            activeTab === 'orders'
              ? 'border-coffee-dark text-coffee-dark font-black scale-102'
              : 'border-transparent text-gray-400 hover:text-coffee-light'
          }`}
        >
          📋 รายการคิวคำสั่งซื้อ (Orders Queue)
        </button>
        <button
          onClick={() => {
            setActiveTab('products');
            setErrorMsg('');
          }}
          className={`pb-3.5 px-6 text-sm font-extrabold flex items-center gap-2 transition-all border-b-2 tracking-wide select-none cursor-pointer ${
            activeTab === 'products'
              ? 'border-coffee-dark text-coffee-dark font-black scale-102'
              : 'border-transparent text-gray-400 hover:text-coffee-light'
          }`}
        >
          🏷️ หมวดหมู่/สินค้า (Categories & Products)
        </button>
      </div>

      {activeTab === 'orders' ? (
        <>
          {/* Filters Toolbar control panel */}
          <div className="bg-white rounded-3xl p-5 border border-coffee-accent/40 shadow-xs mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
            
            {/* Left: Input searching */}
            <div className="relative w-full md:max-w-xs shrink-0">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-coffee-light">
                <Search className="w-4 h-4" />
              </span>
              <input
                id="input-admin-search"
                type="text"
                placeholder="ค้นหาตาม หมายเลขออเดอร์ หรือ หมายเหตุ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-9 pr-4 py-3 border border-coffee-accent/40 rounded-xl bg-coffee-warm/15 text-coffee-dark focus:outline-none focus:ring-1 focus:ring-coffee-light placeholder:text-gray-400"
              />
            </div>

            {/* Right: Grid Filter switches */}
            <div className="flex flex-wrap items-center bg-coffee-warm rounded-xl p-1 gap-1 border border-coffee-accent/20 w-full md:w-auto">
              <span className="text-[10px] uppercase font-bold text-coffee-medium px-2.5 hidden lg:inline-block">ตัวกรอง:</span>
              
              <button 
                id="admin-filter-all"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold select-none transition-all duration-200 cursor-pointer ${statusFilter === 'all' ? 'bg-coffee-dark text-white shadow-xs' : 'text-coffee-medium hover:bg-white/40'}`}
              >
                ทั้งหมด ({orders.length})
              </button>
              
              <button 
                id="admin-filter-preparing"
                onClick={() => setStatusFilter('preparing')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold select-none transition-all duration-200 cursor-pointer ${statusFilter === 'preparing' ? 'bg-amber-500 text-white shadow-xs' : 'text-coffee-medium hover:bg-white/40'}`}
              >
                กำลังเตรียม ({orders.filter(o => o.status === 'preparing').length})
              </button>
              
              <button 
                id="admin-filter-ready"
                onClick={() => setStatusFilter('ready')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold select-none transition-all duration-200 cursor-pointer ${statusFilter === 'ready' ? 'bg-emerald-600 text-white shadow-xs' : 'text-coffee-medium hover:bg-white/40'}`}
              >
                DONE ({orders.filter(o => o.status === 'ready').length})
              </button>
              
              <button 
                id="admin-filter-cancelled"
                onClick={() => setStatusFilter('cancelled')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold select-none transition-all duration-200 cursor-pointer ${statusFilter === 'cancelled' ? 'bg-rose-600 text-white shadow-xs' : 'text-coffee-medium hover:bg-white/40'}`}
              >
                ยกเลิก ({orders.filter(o => o.status === 'cancelled').length})
              </button>
            </div>

          </div>

          {/* Advanced Order Grid Records */}
          <div className="bg-white rounded-3xl border border-coffee-accent/40 shadow-xs overflow-hidden">
            {filteredOrders.length === 0 ? (
              <div className="py-20 text-center text-gray-400">
                <Filter className="w-12 h-12 stroke-[1.2] mx-auto text-coffee-light/40 mb-3" />
                <p className="text-sm font-bold">ไม่พบคิวออเดอร์ตามตัวเลือกนี้ในระบบ</p>
                <p className="text-xs text-gray-450 mt-1">กรุณาล้างคำชงหรือลองจัดส่งคิวใหม่จากเบราว์เซอร์ลูกค้า</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-coffee-warm/40 border-b border-coffee-accent/20 text-coffee-dark font-bold font-heading">
                      <th className="py-4 px-5">หมายเลขคิว</th>
                      <th className="py-4 px-4">เวลาสั่งซื้อ</th>
                      <th className="py-4 px-4">รายการสินค้ากิตติมศักดิ์</th>
                      <th className="py-4 px-4">หมายเหตุ</th>
                      <th className="py-4 px-4">ความคืบหน้า</th>
                      <th className="py-4 px-5 text-right">ดำเนินการแอดมิน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-coffee-warm/40">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-coffee-warm/10 transition-colors" id={`admin-table-row-${order.orderNumber}`}>
                        {/* Order Num */}
                        <td className="py-4.5 px-5 font-black text-coffee-dark">
                          #{order.orderNumber}
                        </td>

                        {/* Time */}
                        <td className="py-4.5 px-4 text-xs text-gray-500 font-medium">
                          {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} น.
                          <p className="text-[10px] text-gray-400 mt-0.5">{new Date(order.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</p>
                        </td>

                        {/* Items detailing */}
                        <td className="py-4.5 px-4 text-xs max-w-xs">
                          <div className="space-y-1">
                            {order.items.map((item, id) => (
                              <div key={id} className="flex gap-2 text-coffee-medium font-semibold">
                                <span>•</span>
                                <span className="flex-1 font-sans">{item.productName} <b className="text-coffee-dark font-mono bg-coffee-warm/50 px-1.5 py-0.2 rounded font-black">×{item.quantity}</b></span>
                              </div>
                            ))}
                          </div>
                        </td>

                        {/* Note details */}
                        <td className="py-4.5 px-4 text-xs text-gray-650 max-w-[150px] truncate" title={order.note || 'ไม่มีระบุ'}>
                          {order.note ? (
                            <span className="flex items-center gap-1 italic text-coffee-medium bg-coffee-cream/50 px-2 py-1 rounded">
                              📝 {order.note}
                            </span>
                          ) : (
                            <span className="text-gray-300">-</span>
                          )}
                        </td>

                        {/* Status Pill */}
                        <td className="py-4.5 px-4 text-xs">
                          {order.status === 'preparing' && (
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-extrabold flex items-center gap-1.5 w-fit">
                              <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                              กำลังเตรียม
                            </span>
                          )}
                          {order.status === 'ready' && (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-extrabold flex items-center gap-1.5 w-fit font-mono">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                              DONE
                            </span>
                          )}
                          {order.status === 'cancelled' && (
                            <div className="space-y-1">
                              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-extrabold flex items-center gap-1.5 w-fit">
                                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
                                ยกเลิกแล้ว
                              </span>
                              {order.cancelledReason && (
                                <p className="text-[10px] text-rose-600 italic bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100 max-w-[140px] truncate" title={order.cancelledReason}>
                                  "{order.cancelledReason}"
                                </p>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Admin Actions */}
                        <td className="py-4.5 px-5 text-right whitespace-nowrap">
                          {order.status !== 'cancelled' ? (
                            cancellingOrderId === order.id ? (
                              /* Cancellation popover form */
                              <form 
                                onSubmit={(e) => handleCancelOrderSubmit(e, order.id)}
                                className="bg-rose-50 p-3 rounded-xl border border-rose-200 text-left w-64 inline-block text-xs whitespace-normal"
                                id={`cancel-form-${order.orderNumber}`}
                              >
                                <label className="block text-[11px] font-bold text-rose-800 mb-1">⚠️ เลือกเหตุผลยกเลิก:</label>
                                <select
                                  value={cancelPresetReason}
                                  onChange={(e) => setCancelPresetReason(e.target.value)}
                                  className="w-full p-1.5 border border-rose-200 bg-white rounded focus:outline-none mb-2 text-xs font-semibold"
                                >
                                  {PRESET_CANCEL_REASONS.map(pr => (
                                    <option key={pr} value={pr}>{pr}</option>
                                  ))}
                                </select>
                                
                                <input
                                  type="text"
                                  placeholder="ระบุเหตุผลเองอื่นๆ..."
                                  value={cancelReasonText}
                                  onChange={(e) => setCancelReasonText(e.target.value)}
                                  className="w-full p-1.5 border border-rose-200 bg-white rounded text-xs focus:outline-none mb-2"
                                />

                                <div className="flex gap-1.5 justify-end">
                                  <button
                                    type="button"
                                    onClick={() => setCancellingOrderId(null)}
                                    className="px-2 py-1 bg-white border border-gray-300 text-gray-600 rounded text-[10px] font-bold cursor-pointer"
                                  >
                                    ปิด
                                  </button>
                                  <button
                                    type="submit"
                                    id={`submit-cancel-btn-${order.orderNumber}`}
                                    className="px-2.5 py-1 bg-rose-600 text-white rounded text-[10px] font-bold hover:bg-rose-700 cursor-pointer"
                                  >
                                    ยืนยันยกเลิก
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <div className="flex gap-1.5 justify-end items-center">
                                {order.status === 'preparing' && (
                                  <button
                                    id={`btn-ready-${order.orderNumber}`}
                                    onClick={() => updateOrderStatus(order.id, 'ready')}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1 select-none cursor-pointer transition-colors"
                                  >
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    พร้อมเสิร์ฟ
                                  </button>
                                )}
                                <button
                                  id={`btn-cancel-action-${order.orderNumber}`}
                                  onClick={() => {
                                    setCancellingOrderId(order.id);
                                    setCancelPresetReason(PRESET_CANCEL_REASONS[0]);
                                  }}
                                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs rounded-xl flex items-center gap-1 select-none inline-flex ml-auto transition-colors cursor-pointer"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  ยกเลิกคิว
                                </button>
                              </div>
                            )
                          ) : (
                            <span className="text-xs text-gray-300 italic select-none">ยกเลิกแล้ว</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Categories & Products Manager View Tab */
        <div className="space-y-6 animate-fadeIn" id="admin-menu-category-manager">
          
          {/* Sub Navigation Tabs */}
          <div className="flex bg-coffee-warm p-1 rounded-2xl w-fit border border-coffee-accent/20">
            <button
              type="button"
              onClick={() => {
                setActiveSubTab('products');
                setErrorMsg('');
              }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black tracking-wide cursor-pointer transition-all duration-300 flex items-center gap-1.5 ${
                activeSubTab === 'products'
                  ? 'bg-coffee-dark text-white shadow-xs'
                  : 'text-coffee-medium hover:text-coffee-dark'
              }`}
            >
              📦 รายการเมนูสินค้า (Products)
            </button>
            <button
              type="button"
              id="subtab-categories"
              onClick={() => {
                setActiveSubTab('categories');
                setErrorMsg('');
              }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black tracking-wide cursor-pointer transition-all duration-300 flex items-center gap-1.5 ${
                activeSubTab === 'categories'
                  ? 'bg-coffee-dark text-white shadow-xs'
                  : 'text-coffee-medium hover:text-coffee-dark'
              }`}
            >
              🏷️ จัดการหมวดหมู่ (Categories)
            </button>
          </div>

          {activeSubTab === 'products' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="admin-menu-manager">
              {/* Left Panel: Add New Menu Form */}
              <div className="bg-white rounded-3xl p-6 border border-coffee-accent/40 shadow-xs h-fit">
                <h3 className="serif text-xl font-bold text-coffee-dark flex items-center gap-2 mb-4 pb-2 border-b border-coffee-accent/20">
                  <Plus className="w-5 h-5 text-coffee-medium animate-pulse" />
                  เพิ่มรายการเมนูใหม่
                </h3>
                
                <form onSubmit={handleAddProductSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-coffee-medium mb-1.5">ชื่อเมนูสินค้า / เครื่องดื่ม:</label>
                    <input
                      type="text"
                      placeholder="เช่น มัทฉะลาเต้เย็น, ช็อกโกแลตเค้ก..."
                      value={newProductName}
                      onChange={(e) => setNewProductName(e.target.value)}
                      className="w-full text-xs px-3 py-2.5 border border-coffee-accent/30 rounded-xl bg-coffee-warm/10 focus:outline-none focus:ring-1 focus:ring-coffee-light font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-coffee-medium mb-1.5">ราคา (บาท):</label>
                      <input
                        type="number"
                        placeholder="เช่น 75..."
                        value={newProductPrice}
                        onChange={(e) => setNewProductPrice(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 border border-coffee-accent/30 rounded-xl bg-coffee-warm/10 focus:outline-none focus:ring-1 focus:ring-coffee-light font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-coffee-medium mb-1.5">หมวดหมู่สินค้า:</label>
                      <select
                        value={newProductCategory}
                        onChange={(e) => setNewProductCategory(e.target.value as CategoryType)}
                        className="w-full text-xs px-3 py-2.5 border border-coffee-accent/30 rounded-xl bg-coffee-warm/10 focus:outline-none focus:ring-1 focus:ring-coffee-light font-semibold"
                      >
                        {categoriesList.map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isAddingProduct}
                    className="w-full py-2.5 bg-coffee-dark hover:bg-coffee-medium text-white transition-all font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    {isAddingProduct ? 'กำลังบันทึก...' : 'บันทึกเข้าสู่ฐานระบบเมนู'}
                  </button>
                </form>
              </div>

              {/* Right Panel: Current Products List */}
              <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-coffee-accent/40 shadow-xs">
                <h3 className="serif text-xl font-bold text-coffee-dark mb-4 pb-2 border-b border-coffee-accent/20">
                  รายการอาหารและราคาปัจจุบันในระบบ ({productsList.length} เมนู)
                </h3>
                
                {productsList.length === 0 ? (
                  <div className="py-12 text-center text-gray-400">
                    <p>กำลังเตรียมประมวลผลฐานข้อมูลเมนู...</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-coffee-warm/30 border-b border-coffee-accent/20 text-coffee-dark font-extrabold font-heading">
                          <th className="py-3.5 px-3.5">ชื่อรายการเมนู</th>
                          <th className="py-3.5 px-3.5">หมวดหมู่</th>
                          <th className="py-3.5 px-3.5">ราคาปัจจุบัน</th>
                          <th className="py-3.5 px-3.5 text-right">ควบคุมจัดการแอดมิน</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-coffee-warm/40">
                        {productsList.map((product) => {
                          const isEditing = editingProductId === product.id;
                          return (
                            <tr key={product.id} className="hover:bg-coffee-warm/10 transition-colors" id={`product-row-${product.id}`}>
                              <td className="py-4 px-3.5">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editProductName}
                                    onChange={(e) => setEditProductName(e.target.value)}
                                    className="px-2 py-1.5 border border-coffee-accent/30 rounded bg-white font-semibold text-xs text-coffee-dark w-full max-w-xs"
                                  />
                                ) : (
                                  <span className="font-bold text-coffee-dark text-sm">{product.name}</span>
                                )}
                              </td>

                              <td className="py-4 px-3.5">
                                {isEditing ? (
                                  <select
                                    value={editProductCategory}
                                    onChange={(e) => setEditProductCategory(e.target.value as CategoryType)}
                                    className="px-2 py-1.5 border border-coffee-accent/30 rounded bg-white text-xs font-semibold"
                                  >
                                    {categoriesList.map(cat => (
                                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px] uppercase border border-amber-200">
                                    {categoriesList.find(c => c.id === product.category)?.name || product.category}
                                  </span>
                                )}
                              </td>

                              <td className="py-4 px-3.5">
                                {isEditing ? (
                                  <div className="flex items-center gap-1 font-mono font-bold">
                                    <span>฿</span>
                                    <input
                                      type="number"
                                      value={editProductPrice}
                                      onChange={(e) => setEditProductPrice(e.target.value)}
                                      className="w-20 px-1.5 py-1 border border-coffee-accent/30 rounded bg-white text-xs"
                                    />
                                  </div>
                                ) : (
                                  <span className="font-mono font-black text-sm text-coffee-medium">฿ {product.price}</span>
                                )}
                              </td>

                              <td className="py-4 px-3.5 text-right">
                                {isEditing ? (
                                  <div className="flex gap-1.5 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateProductSubmit(product.id)}
                                      disabled={isUpdatingProduct}
                                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold flex items-center gap-1 select-none cursor-pointer"
                                    >
                                      <Save className="w-3 h-3" />
                                      ยืนยัน
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingProductId(null)}
                                      className="px-2 py-1 bg-white border border-gray-300 text-gray-700 rounded text-[10px] font-bold select-none cursor-pointer"
                                    >
                                      ยกเลิก
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex gap-1 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => startEditingProduct(product)}
                                      id={`btn-edit-product-${product.id}`}
                                      className="p-1.5 px-3 bg-coffee-warm/50 hover:bg-coffee-warm text-coffee-medium rounded-lg text-[10.5px] font-extrabold flex items-center gap-1 transition-colors select-none cursor-pointer"
                                    >
                                      <Edit className="w-3 h-3 text-coffee-light" />
                                      แก้ไข/แก้นาม
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteProduct(product.id, product.name)}
                                      id={`btn-delete-product-${product.id}`}
                                      className="p-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-[10.5px] font-extrabold flex items-center gap-1 transition-colors select-none cursor-pointer"
                                      title="ลด/ลบเมนูนี้ออกไป"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      ลบ
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* activeSubTab === 'categories' */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="admin-category-manager">
              {/* Left Panel: Add New Category Form */}
              <div className="bg-white rounded-3xl p-6 border border-coffee-accent/40 shadow-xs h-fit">
                <h3 className="serif text-xl font-bold text-coffee-dark flex items-center gap-2 mb-4 pb-2 border-b border-coffee-accent/20">
                  <Plus className="w-5 h-5 text-coffee-medium animate-pulse" />
                  เพิ่มหมวดหมู่ใหม่
                </h3>
                
                <form onSubmit={handleAddCategorySubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-coffee-medium mb-1.5">รหัสหมวดหมู่ (ID - อังกฤษ/ตัวเลข):</label>
                    <input
                      type="text"
                      placeholder="เช่น coffee_organic, juice_iced (เว้นว่างเพื่อสุ่มไอดี)"
                      value={newCategoryId}
                      onChange={(e) => setNewCategoryId(e.target.value)}
                      className="w-full text-xs px-3 py-2.5 border border-coffee-accent/30 rounded-xl bg-coffee-warm/10 focus:outline-none focus:ring-1 focus:ring-coffee-light font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-coffee-medium mb-1.5">ชื่อแสดงหมวดหมู่ (พร้อมอิโมจิ):</label>
                    <input
                      type="text"
                      placeholder="เช่น 🥤 ชาไข่มุก, 🥐 ครัวซองต์..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="w-full text-xs px-3 py-2.5 border border-coffee-accent/30 rounded-xl bg-coffee-warm/10 focus:outline-none focus:ring-1 focus:ring-coffee-light font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-coffee-medium mb-1.5">กลุ่มแท็บเมนูสั่งงาน (Tab Partition):</label>
                    <select
                      value={newCategoryParentGroup}
                      onChange={(e) => setNewCategoryParentGroup(e.target.value as any)}
                      className="w-full text-xs px-3 py-2.5 border border-coffee-accent/30 rounded-xl bg-coffee-warm/10 focus:outline-none focus:ring-1 focus:ring-coffee-light font-semibold"
                    >
                      <option value="coffee">☕ หมวดหมู่กาแฟ (COFFEE)</option>
                      <option value="milk">🥛 หมวดหมู่นมและชา (MILK)</option>
                      <option value="cake">🍰 หมวดหมู่ขนมเค้ก (CAKE)</option>
                      <option value="other">📦 อื่นๆ (OTHER)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isAddingCategory}
                    className="w-full py-2.5 bg-coffee-dark hover:bg-coffee-medium text-white transition-all font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    {isAddingCategory ? 'กำลังบันทึก...' : 'บันทึกเข้าสู่ฐานระบบหมวดหมู่'}
                  </button>
                </form>
              </div>

              {/* Right Panel: Categories List */}
              <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-coffee-accent/40 shadow-xs">
                <h3 className="serif text-xl font-bold text-coffee-dark mb-4 pb-2 border-b border-coffee-accent/20">
                  รายการหมวดหมู่และกลุ่มบริการ ({categoriesList.length} หมวดหมู่)
                </h3>
                
                {categoriesList.length === 0 ? (
                  <div className="py-12 text-center text-gray-400">
                    <p>กำลังดึงข้อมูลฐานระบบหมวดหมู่...</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-coffee-warm/30 border-b border-coffee-accent/20 text-coffee-dark font-extrabold font-heading">
                          <th className="py-3.5 px-3.5">รหัส ID (หมวดหมู่)</th>
                          <th className="py-3.5 px-3.5">ชื่อที่ต้องการแสดงผล</th>
                          <th className="py-3.5 px-3.5">กลุ่มแบ่งแยกพาร์ทิชัน</th>
                          <th className="py-3.5 px-3.5 text-right">ควบคุมหลัก</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-coffee-warm/40">
                        {categoriesList.map((category) => {
                          const isEditing = editingCategoryId === category.id;
                          return (
                            <tr key={category.id} className="hover:bg-coffee-warm/10 transition-colors" id={`category-row-${category.id}`}>
                              <td className="py-4 px-3.5 font-mono text-gray-500 font-semibold">
                                {category.id}
                              </td>

                              <td className="py-4 px-3.5">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editCategoryName}
                                    onChange={(e) => setEditCategoryName(e.target.value)}
                                    className="px-2 py-1.5 border border-coffee-accent/30 rounded bg-white font-semibold text-xs text-coffee-dark w-full max-w-xs"
                                  />
                                ) : (
                                  <span className="font-bold text-coffee-dark text-sm">{category.name}</span>
                                )}
                              </td>

                              <td className="py-4 px-3.5">
                                {isEditing ? (
                                  <select
                                    value={editCategoryParentGroup}
                                    onChange={(e) => setEditCategoryParentGroup(e.target.value as any)}
                                    className="px-2 py-1.5 border border-coffee-accent/30 rounded bg-white text-xs font-semibold"
                                  >
                                    <option value="coffee">☕ COFFEE</option>
                                    <option value="milk">🥛 MILK</option>
                                    <option value="cake">🍰 CAKE</option>
                                    <option value="other">📦 OTHER</option>
                                  </select>
                                ) : (
                                  <span className="px-2 py-0.5 rounded font-bold text-[10px] uppercase bg-coffee-warm text-coffee-dark border border-coffee-accent/40">
                                    {category.parentGroup === 'coffee' ? '☕ COFFEE' : category.parentGroup === 'milk' ? '🥛 MILK' : category.parentGroup === 'cake' ? '🍰 CAKE' : '📦 OTHER'}
                                  </span>
                                )}
                              </td>

                              <td className="py-4 px-3.5 text-right">
                                {isEditing ? (
                                  <div className="flex gap-1.5 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateCategorySubmit(category.id)}
                                      disabled={isUpdatingCategory}
                                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold flex items-center gap-1 select-none cursor-pointer"
                                    >
                                      <Save className="w-3 h-3" />
                                      ยืนยัน
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingCategoryId(null)}
                                      className="px-2 py-1 bg-white border border-gray-300 text-gray-700 rounded text-[10px] font-bold select-none cursor-pointer"
                                    >
                                      ยกเลิก
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex gap-1 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => startEditingCategory(category)}
                                      id={`btn-edit-category-${category.id}`}
                                      className="p-1.5 px-3 bg-coffee-warm/50 hover:bg-coffee-warm text-coffee-medium rounded-lg text-[10.5px] font-extrabold flex items-center gap-1 transition-colors select-none cursor-pointer"
                                    >
                                      <Edit className="w-3 h-3 text-coffee-light" />
                                      แก้ไข
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteCategory(category.id, category.name)}
                                      id={`btn-delete-category-${category.id}`}
                                      className="p-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-[10.5px] font-extrabold flex items-center gap-1 transition-colors select-none cursor-pointer"
                                      title="ลบหมวดหมู่นี้ออก"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      ลบ
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
