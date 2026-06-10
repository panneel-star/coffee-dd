/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Coffee, Search, ClipboardList, ShieldAlert, KeyRound, CheckSquare, Info } from 'lucide-react';
import CustomerOrderView from './components/CustomerOrderView';
import CustomerTrackView from './components/CustomerTrackView';
import StaffDashboardView from './components/StaffDashboardView';
import AdminDashboardView from './components/AdminDashboardView';
import LoginView from './components/LoginView';
import { getCurrentUserLocal, localLogout, isFirebaseEnabled, AuthUser } from './firebase';

export default function App() {
  const [navTab, setNavTab] = useState<'order' | 'track' | 'staff' | 'admin'>('order');
  const [activeTrackOrderNumber, setActiveTrackOrderNumber] = useState<number | null>(null);
  
  // Real or Local Authorized Session state
  const [staffSession, setStaffSession] = useState<AuthUser | null>(null);
  const [adminSession, setAdminSession] = useState<AuthUser | null>(null);

  // Parse query parameter ?track=1001 to support direct automatic QR tracking!
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trackParam = params.get('track');
    if (trackParam) {
      const parsed = parseInt(trackParam);
      if (!isNaN(parsed) && parsed >= 1001) {
        setActiveTrackOrderNumber(parsed);
        setNavTab('track');
      }
    }

    // Refresh Session state
    const currentUser = getCurrentUserLocal();
    if (currentUser) {
      if (currentUser.role === 'admin') {
        setAdminSession(currentUser);
      } else {
        setStaffSession(currentUser);
      }
    }
  }, []);

  const handleOrderCreated = (order: any) => {
    // Automatically capture order and switch to tracking board
    setActiveTrackOrderNumber(order.orderNumber);
    setNavTab('track');
    
    // Smooth scroll to tracking box
    setTimeout(() => {
      document.getElementById('customer-track-container')?.scrollIntoView({ behavior: 'smooth' });
    }, 200);
  };

  const handleStaffLogout = async () => {
    await localLogout();
    setStaffSession(null);
  };

  const handleAdminLogout = async () => {
    await localLogout();
    setAdminSession(null);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between" id="app-wrapper">
      
      {/* ☕ Header Brand and Navigation bar */}
      <header className="bg-white border-b border-coffee-accent/40 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center py-4 gap-4">
            
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-coffee-dark text-white rounded-2xl flex items-center justify-center shadow-md border border-coffee-accent">
                <Coffee className="w-5 h-5" />
              </div>
              <div>
                <h1 className="serif text-3xl font-semibold italic text-coffee-dark tracking-tight">Brew & Bean</h1>
                <p className="text-[10px] text-coffee-medium tracking-widest font-semibold uppercase">คาเฟ่ อุ่นละไม • Order Management</p>
              </div>
            </div>

            {/* Nav Switch Links */}
            <nav className="flex bg-coffee-warm rounded-2xl p-1 border border-coffee-accent/25 overflow-x-auto max-w-full md:max-w-none">
              
              <button
                id="nav-tab-order"
                onClick={() => setNavTab('order')}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-300 ${
                  navTab === 'order' 
                    ? 'bg-coffee-dark text-white shadow-sm' 
                    : 'text-coffee-medium hover:text-coffee-dark hover:bg-white/30'
                }`}
              >
                🛍️ สั่งสินค้า (Order Menu)
              </button>

              <button
                id="nav-tab-track"
                onClick={() => setNavTab('track')}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-300 ${
                  navTab === 'track' 
                    ? 'bg-coffee-dark text-white shadow-sm' 
                    : 'text-coffee-medium hover:text-coffee-dark hover:bg-white/30'
                }`}
              >
                📋 ติดตามคิว (Track Kiosk)
              </button>

              <button
                id="nav-tab-staff"
                onClick={() => setNavTab('staff')}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-300 ${
                  navTab === 'staff' 
                    ? 'bg-coffee-dark text-white shadow-sm' 
                    : 'text-coffee-medium hover:text-coffee-dark hover:bg-white/30'
                }`}
              >
                👨‍🍳 Staff
              </button>

              <button
                id="nav-tab-admin"
                onClick={() => setNavTab('admin')}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-300 ${
                  navTab === 'admin' 
                    ? 'bg-coffee-dark text-white shadow-sm' 
                    : 'text-coffee-medium hover:text-coffee-dark hover:bg-white/30'
                }`}
              >
                👑 Admin
              </button>

            </nav>
          </div>
        </div>
      </header>

      {/* Main Canvas Body container */}
      <main className="flex-grow py-4" id="main-content-flow">
        
        {/* Firebase Config warning banner for Sandbox testing */}
        {!isFirebaseEnabled && (
          <div className="max-w-6xl mx-auto px-4 mb-4" id="sandbox-warning-banner">
            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-800">
              <span className="flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0 text-amber-500 animate-pulse" />
                <span>
                  <b>💡 โหมด Sandbox ปลอดภัย:</b> ตรวจพบการตั้งค่าเงื่อนไขทดลอง ระบบทำงานบน Local Storage เรียบร้อยแล้ว! เพื่อใช้ฐานข้อมูล Firestore และ Auth คลาวด์จริงสิบล้านคนเข้าใช้พร้อมกัน กรุณากดยอมรับสิทธิ์ Firebase ในเมนูตั้งค่า
                </span>
              </span>
            </div>
          </div>
        )}

        {/* View switching panel wrapper */}
        <div className="select-none_disabled">
          {navTab === 'order' && (
            <CustomerOrderView 
              onOrderCreated={handleOrderCreated} 
              onNavigateToTrack={(num) => {
                setActiveTrackOrderNumber(num);
                setNavTab('track');
              }}
            />
          )}

          {navTab === 'track' && (
            <CustomerTrackView 
              initialOrderNumber={activeTrackOrderNumber}
              onClearTrackSelection={() => setActiveTrackOrderNumber(null)}
            />
          )}

          {navTab === 'staff' && (
            staffSession ? (
              <StaffDashboardView 
                userEmail={staffSession.email} 
                onLogout={handleStaffLogout}
              />
            ) : (
              <LoginView 
                requiredRole="staff" 
                onLoginSuccess={(user) => setStaffSession(user)}
              />
            )
          )}

          {navTab === 'admin' && (
            adminSession ? (
              <AdminDashboardView 
                userEmail={adminSession.email} 
                onLogout={handleAdminLogout}
              />
            ) : (
              <LoginView 
                requiredRole="admin" 
                onLoginSuccess={(user) => setAdminSession(user)}
              />
            )
          )}
        </div>
      </main>

      {/* ☕ Footer Brand Sign credit */}
      <footer className="bg-coffee-dark text-coffee-accent border-t border-coffee-light/20 py-8 text-center text-xs mt-12">
        <div className="max-w-4xl mx-auto px-4 space-y-2">
          <p className="font-heading font-medium tracking-wide">☕ Warm Coffee Kiosk (ระบบติดตามงานร้านกาแฟ) • All Rights Reserved</p>
          <p className="text-[10px] text-coffee-accent/60">
            ระบบทำงานเรียลไทม์เพื่อดูแลพนักงานและอำนวยความสะดวกให้ลูกค้าผ่าน Firestore Real-time listeners
          </p>
        </div>
      </footer>

    </div>
  );
}

