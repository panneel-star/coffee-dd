import { useState, useEffect } from 'react';
import { Coffee, Clock, Bell, RefreshCw, CheckCircle, ArrowLeft, RotateCcw, AlertTriangle, Play, Ban, XCircle } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { subscribeToAllOrders, updateOrderStatus } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';

interface StaffDashboardViewProps {
  userEmail: string;
  onLogout: () => void;
}

export default function StaffDashboardView({ userEmail, onLogout }: StaffDashboardViewProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isUpdatingId, setIsUpdatingId] = useState<string | null>(null);
  
  // Audio effect simulation state
  const [notificationArmed, setNotificationArmed] = useState(true);
  const [lastOrderBadgeCount, setLastOrderBadgeCount] = useState(0);
  const [pingAlert, setPingAlert] = useState(false);

  // Cancellation State
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [cancelPresetReason, setCancelPresetReason] = useState('ลูกค้าขอยกเลิก (Customer Request)');
  const [cancelReasonText, setCancelReasonText] = useState('');

  const PRESET_CANCEL_REASONS = [
    'ลูกค้าขอยกเลิก (Customer Request)',
    'สินค้าหมดชั่วคราว (Out of Stock)',
    'ทำออเดอร์ผิดพลาด (Barista error)',
    'ต้องการสั่งทำรายการใหม่ (Reorder)'
  ];

  const handleCancelOrderSubmit = async (id: string) => {
    const finalReason = cancelReasonText.trim() || cancelPresetReason;
    setIsUpdatingId(id);
    try {
      await updateOrderStatus(id, 'cancelled', finalReason);
      setCancellingOrderId(null);
      setCancelReasonText('');
    } catch (err) {
      console.error(err);
      setErrorMsg('เกิดข้อผิดพลาด ไม่สามารถยกเลิกคำสั่งซื้อนี้');
    } finally {
      setIsUpdatingId(null);
    }
  };

  // Subscribe to all orders
  useEffect(() => {
    const unsubscribe = subscribeToAllOrders(
      (ordersList) => {
        // Only trigger sound/ping if we get a NEW order
        if (ordersList.length > orders.length && orders.length > 0) {
          setPingAlert(true);
          setTimeout(() => setPingAlert(false), 2000);
          
          // Sound simulation
          try {
            const context = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = context.createOscillator();
            const gain = context.createGain();
            osc.connect(gain);
            gain.connect(context.destination);
            osc.frequency.setValueAtTime(800, context.currentTime); // chime frequency
            gain.gain.setValueAtTime(0.08, context.currentTime);
            osc.start();
            osc.stop(context.currentTime + 0.15); // short chirp
          } catch {
            // browser prevented auto play, safe catch
          }
        }
        setOrders(ordersList);
        setLastOrderBadgeCount(ordersList.filter(o => o.status === 'preparing').length);
      },
      (err) => {
        console.error(err);
        setErrorMsg('กรุณาเข้าสู่ระบบใหม่เพื่อเรียกคืนสิทธิ์การทำงาน Firestore');
      }
    );

    return () => unsubscribe();
  }, [orders.length]);

  const handleUpdateStatus = async (id: string, status: OrderStatus) => {
    setIsUpdatingId(id);
    try {
      await updateOrderStatus(id, status);
    } catch (err) {
      console.error(err);
      setErrorMsg('ไม่สามารถบันทึกข้อมูลได้ เนื่องจากสิทธิ์ไม่สมบูรณ์');
    } finally {
      setIsUpdatingId(null);
    }
  };

  // Filter orders for Staff (Staff tracks ONLY Preparing and Ready orders)
  const staffActiveOrders = orders.filter(o => o.status === 'preparing' || o.status === 'ready');
  const preparingOrders = staffActiveOrders.filter(o => o.status === 'preparing');
  const readyOrders = staffActiveOrders.filter(o => o.status === 'ready');

  return (
    <div className="max-w-7xl mx-auto px-4 py-8" id="staff-dashboard-container">
      
      {/* Dashboard Toolbar Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white rounded-3xl p-6 shadow-xs border border-coffee-accent/40 mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping inline-block"></span>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Kitchen Live Terminal</span>
          </div>
          <h2 className="serif text-4xl italic font-semibold text-coffee-dark mt-1 flex items-center gap-1.5">
            👨‍🍳 บอร์ดบริหารงานบาริสต้า (Kitchen Terminal)
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            พนักงานเตรียมใบออเดอร์ ➔ ส่งมอบที่เคาน์เตอร์ ➔ บันทึกผลแบบ Real-time
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="text-right">
            <p className="text-xs text-gray-400">เข้างานโดยบัญชี:</p>
            <p className="text-xs font-extrabold text-coffee-medium">{userEmail}</p>
          </div>
          <button
            onClick={onLogout}
            id="btn-staff-logout"
            className="px-4 py-2 bg-coffee-dark hover:bg-gray-800 text-white font-bold text-xs rounded-xl uppercase tracking-wider transition-colors select-none"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-sm text-red-700 rounded-xl flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 shrink-0 text-red-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Ping Notification alert banner to catch attention */}
      <AnimatePresence>
        {pingAlert && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6 p-3 bg-coffee-dark text-white rounded-2xl flex items-center justify-between shadow-md"
            id="bell-chime-notification"
          >
            <span className="flex items-center gap-2.5 text-xs font-bold font-heading">
              <Bell className="w-4 h-4 text-amber-500 animate-wiggle" />
              📯 ระบบได้รับแจ้งออเดอร์ใหม่จากแคชเชียร์ลูกค้าแล้ว! คิวกำลังจัดเตรียม...
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left column: PREPARING list (กำลังเตรียม) */}
        <div>
          <div className="bg-amber-50/40 rounded-3xl p-6 border border-amber-200/50 min-h-[500px]">
            <div className="flex justify-between items-center pb-4 border-b border-amber-200/50 mb-6">
              <h3 className="serif text-2xl font-semibold italic text-coffee-dark flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-coffee-medium text-white font-mono text-xs font-bold">
                  {preparingOrders.length}
                </span>
                Live Prep Queue
              </h3>
              <p className="text-[10px] uppercase tracking-wider font-bold text-coffee-light">ตั๋วออเดอร์กำลังปรุงชงร้อน</p>
            </div>

            {preparingOrders.length === 0 ? (
              <div className="py-24 text-center text-amber-900/40 flex flex-col items-center">
                <Coffee className="w-12 h-12 stroke-[1.2] mb-3" />
                <p className="text-sm font-bold">ไม่มีรายการสินค้าที่ต้องจัดเตรียม</p>
                <p className="text-xs mt-1">ออเดอร์ปรุงเสร็จ ครบถ้วนทุกแก้วแล้ว!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {preparingOrders.map((order) => (
                  <motion.div 
                    layout
                    key={order.id}
                    id={`staff-order-card-${order.orderNumber}`}
                    className="bg-white rounded-2xl p-5 border border-amber-200 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start pb-3 border-b border-gray-100 mb-3.5">
                        <div>
                          <h4 className="font-extrabold text-indigo-950 text-base">คิวที่ # {order.orderNumber}</h4>
                          <span className="text-[10px] text-gray-400 flex items-center gap-1.5 mt-0.5 font-medium">
                            <Clock className="w-3.5 h-3.5" />
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} น.
                          </span>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            id={`staff-btn-ready-${order.orderNumber}`}
                            disabled={isUpdatingId !== null}
                            onClick={() => handleUpdateStatus(order.id, 'ready')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl uppercase tracking-wider transition-colors flex items-center gap-1 shadow-sm select-none"
                          >
                            {isUpdatingId === order.id ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              <CheckCircle className="w-3.5 h-3.5" />
                            )}
                            Done (เสร็จสิ้น)
                          </button>

                          <button
                            id={`staff-btn-cancel-${order.orderNumber}`}
                            disabled={isUpdatingId !== null}
                            onClick={() => {
                              setCancellingOrderId(order.id);
                              setCancelPresetReason(PRESET_CANCEL_REASONS[0]);
                              setCancelReasonText('');
                            }}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs rounded-xl transition-colors flex items-center gap-1 select-none"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        </div>
                      </div>

                      {/* Items loop */}
                      <div className="space-y-2 mb-3.5">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-start text-sm bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                            <div>
                              <p className="font-bold text-coffee-medium">{item.productName}</p>
                            </div>
                            <span className="font-extrabold text-coffee-dark font-mono bg-white px-2 py-0.5 rounded border border-gray-200">
                              × {item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Notes loop */}
                      {order.note && (
                        <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-100 text-xs mb-3">
                          <p className="font-bold text-amber-900 mb-1">🏷️ คำสั่งจากลูกค้า:</p>
                          <p className="text-amber-850 italic">"{order.note}"</p>
                        </div>
                      )}

                      {/* Inline cancel form */}
                      {cancellingOrderId === order.id && (
                        <div className="bg-rose-50 p-3.5 rounded-xl border border-rose-200 text-left my-2 animate-fadeIn">
                          <label className="block text-[11px] font-bold text-rose-800 mb-1 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            ระบุเหตุผลการยกเลิกคำสั่งซื้อ:
                          </label>
                          <select
                            value={cancelPresetReason}
                            onChange={(e) => setCancelPresetReason(e.target.value)}
                            className="w-full p-1.5 border border-rose-200 bg-white rounded focus:outline-none mb-2 text-xs font-semibold text-rose-900"
                          >
                            {PRESET_CANCEL_REASONS.map(pr => (
                              <option key={pr} value={pr}>{pr}</option>
                            ))}
                          </select>
                          
                          <input
                            type="text"
                            placeholder="ระบุรายละเอียดเพิ่มเติม..."
                            value={cancelReasonText}
                            onChange={(e) => setCancelReasonText(e.target.value)}
                            className="w-full p-1.5 border border-rose-200 bg-white rounded text-xs focus:outline-none mb-2 text-rose-955 font-medium"
                          />

                          <div className="flex gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => setCancellingOrderId(null)}
                              className="px-2.5 py-1 bg-white border border-gray-300 text-gray-700 rounded text-xs font-bold"
                            >
                              ปิด
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelOrderSubmit(order.id)}
                              id={`staff-btn-confirm-cancel-${order.orderNumber}`}
                              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold select-none"
                            >
                              ยืนยันยกเลิกคำสั่งซื้อ
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: READY list (พร้อมรับสินค้า) */}
        <div>
          <div className="bg-emerald-50/40 rounded-3xl p-6 border border-emerald-200/50 min-h-[500px]">
            <div className="flex justify-between items-center pb-4 border-b border-emerald-200/50 mb-6">
              <h3 className="serif text-2xl font-semibold italic text-coffee-dark flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-coffee-light text-white font-mono text-xs font-bold">
                  {readyOrders.length}
                </span>
                Ready for Pickup
              </h3>
              <p className="text-[10px] uppercase tracking-wider font-bold text-coffee-medium">จัดวางเสิร์ฟเรียบร้อยที่เคาน์เตอร์แล้ว</p>
            </div>

            {readyOrders.length === 0 ? (
              <div className="py-24 text-center text-emerald-900/40 flex flex-col items-center">
                <CheckCircle className="w-12 h-12 stroke-[1.2] mb-3 text-emerald-300" />
                <p className="text-sm font-bold">ไม่มีรายการสินค้าที่รอรับสาย</p>
                <p className="text-xs mt-1">ออเดอร์เสร็จสิ้นจะถูกนำแสดงตรงนี้เพื่อให้ลูกค้าเช็ค</p>
              </div>
            ) : (
              <div className="space-y-4">
                {readyOrders.map((order) => (
                  <motion.div 
                    layout
                    key={order.id}
                    id={`staff-ready-card-${order.orderNumber}`}
                    className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start pb-3 border-b border-gray-100 mb-3.5">
                        <div>
                          <h4 className="font-extrabold text-emerald-950 text-base">คิวที่ # {order.orderNumber}</h4>
                          <span className="text-[10px] text-gray-400 flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3.5 h-3.5" />
                            สำเร็จ: {new Date(order.updatedAt || order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} น.
                          </span>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            id={`staff-btn-revert-${order.orderNumber}`}
                            disabled={isUpdatingId !== null}
                            onClick={() => handleUpdateStatus(order.id, 'preparing')}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-[10px] rounded-lg tracking-wider uppercase flex items-center gap-1 select-none border border-gray-200"
                            title="ย้อนสถานะกลับไปเป็น เตรียมสินค้า ในกรณีปรุงผิดพลาด"
                          >
                            <RotateCcw className="w-3 h-3" />
                            เตรียมใหม่
                          </button>

                          <button
                            id={`staff-ready-cancel-${order.orderNumber}`}
                            disabled={isUpdatingId !== null}
                            onClick={() => {
                              setCancellingOrderId(order.id);
                              setCancelPresetReason(PRESET_CANCEL_REASONS[0]);
                              setCancelReasonText('');
                            }}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-[10px] rounded-lg transition-colors flex items-center gap-1 select-none"
                          >
                            <Ban className="w-3 h-3" />
                            Cancel
                          </button>
                        </div>
                      </div>

                      {/* Items Loop */}
                      <div className="space-y-2 mb-3">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-sm bg-emerald-50/30 p-2 py-1.5 rounded-lg border border-emerald-100/50">
                            <div>
                              <p className="font-medium text-emerald-950">{item.productName}</p>
                            </div>
                            <span className="font-bold text-emerald-800 text-xs">
                              {item.quantity} ชิ้น
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.note && (
                        <p className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded-lg border border-gray-100 italic mb-2.5">
                          " {order.note} "
                        </p>
                      )}

                      {/* Inline cancel form for ready */}
                      {cancellingOrderId === order.id && (
                        <div className="bg-rose-50 p-3.5 rounded-xl border border-rose-200 text-left my-2 animate-fadeIn">
                          <label className="block text-[11px] font-bold text-rose-800 mb-1 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            ระบุเหตุผลการยกเลิกคำสั่งซื้อ:
                          </label>
                          <select
                            value={cancelPresetReason}
                            onChange={(e) => setCancelPresetReason(e.target.value)}
                            className="w-full p-1.5 border border-rose-200 bg-white rounded focus:outline-none mb-2 text-xs font-semibold text-rose-900"
                          >
                            {PRESET_CANCEL_REASONS.map(pr => (
                              <option key={pr} value={pr}>{pr}</option>
                            ))}
                          </select>
                          
                          <input
                            type="text"
                            placeholder="ระบุรายละเอียดเพิ่มเติม..."
                            value={cancelReasonText}
                            onChange={(e) => setCancelReasonText(e.target.value)}
                            className="w-full p-1.5 border border-rose-200 bg-white rounded text-xs focus:outline-none mb-2 text-rose-955 font-medium"
                          />

                          <div className="flex gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => setCancellingOrderId(null)}
                              className="px-2.5 py-1 bg-white border border-gray-300 text-gray-700 rounded text-xs font-bold"
                            >
                              ปิด
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelOrderSubmit(order.id)}
                              id={`staff-ready-confirm-cancel-${order.orderNumber}`}
                              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold select-none"
                            >
                              ยืนยันยกเลิกคำสั่งซื้อ
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
