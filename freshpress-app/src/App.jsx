import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  PlusCircle, 
  Search, 
  X, 
  CheckCircle,
  Menu,
  Droplets,
  Wind,
  Truck,
  Layers,
  Activity,
  History,
  TrendingUp,
  Clock,
  Sparkles,
  User,
  Mail,
  Lock,
  Loader2,
  LogOut
} from 'lucide-react';

axios.defaults.withCredentials = true;

// --- Constants ---
const GARMENT_TYPES = [
  { name: 'Shirt', price: 80, icon: '👕' },
  { name: 'Trousers / Pants', price: 100, icon: '👖' },
  { name: 'Suit (Jacket)', price: 250, icon: '🧥' },
  { name: 'Suit (Full)', price: 450, icon: '🕴️' },
  { name: 'Saree', price: 200, icon: '👘' },
  { name: 'Dress / Gown', price: 300, icon: '👗' },
  { name: 'Blanket', price: 350, icon: '🛏️' },
];

const SERVICE_MULTIPLIERS = {
  'Dry Clean': 1.0,
  'Wash & Press': 0.7,
  'Press Only': 0.4,
  'Stain Removal': 1.5,
};

const GST_RATE = 0.18;

const getStoredOrders = () => {
  const data = localStorage.getItem('freshpress_premium_orders');
  return data ? JSON.parse(data) : [];
};
const saveOrders = (orders) => {
  localStorage.setItem('freshpress_premium_orders', JSON.stringify(orders));
};

// --- Main Component ---
export default function App() {
  const [orders, setOrders] = useState([]);
  const [view, setView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [activeUser, setActiveUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data } = await axios.get('/api/auth/profile');
        setActiveUser(data);
      } catch {
        setActiveUser(null);
      } finally {
        setIsLoadingAuth(false);
      }
    };
    checkAuth();
    setOrders(getStoredOrders());
    const timer = setTimeout(() => setShowSplash(false), 4200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => { saveOrders(orders); }, [orders]);

  const addOrder = (order) => {
    const newOrder = {
      ...order,
      id: `FP${String(orders.length + 1).padStart(4, '0')}`,
      createdAt: new Date().toISOString(),
      pulseIndex: Math.floor(Math.random() * 100)
    };
    setOrders([newOrder, ...orders]);
    setView('orders');
  };

  const updateOrderStatus = (id, status) => {
    setOrders(orders.map(o => o.id === id ? { ...o, status } : o));
  };

  const handleLogout = async () => {
    try {
      await axios.post('/api/auth/logout');
      setActiveUser(null);
    } catch (e) {
      console.error('Logout failed', e);
    }
  };

  return (
    <div className="min-h-screen bg-[#000800] text-[#b8ffca] font-['Outfit',sans-serif]">
      <AnimatePresence>
        {showSplash && <SplashScreen key="splash" />}
      </AnimatePresence>

      {!showSplash && !isLoadingAuth && !activeUser && (
        <AuthScreen onLogin={(user) => setActiveUser(user)} />
      )}

      {!showSplash && !isLoadingAuth && activeUser && (
        <div className="flex h-screen overflow-hidden">
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 md:hidden"
                onClick={() => setSidebarOpen(false)}
              />
            )}
          </AnimatePresence>

          <Sidebar view={view} setView={setView} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} onLogout={handleLogout} />

          <main className="flex-1 flex flex-col min-w-0 relative h-full">
            {/* Header */}
            <header className="h-20 shrink-0 flex items-center justify-between px-8 bg-[#000800]/80 backdrop-blur-xl border-b border-[#00ff41]/10 z-30 sticky top-0">
              <div className="flex items-center gap-4">
                <button onClick={() => setSidebarOpen(true)} className="p-2 md:hidden hover:bg-[#00ff41]/10 rounded-lg transition-colors">
                  <Menu size={24} className="text-[#00ff41]/70" />
                </button>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight capitalize text-white">{view}</h2>
                  <div className="flex items-center gap-2 text-[10px] text-[#00ff41] font-bold uppercase tracking-widest mt-0.5">
                    <Activity size={10} className="animate-pulse" /> Live Workspace
                  </div>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-6">
                <div className="flex flex-col items-end">
                  <span className="text-xs text-[#00ff41]/40 font-medium">Session Active</span>
                  <span className="text-sm font-bold text-white">{activeUser.name}</span>
                </div>
                <div className="relative group">
                  <div className="absolute inset-0 bg-[#00ff41] blur-md opacity-15 group-hover:opacity-30 transition-opacity rounded-full" />
                  <div className="w-11 h-11 bg-[#031203] border border-[#00ff41]/40 rounded-2xl flex items-center justify-center font-bold text-lg text-[#00ff41] relative z-10 matrix-glow">
                    {activeUser.name.charAt(0).toUpperCase()}
                  </div>
                </div>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar relative p-4 md:p-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={view}
                  initial={{ opacity: 0, scale: 0.98, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.02, y: -10 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="max-w-7xl mx-auto h-full"
                >
                  {view === 'dashboard' && <DashboardView orders={orders} />}
                  {view === 'orders' && <OrdersView orders={orders} updateStatus={updateOrderStatus} />}
                  {view === 'new' && <NewOrderView onSave={addOrder} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>
      )}
    </div>
  );
}

// ==========================================
// AUTH SCREEN
// ==========================================
function AuthScreen({ onLogin }) {
  const [loading, setLoading] = useState(false);

  const handleGetStarted = () => {
    setLoading(true);
    // Simulate a brief loading state for impact
    setTimeout(() => {
      onLogin({ name: 'Guest Operative', email: 'guest@freshpress.io' });
      setLoading(false);
    }, 800);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen bg-[#000800] flex">
      {/* Left Panel */}
      <div className="hidden lg:flex w-[45%] relative flex-col justify-between p-16 overflow-hidden border-r border-[#00ff41]/10 bg-[#000f00]">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-[#00ff41]/6 via-transparent to-transparent z-0" />
        <div className="absolute -bottom-40 -left-20 w-[600px] h-[600px] bg-[#00ff41]/6 blur-[120px] rounded-full z-0" />
        <div className="absolute top-20 right-10 w-[200px] h-[200px] bg-[#00ff41]/4 blur-[80px] rounded-full z-0" />
        <div className="absolute inset-0 scanlines z-0" />

        <div className="relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-black border border-[#00ff41]/50 flex items-center justify-center text-[#00ff41] font-black text-2xl shadow-[0_0_20px_rgba(0,255,65,0.3)]">
            F
          </div>
          <span className="text-xl font-black text-white tracking-widest uppercase">FreshPress</span>
        </div>

        <div className="relative z-10">
          <h2 className="text-5xl font-black text-white leading-tight tracking-tighter mb-8">
            The Intelligent <br />
            <span className="neon-text">Workspace</span> for <br />
            Modern Care.
          </h2>
          <p className="text-lg text-[#00ff41]/50 font-medium leading-relaxed max-w-sm">
            Streamline your dry cleaning empire with real-time lifecycle tracking and advanced analytics.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-8">
          <div>
            <p className="text-2xl font-black text-white">99%</p>
            <p className="text-[10px] font-bold text-[#00ff41]/40 uppercase tracking-widest mt-1">Uptime</p>
          </div>
          <div className="w-px h-10 bg-[#00ff41]/15" />
          <div>
            <p className="text-2xl font-black text-white">2k+</p>
            <p className="text-[10px] font-bold text-[#00ff41]/40 uppercase tracking-widest mt-1">Orders/Day</p>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-[55%] flex items-center justify-center p-6 relative bg-[#000800]">
        <div className="absolute top-1/3 right-10 w-[350px] h-[350px] bg-[#00ff41]/4 blur-[120px] rounded-full pointer-events-none" />

        <motion.div
          className="w-full max-w-md bg-[#010f01] backdrop-blur-3xl border border-[#00ff41]/15 shadow-[0_0_40px_rgba(0,255,65,0.06)] rounded-[3rem] p-10 sm:p-12 relative z-10 text-center"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex flex-col mb-12 items-center">
            <div className="w-20 h-20 rounded-3xl bg-[#00ff41]/10 border border-[#00ff41]/30 flex items-center justify-center mb-8 matrix-glow">
              <Activity size={40} className="text-[#00ff41]" />
            </div>
            <h1 className="text-5xl font-black text-white mb-4 tracking-tighter">
              Ready for <br/> <span className="neon-text">Operations.</span>
            </h1>
            <p className="text-sm text-[#00ff41]/40 font-bold tracking-wide max-w-[280px]">
              Initialize the core command center and begin garment lifecycle management.
            </p>
          </div>

          <button 
            disabled={loading} 
            onClick={handleGetStarted}
            className="w-full h-24 flex justify-center items-center gap-4 bg-[#00ff41] text-black hover:bg-[#00cc33] font-black rounded-3xl shadow-[0_0_40px_rgba(0,255,65,0.3)] transition-all transform hover:-translate-y-2 active:scale-95 disabled:opacity-40 uppercase tracking-[0.2em] text-sm"
          >
            {loading ? <Loader2 size={24} className="animate-spin" /> : (
              <>Get Started <CheckCircle size={20} /></>
            )}
          </button>

          <p className="mt-10 text-[10px] font-black uppercase tracking-[0.3em] text-[#00ff41]/20">
            System Node: FreshPress Operational Layer 3.0
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ==========================================
// FRESHPRESS PULSE
// ==========================================
function FreshPressPulse({ orders }) {
  const activeOrders = orders.filter(o => o.status !== 'Delivered').slice(0, 10);

  return (
    <div className="relative w-full py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-2 h-2 rounded-full bg-[#00ff41] animate-pulse shadow-[0_0_8px_#00ff41]" />
        <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#00ff41]/60">Order Lifecycle Pulse</h3>
      </div>

      <div className="flex gap-6 overflow-x-auto pb-4 custom-scrollbar no-scrollbar scroll-smooth">
        {activeOrders.length === 0 ? (
          <div className="w-full h-32 border border-dashed border-[#00ff41]/15 rounded-2xl flex items-center justify-center text-[#00ff41]/30 italic">
            Waiting for intake...
          </div>
        ) : activeOrders.map((o, i) => (
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            key={o.id}
            className="shrink-0 w-[300px] h-48 bg-[#010f01] border border-[#00ff41]/15 rounded-[2.5rem] p-6 relative overflow-hidden group hover:border-[#00ff41]/35 transition-all hover:shadow-[0_0_20px_rgba(0,255,65,0.08)]"
          >
            {/* Gloss */}
            <div className="absolute -top-[50%] -left-[20%] w-[150%] h-[150%] bg-gradient-to-br from-[#00ff41]/5 to-transparent rotate-45 pointer-events-none group-hover:translate-x-10 transition-transform duration-1000" />

            <div className="flex justify-between items-start mb-4 relative z-10">
              <div>
                <p className="text-[10px] font-bold text-[#00ff41] uppercase tracking-widest">{o.id}</p>
                <h4 className="text-lg font-bold truncate max-w-[140px] tracking-tight text-white">{o.customerName}</h4>
              </div>
              <div className="w-10 h-10 rounded-xl bg-black border border-[#00ff41]/20 flex items-center justify-center text-xl">
                {o.items?.[0]?.icon || '👕'}
              </div>
            </div>

            <div className="mt-8 relative z-10 px-2">
              <div className="h-[3px] w-full bg-[#00ff41]/8 rounded-full overflow-hidden">
                <motion.div
                  className={`absolute left-0 top-0 h-full ${getStatusColor(o.status)} shadow-[0_0_8px_rgba(0,255,65,0.6)]`}
                  animate={{ width: getStatusPercent(o.status) }}
                  transition={{ duration: 1.5, ease: 'circOut' }}
                />
              </div>
              <div className="flex justify-between mt-4">
                <LifecycleIcon icon={Droplets} active={['Received','Processing','Ready'].includes(o.status)} label="Clean" />
                <LifecycleIcon icon={Wind}     active={['Processing','Ready'].includes(o.status)}            label="Press" />
                <LifecycleIcon icon={Layers}   active={['Ready'].includes(o.status)}                         label="Pack"  />
                <LifecycleIcon icon={Truck}    active={false}                                                 label="Out"   />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function LifecycleIcon({ icon: Icon, active, label }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`p-2 rounded-lg transition-all duration-500 ${
        active
          ? 'bg-[#00ff41] text-black shadow-[0_0_12px_rgba(0,255,65,0.5)] scale-110'
          : 'bg-[#00ff41]/5 text-[#00ff41]/25'
      }`}>
        <Icon size={12} />
      </div>
      <span className={`text-[7px] font-black uppercase tracking-widest ${active ? 'text-[#00ff41]' : 'text-[#00ff41]/20'}`}>{label}</span>
    </div>
  );
}

function getStatusPercent(status) {
  switch (status) {
    case 'Received':   return '25%';
    case 'Processing': return '60%';
    case 'Ready':      return '90%';
    case 'Delivered':  return '100%';
    default:           return '0%';
  }
}

function getStatusColor(status) {
  switch (status) {
    case 'Received':   return 'bg-[#00ff41]';
    case 'Processing': return 'bg-amber-400';
    case 'Ready':      return 'bg-emerald-400';
    case 'Delivered':  return 'bg-[#00ff41]';
    default:           return 'bg-gray-600';
  }
}

// ==========================================
// SIDEBAR
// ==========================================
function Sidebar({ view, setView, sidebarOpen, setSidebarOpen, onLogout }) {
  return (
    <aside className={`fixed md:static inset-y-0 left-0 bg-[#000f00] border-r border-[#00ff41]/10 w-72 z-50 transform transition-all duration-500 ease-[0.22,1,0.36,1] ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} flex flex-col relative overflow-hidden`}>
      {/* Top ambient */}
      <div className="absolute top-0 left-0 w-full h-48 bg-gradient-to-b from-[#00ff41]/6 to-transparent pointer-events-none" />
      {/* Scanlines */}
      <div className="absolute inset-0 scanlines pointer-events-none" />

      <div className="p-10 flex items-center gap-4 relative z-10">
        <div className="w-12 h-12 rounded-2xl bg-black border border-[#00ff41]/50 flex items-center justify-center text-[#00ff41] font-black text-2xl shadow-[0_0_20px_rgba(0,255,65,0.25)] matrix-glow">
          F
        </div>
        <div>
          <h1 className="font-black text-xl tracking-tighter leading-none text-white">FRESHPRESS</h1>
          <p className="text-[10px] text-[#00ff41] font-bold tracking-[0.2em] mt-1 uppercase">Operations</p>
        </div>
      </div>

      <nav className="flex-1 px-6 space-y-3 relative z-10">
        {[
          { id: 'dashboard', icon: LayoutDashboard, label: 'Analytics Hub' },
          { id: 'orders',    icon: ShoppingBag,     label: 'Active Ledger' },
          { id: 'new',       icon: PlusCircle,      label: 'Intake Portal' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => { setView(item.id); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 text-sm font-bold tracking-tight group ${
              view === item.id
                ? 'bg-[#00ff41] text-black shadow-[0_0_20px_rgba(0,255,65,0.3)]'
                : 'text-[#00ff41]/40 hover:bg-[#00ff41]/8 hover:text-[#00ff41]'
            }`}
          >
            <item.icon size={20} className={view === item.id ? 'text-black' : 'group-hover:scale-110 transition-transform'} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-8 space-y-4 relative z-10">
        <div className="bg-[#00ff41]/5 border border-[#00ff41]/12 rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 w-24 h-24 bg-[#00ff41]/10 blur-2xl group-hover:bg-[#00ff41]/20 transition-colors" />
          <p className="text-[10px] font-bold text-[#00ff41] uppercase tracking-widest mb-1">Status Pro</p>
          <p className="text-xs text-[#00ff41]/40 leading-relaxed font-medium">Elevating garment care through intelligence.</p>
        </div>

        <button onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-5 py-4 rounded-2xl bg-red-500/5 hover:bg-red-500/10 text-red-500/50 hover:text-red-400 text-xs font-black uppercase tracking-widest transition-all border border-red-500/10"
        >
          <LogOut size={16} /> Terminate
        </button>
      </div>
    </aside>
  );
}

// ==========================================
// DASHBOARD
// ==========================================
function DashboardView({ orders }) {
  const stats = useMemo(() => {
    const pending = orders.filter(o => ['Received','Processing'].includes(o.status)).length;
    const ready   = orders.filter(o => o.status === 'Ready').length;
    const revenue = orders.reduce((sum, o) => sum + o.total, 0);
    return [
      { label: 'Flux Orders', val: orders.length,              icon: Layers,     color: 'neon' },
      { label: 'High Priority', val: pending,                  icon: Clock,      color: 'amber' },
      { label: 'Ready Mode', val: ready,                       icon: CheckCircle,color: 'emerald' },
      { label: 'Net Revenue', val: `₹${revenue.toLocaleString()}`, icon: TrendingUp, color: 'neon' },
    ];
  }, [orders]);

  return (
    <div className="space-y-12 pb-20">
      <FreshPressPulse orders={orders} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s, i) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            key={i}
            className="bg-[#010f01] border border-[#00ff41]/12 rounded-[2.5rem] p-8 hover:border-[#00ff41]/30 transition-all hover:shadow-[0_0_20px_rgba(0,255,65,0.06)] relative group"
          >
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 ${
              s.color === 'neon'    ? 'bg-[#00ff41]/10 text-[#00ff41] shadow-[0_0_12px_rgba(0,255,65,0.2)]' :
              s.color === 'amber'  ? 'bg-amber-500/10 text-amber-400' :
              'bg-emerald-500/10 text-emerald-400'
            }`}>
              <s.icon size={28} strokeWidth={2.5} />
            </div>
            <p className="text-xs font-bold text-[#00ff41]/40 uppercase tracking-[0.2em]">{s.label}</p>
            <h3 className="text-4xl font-black mt-2 text-white tabular-nums tracking-tighter">{s.val}</h3>
            <div className="absolute top-6 right-8 opacity-0 group-hover:opacity-100 transition-opacity">
              <Sparkles size={16} className="text-[#00ff41]/30" />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Activity Log */}
        <div className="lg:col-span-2 bg-[#010f01] border border-[#00ff41]/12 rounded-[2.5rem] p-10 relative overflow-hidden">
          <div className="flex justify-between items-center mb-10">
            <div>
              <h3 className="text-2xl font-black tracking-tight text-white">Recent Activity Log</h3>
              <p className="text-sm text-[#00ff41]/35 mt-1 font-medium italic">Latest order snapshots from the floor.</p>
            </div>
            <button className="px-5 py-2.5 bg-[#00ff41]/6 hover:bg-[#00ff41]/14 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-[#00ff41]/12 text-[#00ff41]/60 hover:text-[#00ff41]">View History</button>
          </div>

          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="text-center py-20 text-[#00ff41]/25 font-medium">No order data available yet.</div>
            ) : orders.slice(0, 4).map(o => (
              <div key={o.id} className="group flex items-center justify-between p-6 bg-[#00ff41]/[0.02] hover:bg-[#00ff41]/[0.05] rounded-[2rem] border border-[#00ff41]/8 transition-all hover:border-[#00ff41]/20">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-black border border-[#00ff41]/15 flex items-center justify-center text-2xl">
                    {o.items?.[0]?.icon || '👕'}
                  </div>
                  <div>
                    <div className="text-[10px] font-black text-[#00ff41] mb-0.5 tracking-widest">{o.id}</div>
                    <h4 className="font-bold text-lg leading-none tracking-tight text-white">{o.customerName}</h4>
                    <p className="text-xs text-[#00ff41]/35 mt-1.5 font-medium">{o.items?.length || 0} Specialized Items</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-white tabular-nums tracking-tighter">₹{o.total.toLocaleString()}</div>
                  <StatusBadge status={o.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Intelligence Panel */}
        <div className="bg-[#010f01] border border-[#00ff41]/15 rounded-[2.5rem] p-10 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-40 h-40 bg-[#00ff41]/5 blur-[60px] rounded-full pointer-events-none" />
          <div className="relative z-10">
            <h3 className="text-2xl font-black leading-tight tracking-tighter mb-4 text-white">Operations <br /> Intelligence</h3>
            <p className="text-sm text-[#00ff41]/40 font-medium leading-relaxed mb-8">System health optimal. Processing efficiency peak.</p>

            <div className="space-y-6">
              <div className="p-5 bg-black/50 rounded-[2rem] border border-[#00ff41]/8">
                <p className="text-[10px] font-black text-[#00ff41]/40 mb-3 uppercase tracking-widest">Load Density</p>
                <div className="h-2 bg-[#00ff41]/8 rounded-full overflow-hidden">
                  <div className="h-full bg-[#00ff41] w-[65%] shadow-[0_0_8px_rgba(0,255,65,0.6)]" />
                </div>
              </div>
              <div className="p-5 bg-black/50 rounded-[2rem] border border-[#00ff41]/8">
                <p className="text-[10px] font-black text-[#00ff41]/40 mb-3 uppercase tracking-widest">Thermal Output</p>
                <div className="h-2 bg-[#00ff41]/8 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 w-[42%] shadow-[0_0_8px_rgba(251,191,36,0.4)]" />
                </div>
              </div>
            </div>
          </div>
          <div className="relative z-10 pt-8 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00ff41] animate-pulse shadow-[0_0_6px_#00ff41]" />
            <span className="text-[9px] font-black text-[#00ff41] uppercase tracking-[0.25em]">Autonomic Node Active</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// ORDERS VIEW
// ==========================================
function OrdersView({ orders, updateStatus }) {
  const [search, setSearch] = useState('');
  const filtered = orders.filter(o =>
    o.id.toLowerCase().includes(search.toLowerCase()) ||
    (o.customerName && o.customerName.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="bg-[#010f01] border border-[#00ff41]/12 rounded-[2.5rem] flex flex-col h-[calc(100vh-180px)] overflow-hidden shadow-2xl">
      <div className="p-8 border-b border-[#00ff41]/8 flex flex-col sm:flex-row gap-6 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-[#00ff41]/30" size={20} />
          <input
            type="text"
            placeholder="Query records..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-black/60 border border-[#00ff41]/12 rounded-[1.5rem] py-5 pl-16 pr-6 text-sm focus:outline-none focus:border-[#00ff41]/50 focus:ring-1 focus:ring-[#00ff41]/15 transition-all font-bold text-white placeholder:text-[#00ff41]/20"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto no-scrollbar">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead className="bg-black/40 sticky top-0 z-20 text-[10px] uppercase font-black tracking-[0.3em] text-[#00ff41]/35 border-b border-[#00ff41]/8">
            <tr>
              <th className="p-8 pl-12 font-bold">Sequence</th>
              <th className="p-8 font-bold">Client Identity</th>
              <th className="p-8 font-bold">Status Profile</th>
              <th className="p-8 font-bold">Financials</th>
              <th className="p-8 pr-12 font-bold text-right">Modifier</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan="5" className="p-24 text-center text-[#00ff41]/20 font-black uppercase tracking-[0.4em] italic text-xs">No records found</td></tr>
            ) : filtered.map((o, idx) => (
              <motion.tr
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.03 }}
                key={o.id}
                className="border-b border-[#00ff41]/[0.04] hover:bg-[#00ff41]/[0.03] transition-colors group"
              >
                <td className="p-8 pl-12 font-black text-[#00ff41] text-sm tracking-widest">{o.id}</td>
                <td className="p-8">
                  <div className="font-bold text-white text-lg tracking-tight">{o.customerName}</div>
                  <div className="text-xs text-[#00ff41]/35 mt-1 font-medium">{o.customerPhone}</div>
                </td>
                <td className="p-8"><StatusBadge status={o.status} /></td>
                <td className="p-8 font-black text-white tabular-nums tracking-tighter text-lg">₹{o.total.toLocaleString()}</td>
                <td className="p-8 pr-12 text-right">
                  <div className="relative inline-block group/sel">
                    <select
                      value={o.status}
                      onChange={e => updateStatus(o.id, e.target.value)}
                      className="bg-black border border-[#00ff41]/15 px-6 py-4 rounded-[1.25rem] text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-[#00ff41]/50 transition-all appearance-none cursor-pointer pr-12 text-[#00ff41]/50 hover:text-[#00ff41]"
                    >
                      <option value="Received">Intake</option>
                      <option value="Processing">Cleanse</option>
                      <option value="Ready">Finish</option>
                      <option value="Delivered">Success</option>
                    </select>
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-[#00ff41]/30">
                      <Layers size={14} />
                    </div>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==========================================
// NEW ORDER VIEW
// ==========================================
function NewOrderView({ onSave }) {
  const [form, setForm] = useState({ name: '', phone: '' });
  const [items, setItems] = useState([{ type: GARMENT_TYPES[0].name, service: 'Dry Clean', qty: 1 }]);

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };
  const removeItem = (index) => {
    if (items.length > 1) setItems(items.filter((_, i) => i !== index));
  };
  const calcItemTotal = (item) => {
    const garment = GARMENT_TYPES.find(g => g.name === item.type);
    return (garment?.price || 0) * (SERVICE_MULTIPLIERS[item.service] || 1) * item.qty;
  };
  const subtotal = items.reduce((s, i) => s + calcItemTotal(i), 0);
  const gst   = subtotal * GST_RATE;
  const total = subtotal + gst;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.phone) return;
    onSave({
      customerName: form.name,
      customerPhone: form.phone,
      items: items.map(it => ({ ...it, icon: GARMENT_TYPES.find(g => g.name === it.type)?.icon })),
      subtotal, gst, total, status: 'Received'
    });
  };

  const inputCls = "w-full bg-black/60 border border-[#00ff41]/12 rounded-2xl px-6 py-5 focus:outline-none focus:border-[#00ff41]/50 focus:ring-1 focus:ring-[#00ff41]/15 transition-all font-bold tracking-tight text-white placeholder:text-[#00ff41]/15 shadow-inner";
  const selectCls = "w-full bg-black/60 border border-[#00ff41]/12 rounded-2xl px-5 py-4 text-sm font-bold text-white focus:outline-none focus:border-[#00ff41]/50 transition-all cursor-pointer appearance-none shadow-inner";

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-8 pb-32">
      <div className="text-center mb-16 pt-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00ff41]/8 border border-[#00ff41]/20 text-[10px] font-black text-[#00ff41] uppercase tracking-widest mb-4">
          Intake Authorized
        </div>
        <h3 className="text-5xl font-black tracking-tighter text-white">Garment Commission</h3>
        <p className="text-[#00ff41]/40 font-medium mt-4 tracking-tight">Provisioning a new lifecycle record in the core ledger.</p>
      </div>

      {/* Customer */}
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
        className="bg-[#010f01] border border-[#00ff41]/12 rounded-[3rem] p-12 shadow-2xl relative overflow-hidden group"
      >
        <div className="absolute top-0 right-0 p-12 text-white/[0.015] group-hover:text-[#00ff41]/5 transition-all duration-700">
          <History size={120} />
        </div>
        <h3 className="text-xl font-black mb-10 border-b border-[#00ff41]/8 pb-8 flex items-center gap-4 text-white">
          <div className="w-1.5 h-1.5 rounded-full bg-[#00ff41] animate-pulse shadow-[0_0_6px_#00ff41]" />
          Client Identification
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-3">
            <label className="block text-[10px] font-black text-[#00ff41]/40 uppercase tracking-[0.25em] ml-1">Legal Name</label>
            <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Pierce Archer" className={inputCls} />
          </div>
          <div className="space-y-3">
            <label className="block text-[10px] font-black text-[#00ff41]/40 uppercase tracking-[0.25em] ml-1">Contact Protocol</label>
            <input type="tel" required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g. +91 91234 56789" className={inputCls} />
          </div>
        </div>
      </motion.div>

      {/* Items */}
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
        className="bg-[#010f01] border border-[#00ff41]/12 rounded-[3rem] p-12 shadow-2xl"
      >
        <div className="flex justify-between items-center mb-12 border-b border-[#00ff41]/8 pb-8">
          <h3 className="text-xl font-black flex items-center gap-4 text-white">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Inventory Intake
          </h3>
          <button type="button"
            onClick={() => setItems([...items, { type: GARMENT_TYPES[0].name, service: 'Dry Clean', qty: 1 }])}
            className="px-8 py-4 bg-[#00ff41]/8 hover:bg-[#00ff41]/18 text-[#00ff41]/70 hover:text-[#00ff41] rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-3 group/btn border border-[#00ff41]/15"
          >
            <PlusCircle size={14} className="group-hover/btn:rotate-90 transition-transform" /> Add Unit
          </button>
        </div>

        <div className="space-y-8">
          <AnimatePresence>
            {items.map((item, i) => (
              <motion.div
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                key={i}
                className="flex flex-col lg:flex-row gap-8 p-8 bg-[#00ff41]/[0.02] hover:bg-[#00ff41]/[0.04] rounded-[2.5rem] border border-[#00ff41]/8 hover:border-[#00ff41]/20 items-center transition-all group/item"
              >
                <div className="w-20 h-20 rounded-[2rem] bg-black border border-[#00ff41]/12 flex items-center justify-center text-4xl shadow-inner shrink-0 group-hover/item:border-[#00ff41]/30 transition-all">
                  {GARMENT_TYPES.find(g => g.name === item.type)?.icon}
                </div>

                <div className="flex-1 w-full flex flex-col md:flex-row gap-6">
                  <div className="flex-1 space-y-3">
                    <p className="text-[9px] font-black text-[#00ff41]/35 uppercase tracking-widest ml-1">Garment Variety</p>
                    <div className="relative">
                      <select value={item.type} onChange={e => updateItem(i, 'type', e.target.value)} className={selectCls}>
                        {GARMENT_TYPES.map(g => <option key={g.name} value={g.name}>{g.name}</option>)}
                      </select>
                      <Layers size={14} className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-[#00ff41]/25" />
                    </div>
                  </div>
                  <div className="flex-1 space-y-3">
                    <p className="text-[9px] font-black text-[#00ff41]/35 uppercase tracking-widest ml-1">Service Matrix</p>
                    <div className="relative">
                      <select value={item.service} onChange={e => updateItem(i, 'service', e.target.value)} className={selectCls}>
                        {Object.keys(SERVICE_MULTIPLIERS).map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <Sparkles size={14} className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-[#00ff41]/25" />
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-10">
                  <div className="space-y-3">
                    <p className="text-[9px] font-black text-[#00ff41]/35 uppercase tracking-widest text-center">Qty</p>
                    <div className="flex items-center gap-4 bg-black border border-[#00ff41]/12 rounded-2xl p-1.5 shadow-inner">
                      <button type="button" onClick={() => updateItem(i, 'qty', Math.max(1, item.qty - 1))}
                        className="w-10 h-10 flex items-center justify-center bg-[#00ff41]/8 hover:bg-[#00ff41] text-[#00ff41]/60 hover:text-black rounded-xl transition-all font-black">-</button>
                      <span className="w-6 text-center font-black tabular-nums text-lg text-white">{item.qty}</span>
                      <button type="button" onClick={() => updateItem(i, 'qty', item.qty + 1)}
                        className="w-10 h-10 flex items-center justify-center bg-[#00ff41]/8 hover:bg-[#00ff41] text-[#00ff41]/60 hover:text-black rounded-xl transition-all font-black">+</button>
                    </div>
                  </div>

                  <div className="text-right min-w-[100px] space-y-2">
                    <p className="text-[9px] font-black text-[#00ff41]/35 uppercase tracking-widest">Extended</p>
                    <div className="text-2xl font-black text-white tabular-nums tracking-tighter group-hover/item:text-[#00ff41] transition-colors">₹{calcItemTotal(item).toFixed(0)}</div>
                  </div>

                  <button type="button" onClick={() => removeItem(i)}
                    className="p-4 text-red-900/40 hover:text-red-400 hover:bg-red-500/10 rounded-2xl transition-all border border-transparent hover:border-red-500/20">
                    <X size={24} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Financials */}
        <div className="mt-16 flex flex-col md:flex-row justify-between items-center gap-12 bg-[#00ff41]/[0.02] p-12 rounded-[3rem] border border-[#00ff41]/8 relative overflow-hidden group/fin">
          <div className="absolute inset-0 bg-gradient-to-br from-[#00ff41]/4 to-transparent opacity-0 group-hover/fin:opacity-100 transition-opacity duration-1000" />
          <div className="max-w-xs relative z-10">
            <h4 className="text-sm font-black uppercase tracking-[0.3em] mb-4 text-[#00ff41] border-b border-[#00ff41]/20 pb-2 inline-block">Security Protocol</h4>
            <p className="text-xs text-[#00ff41]/35 font-bold leading-relaxed">By initializing this record, inventory is mapped to global tracking. Ledger entries are immutable until processed.</p>
          </div>
          <div className="w-full max-w-xs space-y-6 relative z-10">
            <div className="flex justify-between items-center border-b border-[#00ff41]/8 pb-5">
              <span className="text-[#00ff41]/35 font-black uppercase tracking-widest text-[10px]">Net Inventory Value</span>
              <span className="text-white font-black tracking-tighter text-xl tabular-nums">₹{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center border-b border-[#00ff41]/8 pb-5">
              <span className="text-[#00ff41]/35 font-black uppercase tracking-widest text-[10px]">Matrix Surcharge (GST 18%)</span>
              <span className="text-white font-black tracking-tighter text-xl tabular-nums">₹{gst.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-[#00ff41] font-black tracking-[0.3em] uppercase text-[10px]">Final Commission</span>
              <span className="text-5xl font-black text-white tracking-tighter tabular-nums drop-shadow-[0_0_20px_rgba(0,255,65,0.4)]">₹{total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="mt-16 flex justify-center">
          <button type="submit"
            className="w-full h-24 bg-[#00ff41] text-black hover:bg-[#00cc33] font-black rounded-3xl shadow-[0_0_40px_rgba(0,255,65,0.35)] transition-all transform hover:-translate-y-2 uppercase tracking-[0.3em] text-sm flex items-center justify-center gap-4 active:scale-95 group/submit"
          >
            Commit to Core Ledger <CheckCircle size={24} className="group-hover/submit:scale-125 transition-transform" />
          </button>
        </div>
      </motion.div>
    </form>
  );
}

// ==========================================
// STATUS BADGE
// ==========================================
function StatusBadge({ status }) {
  const configs = {
    'Received':   { cls: 'bg-[#00ff41]/8 text-[#00ff41] border-[#00ff41]/20',  label: 'Intake'   },
    'Processing': { cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20',   label: 'Cleanse'  },
    'Ready':      { cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', label: 'Finish' },
    'Delivered':  { cls: 'bg-[#00ff41]/6 text-[#00ff41]/70 border-[#00ff41]/15', label: 'Success'  },
  };
  const config = configs[status] || configs['Received'];
  return (
    <span className={`inline-flex items-center px-5 py-2 text-[10px] font-black uppercase tracking-[0.25em] rounded-2xl border ${config.cls} backdrop-blur-md`}>
      <div className={`w-1.5 h-1.5 rounded-full mr-3 ${
        status === 'Received' || status === 'Delivered' ? 'bg-[#00ff41]' :
        status === 'Processing' ? 'bg-amber-400' : 'bg-emerald-400'
      } shadow-[0_0_6px_currentColor]`} />
      {config.label}
    </span>
  );
}

// ==========================================
// SPLASH SCREEN
// ==========================================
function SplashScreen() {
  return (
    <motion.div
      className="fixed inset-0 z-[100] bg-[#000800] flex flex-col items-center justify-center overflow-hidden scanlines"
      exit={{ opacity: 0 }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="relative flex items-center justify-center h-full w-full">
        <motion.div
          className="absolute text-[22rem] leading-none font-black text-transparent bg-clip-text bg-gradient-to-b from-white/10 via-[#00ff41] to-[#003d15]"
          initial={{ scale: 2, opacity: 0 }}
          animate={{ scale: [2, 1, 1, 15], opacity: [0, 1, 1, 0] }}
          transition={{ duration: 4.5, times: [0, 0.15, 0.6, 1], ease: [0.25, 1, 0.4, 0] }}
        >
          F
        </motion.div>

        <motion.div
          className="absolute top-[65%] flex flex-col items-center"
          initial={{ opacity: 0, y: 15 }}
          animate={{
            opacity: [0, 0, 1, 0],
            y: [15, 15, 0, -15],
            letterSpacing: ['0.2em', '0.2em', '0.8em', '1.5em']
          }}
          transition={{ duration: 4.5, times: [0, 0.25, 0.5, 0.9], ease: 'easeOut' }}
        >
          <h1 className="text-5xl md:text-7xl font-black text-white tracking-[0.1em] uppercase">
            FRESHPRESS
          </h1>
          <p className="text-[#00ff41] mt-6 font-black tracking-[1.5em] text-[10px] uppercase opacity-80 pl-[1.5em]"
             style={{ textShadow: '0 0 10px #00ff41' }}>
            Intelligence Unit 3.0
          </p>
        </motion.div>

        {/* Neon glow behind logo */}
        <div className="absolute inset-0 bg-[#00ff41]/4 blur-[200px] rounded-full" />
      </div>
    </motion.div>
  );
}
