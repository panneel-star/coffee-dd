import React, { useState, useEffect } from 'react';
import { Search, Coffee, Clock, CheckCircle2, XCircle, AlertCircle, Copy, Check } from 'lucide-react';
import { Order } from '../types';
import { subscribeToOrder } from '../firebase';
import { motion } from 'motion/react';

interface CustomerTrackViewProps {
  initialOrderNumber?: number | null;
  onClearTrackSelection?: () => void;
}

export default function CustomerTrackView({ initialOrderNumber, onClearTrackSelection }: CustomerTrackViewProps) {
  const [searchNumber, setSearchNumber] = useState(initialOrderNumber ? String(initialOrderNumber) : '');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [touched, setTouched] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Active tracking listener
  useEffect(() => {
    let orderNumToUse = initialOrderNumber;
    
    if (!orderNumToUse && searchNumber) {
      const parsed = parseInt(searchNumber.trim());
      if (!isNaN(parsed) && parsed >= 1001) {
        orderNumToUse = parsed;
      }
    }

    if (!orderNumToUse) {
      setTrackedOrder(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setTouched(true);

    const unsubscribe = subscribeToOrder(
      orderNumToUse,
      (order) => {
        setTrackedOrder(order);
        setIsLoading(false);
      },
      (err) => {
        console.error(err);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [initialOrderNumber, searchNumber]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchNumber.trim()) return;
    setTouched(true);
  };

  const copyStatusLink = () => {
    if (!trackedOrder) return;
    const link = `${window.location.origin}/?track=${trackedOrder.orderNumber}`;
    navigator.clipboard.writeText(link).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8" id="customer-track-container">
      
      {/* Search Header */}
      <div className="text-center mb-8">
        <h2 className="serif text-4xl italic font-semibold text-coffee-dark mb-2">🔍 ติดตามสถานะออเดอร์ (Live Track)</h2>
        <p className="text-sm text-coffee-light">กรอกหมายเลขคิวสำรับเครื่องดื่มของคุณ เพื่อดูความคืบหน้าระดับวินาที</p>
        
        <form onSubmit={handleSearchSubmit} className="mt-6 max-w-md mx-auto flex gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-coffee-light">
              <Search className="w-5 h-5" />
            </span>
            <input
              id="input-track-search"
              type="number"
              placeholder="กรอกหมายเลขออเดอร์ (เช่น 1001)"
              value={searchNumber}
              onChange={(e) => setSearchNumber(e.target.value)}
              className="w-full pl-10 pr-4 py-3.5 border border-coffee-accent/40 rounded-2xl bg-white text-coffee-dark focus:outline-none focus:ring-1 focus:ring-coffee-light font-bold text-center text-lg placeholder:font-normal placeholder:text-sm shadow-xs transition-all"
            />
          </div>
          {onClearTrackSelection && initialOrderNumber && (
            <button
              type="button"
              onClick={onClearTrackSelection}
              className="px-4 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold rounded-2xl text-xs transition-colors cursor-pointer"
            >
              ล้างค่า
            </button>
          )}
        </form>
      </div>

      {isLoading ? (
        <div id="tracking-loading-state" className="flex flex-col items-center justify-center py-16 text-coffee-light font-heading">
          <svg className="animate-spin h-10 w-10 text-coffee-dark mb-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-sm font-semibold">กำลังตรวจสอบออเดอร์ในฐานข้อมูล...</p>
        </div>
      ) : trackedOrder ? (
        // Order Status Canvas
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-coffee-accent/40"
          id="tracking-order-dashboard"
        >
          {/* Header tracking stats */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-6 border-b border-coffee-warm gap-4">
            <div>
              <span className="text-xs px-3 py-1 rounded-full font-bold bg-coffee-warm text-coffee-medium tracking-wide uppercase select-none">
                Coffee Shop Queue
              </span>
              <h3 className="serif text-3xl font-semibold italic text-coffee-dark mt-1">ออเดอร์ #{trackedOrder.orderNumber}</h3>
              <p className="text-xs text-gray-450 mt-0.5">
                สั่งเมื่อ: {new Date(trackedOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} น.
              </p>
            </div>

            {/* Status badges */}
            <div className="self-stretch sm:self-auto flex items-center justify-between sm:justify-start gap-3">
              {trackedOrder.status === 'preparing' && (
                <div id="status-badge-preparing" className="px-4 py-2 bg-amber-50 text-amber-700 font-extrabold border border-amber-200 rounded-2xl flex items-center gap-1.5 text-sm animate-pulse shadow-xs">
                  <span className="w-2.5 h-2.5 bg-amber-500 rounded-full inline-block font-mono"></span>
                  🔴 กำลังเตรียมสินค้า
                </div>
              )}
              {trackedOrder.status === 'ready' && (
                <div id="status-badge-ready" className="px-4 py-2 bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200 rounded-2xl flex items-center gap-1.5 text-sm shadow-xs select-none">
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block animate-ping"></span>
                  🟢 พร้อมเสริฟ/Ready to serve
                </div>
              )}
              {trackedOrder.status === 'cancelled' && (
                <div id="status-badge-cancelled" className="px-4 py-2 bg-rose-50 text-rose-700 font-extrabold border border-rose-200 rounded-2xl flex items-center gap-1.5 text-sm shadow-xs">
                  <span className="w-2.5 h-2.5 bg-rose-500 rounded-full inline-block"></span>
                  🔴 ยกเลิกคำสั่งซื้อ!!
                </div>
              )}
            </div>
          </div>

          {/* Visual Order State Flow */}
          {trackedOrder.status !== 'cancelled' ? (
            trackedOrder.status === 'ready' ? (
              // Hide timeline when status is 'ready' as requested ("ไม่ต้องติดตามสถานะ เพราะลูกค้ารออยู่ในร้าน")
              <div className="py-8 my-4 text-center rounded-2xl bg-emerald-50/50 border border-emerald-200/50">
                <Coffee className="w-14 h-14 text-emerald-600 mx-auto stroke-[1.2] mb-3 animate-bounce" />
                <h4 className="serif text-3xl font-semibold italic text-emerald-800">พร้อมเสริฟ/Ready to serve</h4>
                <p className="text-sm font-bold text-emerald-900 mt-2 px-6">
                  🍵 บาริสต้าได้เตรียมเครื่องดื่มของคุณเสร็จสิ้นเรียบร้อยแล้ว!
                </p>
                <div className="mt-4 bg-white/70 border border-emerald-200 rounded-xl p-3 max-w-sm mx-auto shadow-xs text-xs">
                  กรุณาแจ้งหมายเลขคิว <b>#{trackedOrder.orderNumber}</b> เพื่อรับสินค้าที่เคาน์เตอร์ได้ทันที
                </div>
              </div>
            ) : (
              <div className="py-10">
                <div className="relative">
                  {/* Connecting track line */}
                  <div className="absolute top-[21px] left-10 right-10 h-1 bg-coffee-warm rounded-full -z-0">
                    <div 
                      className={`h-full bg-coffee-dark rounded-full transition-all duration-700 ${
                        trackedOrder.status === 'ready' ? 'w-full' : 'w-1/2'
                      }`}
                    />
                  </div>

                  {/* Tracking node points */}
                  <div className="flex justify-between items-center relative z-10 px-4">
                    {/* Step 1: Submit */}
                    <div className="flex flex-col items-center">
                      <div className="w-11 h-11 rounded-full bg-coffee-dark border border-coffee-accent text-white flex items-center justify-center font-bold text-sm shadow-sm">
                        1
                      </div>
                      <span className="text-xs font-bold text-coffee-dark mt-2.5">รับออเดอร์แล้ว</span>
                    </div>

                    {/* Step 2: Preparing */}
                    <div className="flex flex-col items-center">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm shadow-sm transition-all duration-300 border ${
                        trackedOrder.status === 'preparing' || trackedOrder.status === 'ready'
                          ? 'bg-coffee-medium text-white border-coffee-accent'
                          : 'bg-white text-gray-400 border-gray-200'
                      }`}>
                        {trackedOrder.status === 'preparing' ? (
                          <Coffee className="w-5 h-5 animate-bounce" />
                        ) : '2'}
                      </div>
                      <span className={`text-xs mt-2.5 ${trackedOrder.status === 'preparing' || trackedOrder.status === 'ready' ? 'font-bold text-coffee-medium' : 'text-gray-400'}`}>
                        กำลังปรุงแก้วโปรด
                      </span>
                    </div>

                    {/* Step 3: Ready */}
                    <div className="flex flex-col items-center">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm shadow-sm transition-all duration-300 border ${
                        trackedOrder.status === 'ready'
                          ? 'bg-emerald-600 text-white border-emerald-300 scale-110'
                          : 'bg-white text-gray-400 border-gray-200'
                      }`}>
                        {trackedOrder.status === 'ready' ? (
                          <CheckCircle2 className="w-5 h-5 animate-pulse" />
                        ) : '3'}
                      </div>
                      <span className={`text-xs mt-2.5 ${trackedOrder.status === 'ready' ? 'font-extrabold text-emerald-600' : 'text-gray-400'}`}>
                        พร้อมรับสินค้า!
                      </span>
                    </div>
                  </div>
                </div>

                {trackedOrder.status === 'ready' && (
                  <div className="mt-8 bg-emerald-50/75 border border-emerald-200 rounded-2xl p-4 text-center text-emerald-800 animate-pulse">
                    <p className="font-bold text-lg">💡 ออเดอร์ของคุณพร้อมต้อนรับแล้ว!</p>
                    <p className="text-xs mt-1">กรุณาแจ้งหมายเลขคิว <b>#{trackedOrder.orderNumber}</b> เพื่อรับสินค้าที่เคาน์เตอร์</p>
                  </div>
                )}
              </div>
            )
          ) : (
            // Cancelled state text or message
            <div className="py-8 my-4 text-center rounded-2xl bg-rose-50/50 border border-rose-200/50">
              <XCircle className="w-14 h-14 text-rose-600 mx-auto stroke-[1.2] mb-3" />
              <h4 className="serif text-2xl font-semibold italic text-rose-800">ยกเลิกรายการแล้ว / Cancelled</h4>
              <p className="text-sm font-semibold text-rose-950 mt-2">
                ออเดอร์หมายเลข #{trackedOrder.orderNumber} นี้ถูกยกเลิกแล้ว
              </p>
            </div>
          )}

          {/* Receipt section breakdown */}
          <div className="max-w-xl mx-auto mt-6 pt-6 border-t border-coffee-warm">
            
            {/* Summary Items specifications */}
            <div>
              <h4 className="font-bold text-sm text-coffee-dark mb-3 flex items-center gap-1.5 justify-center">
                <Coffee className="w-4 h-4 text-coffee-light" /> สรุปรายการสินค้า:
              </h4>

              <div className="bg-coffee-warm/30 rounded-2xl p-4 border border-coffee-accent/20 space-y-3.5">
                {trackedOrder.items.map((item, index) => (
                  <div key={index} className="flex justify-between items-start text-sm">
                    <div>
                      <p className="font-bold text-coffee-dark">{item.productName}</p>
                      <p className="text-xs text-gray-500">฿ {item.price} × {item.quantity}</p>
                    </div>
                    <span className="font-bold text-coffee-dark font-mono">฿ {item.price * item.quantity}</span>
                  </div>
                ))}

                {trackedOrder.note && (
                  <div className="pt-2 border-t border-coffee-accent/30 text-xs">
                    <p className="font-semibold text-coffee-medium mb-1">📝 หมายเหตุออเดอร์:</p>
                    <p className="text-gray-600 italic bg-white/70 p-2.5 rounded-lg border border-coffee-accent/20">"{trackedOrder.note}"</p>
                  </div>
                )}

                <div className="pt-3 border-t border-coffee-accent/30 flex justify-between items-center text-sm">
                  <span className="font-semibold text-gray-500">ยอดสุทธิ:</span>
                  <span className="text-xl font-bold text-coffee-dark font-mono">
                    ฿ {trackedOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)}
                  </span>
                </div>
              </div>

              {/* Share & Copy button line */}
              <div className="flex gap-2 mt-4 justify-center">
                <button
                  type="button"
                  onClick={copyStatusLink}
                  className="px-3.5 py-1.5 bg-white border border-coffee-accent/60 text-xs font-semibold rounded-lg text-coffee-dark hover:bg-coffee-warm active:scale-95 transition-all flex items-center gap-1.5 select-none cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" /> นำลิงก์คัดลอกแล้ว
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-coffee-medium" /> คัดลอกลิงก์คิว
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </motion.div>
      ) : touched ? (
        // Not Found visual state
        <div id="tracking-not-found-state" className="bg-white rounded-3xl p-10 shadow-xs border border-coffee-accent/40 text-center max-w-md mx-auto">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3 stroke-[1.5]" />
          <h4 className="text-lg font-bold text-coffee-dark mb-1">ไม่พบรายการสั่งซื้อ !</h4>
          <p className="text-sm text-gray-500">กรุณาตรวจสอบหมายเลขออเดอร์ใหม่อีกครั้ง หรือเข้าหน้าสั่งเครื่องดื่มเพื่อเปิดตั๋วสั่งใหม่</p>
        </div>
      ) : (
        // Prompt tracking screen
        <div id="tracking-prompt-state" className="bg-coffee-cream/30 border border-coffee-accent/30 rounded-3xl p-10 text-center max-w-lg mx-auto">
          <Clock className="w-12 h-12 text-coffee-light mx-auto mb-3 stroke-[1.2]" />
          <h4 className="text-base font-bold text-coffee-dark mb-1">กรอกข้อมูลเพื่อติดตามสถานะ</h4>
          <p className="text-xs text-gray-500">ค้นหาเลขออร์เดอร์ (เช่น 1001 หรือ 1002) เพื่อเริ่มวิเคราะห์ความคืบหน้าของออร์เดอร์แบบ Real-time</p>
          <div className="mt-4 flex gap-2 justify-center text-[11px] text-coffee-medium font-semibold select-none">
            <span className="bg-white px-2.5 py-1 rounded-full border border-coffee-accent/30 cursor-pointer hover:bg-white" onClick={() => { setSearchNumber('1001'); }}>ลองด่วน 1001</span>
            <span className="bg-white px-2.5 py-1 rounded-full border border-coffee-accent/30 cursor-pointer hover:bg-white" onClick={() => { setSearchNumber('1002'); }}>ลองด่วน 1002</span>
          </div>
        </div>
      )}

    </div>
  );
}
