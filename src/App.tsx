/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useRef } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area, Legend
} from 'recharts';
import { 
  TrendingUp, 
  Users, 
  ShoppingBag, 
  DollarSign, 
  Search, 
  ArrowUpRight, 
  ArrowDownRight,
  Filter,
  Upload,
  CreditCard,
  Wallet,
  Banknote,
  Smartphone,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO } from 'date-fns';
import { RAW_DATA, parseSalesData, type SaleRecord } from './data';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const NEON_COLORS = ['#00FF00', '#00F0FF', '#FF00FF', '#FFFF00', '#FF4D00'];

export default function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<string | 'All'>('All');
  const [customData, setCustomData] = useState<SaleRecord[] | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const data = useMemo(() => customData || parseSalesData(RAW_DATA), [customData]);

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchesSearch = item.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.product.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesProduct = selectedProduct === 'All' || item.product === selectedProduct;
      return matchesSearch && matchesProduct;
    });
  }, [data, searchTerm, selectedProduct]);

  // Metrics
  const totalRevenue = useMemo(() => filteredData.reduce((sum, item) => sum + item.price, 0), [filteredData]);
  const totalOrders = filteredData.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const uniqueProducts = useMemo(() => Array.from(new Set(data.map(item => item.product))), [data]);

  // Chart Data: Revenue over time
  const timeSeriesData = useMemo(() => {
    const grouped = filteredData.reduce((acc: Record<string, number>, item) => {
      acc[item.date] = (acc[item.date] || 0) + item.price;
      return acc;
    }, {});
    
    return Object.entries(grouped)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredData]);

  // Chart Data: Product Performance
  const productPerformanceData = useMemo(() => {
    const grouped = filteredData.reduce((acc: Record<string, { revenue: number, count: number }>, item) => {
      if (!acc[item.product]) acc[item.product] = { revenue: 0, count: 0 };
      acc[item.product].revenue += item.price;
      acc[item.product].count += 1;
      return acc;
    }, {});

    return (Object.entries(grouped) as [string, { revenue: number, count: number }][])
      .map(([name, stats]) => ({ 
        name, 
        revenue: stats.revenue, 
        count: stats.count 
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [filteredData]);

  // Chart Data: Payment Methods
  const paymentMethodData = useMemo(() => {
    const grouped = filteredData.reduce((acc: Record<string, number>, item) => {
      acc[item.paymentMethod] = (acc[item.paymentMethod] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [filteredData]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Upload failed');
      }

      const result = await response.json();
      const parsed = parseSalesData(result.content);
      setCustomData(parsed);
    } catch (err: any) {
      setUploadError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brutal-black text-brutal-white font-sans selection:bg-neon-green selection:text-brutal-black">
      {/* Header */}
      <header className="border-b-2 border-brutal-white px-6 py-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-5xl font-display uppercase tracking-tighter text-neon-green">Sales Terminal</h1>
          <div className="flex items-center gap-4 mt-2">
            <p className="text-[10px] font-mono opacity-50 uppercase tracking-[0.3em]">System Status: Active</p>
            <div className="flex items-center gap-1 text-[10px] font-mono text-neon-blue uppercase tracking-widest">
              <ShieldCheck className="w-3 h-3" />
              Secure Environment
            </div>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brutal-white/40 group-focus-within:text-neon-green" />
            <input 
              type="text" 
              placeholder="SEARCH_QUERY..." 
              className="bg-brutal-black border-2 border-brutal-white pl-10 pr-4 py-2 text-sm font-mono focus:outline-none focus:border-neon-green focus:shadow-[0_0_10px_rgba(0,255,0,0.2)] transition-all w-full md:w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept=".csv" 
            onChange={handleFileUpload} 
          />
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="bg-neon-blue text-brutal-black px-6 py-2 text-xs font-display uppercase tracking-widest hover:bg-brutal-white transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {isUploading ? 'Processing...' : 'Import CSV'}
          </button>
          
          <button className="border-2 border-brutal-white text-brutal-white px-6 py-2 text-xs font-display uppercase tracking-widest hover:bg-brutal-white hover:text-brutal-black transition-colors">
            Export Report
          </button>
        </div>
      </header>

      <main className="p-6 space-y-8">
        {uploadError && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-rose-500/10 border-2 border-rose-500 p-4 flex items-center gap-3 text-rose-500 font-mono text-xs"
          >
            <AlertCircle className="w-4 h-4" />
            ERROR: {uploadError}
          </motion.div>
        )}

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard 
            title="Total Revenue" 
            value={`$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} 
            icon={<DollarSign className="w-5 h-5" />}
            trend="+12.5%"
            isPositive={true}
          />
          <MetricCard 
            title="Total Orders" 
            value={totalOrders.toString()} 
            icon={<ShoppingBag className="w-5 h-5" />}
            trend="+8.2%"
            isPositive={true}
          />
          <MetricCard 
            title="Avg. Order Value" 
            value={`$${avgOrderValue.toFixed(2)}`} 
            icon={<TrendingUp className="w-5 h-5" />}
            trend="-2.4%"
            isPositive={false}
          />
          <MetricCard 
            title="Active Products" 
            value={uniqueProducts.length.toString()} 
            icon={<Users className="w-5 h-5" />}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Revenue Chart */}
          <div className="lg:col-span-2 brutal-card">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-display uppercase tracking-wider text-neon-blue">Revenue Stream</h2>
              <select 
                className="bg-brutal-black border-b-2 border-brutal-white text-[10px] font-mono uppercase focus:outline-none focus:border-neon-green py-1"
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
              >
                <option value="All">All_Products</option>
                {uniqueProducts.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeSeriesData}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#00F0FF" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#FFFFFF" strokeOpacity={0.1} />
                  <XAxis 
                    dataKey="date" 
                    axisLine={{ stroke: '#FFFFFF', strokeWidth: 1 }} 
                    tickLine={false} 
                    tick={{fontSize: 10, fontFamily: 'monospace', fill: '#FFFFFF'}} 
                    tickFormatter={(str) => format(parseISO(str), 'MM/dd')}
                  />
                  <YAxis 
                    axisLine={{ stroke: '#FFFFFF', strokeWidth: 1 }} 
                    tickLine={false} 
                    tick={{fontSize: 10, fontFamily: 'monospace', fill: '#FFFFFF'}}
                    tickFormatter={(val) => `$${val}`}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#000000', border: '2px solid #FFFFFF', color: '#FFFFFF', fontFamily: 'monospace', fontSize: '12px' }}
                    itemStyle={{ color: '#00F0FF' }}
                    labelFormatter={(label) => `DATE: ${label}`}
                  />
                  <Area type="stepAfter" dataKey="amount" stroke="#00F0FF" fillOpacity={1} fill="url(#colorAmount)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="brutal-card">
            <h2 className="text-2xl font-display uppercase tracking-wider text-neon-pink mb-8">Payment Protocol</h2>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentMethodData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={8}
                    dataKey="value"
                    stroke="none"
                  >
                    {paymentMethodData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={NEON_COLORS[index % NEON_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#000000', border: '2px solid #FFFFFF', color: '#FFFFFF', fontFamily: 'monospace', fontSize: '12px' }}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    align="center"
                    iconType="circle"
                    formatter={(value) => <span className="text-[10px] font-mono uppercase tracking-widest text-brutal-white">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Product Performance */}
          <div className="lg:col-span-3 brutal-card">
            <h2 className="text-2xl font-display uppercase tracking-wider text-neon-green mb-8">Product Efficiency Matrix</h2>
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productPerformanceData} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#FFFFFF" strokeOpacity={0.1} />
                  <XAxis 
                    type="number" 
                    axisLine={{ stroke: '#FFFFFF', strokeWidth: 1 }} 
                    tickLine={false} 
                    tick={{fontSize: 10, fontFamily: 'monospace', fill: '#FFFFFF'}}
                    tickFormatter={(val) => `$${val}`}
                  />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={{ stroke: '#FFFFFF', strokeWidth: 1 }} 
                    tickLine={false} 
                    tick={{fontSize: 10, fontFamily: 'monospace', fill: '#FFFFFF'}}
                    width={150}
                  />
                  <Tooltip 
                    cursor={{fill: 'rgba(255, 255, 255, 0.05)'}}
                    contentStyle={{ backgroundColor: '#000000', border: '2px solid #FFFFFF', color: '#FFFFFF', fontFamily: 'monospace', fontSize: '12px' }}
                  />
                  <Bar dataKey="revenue" fill="#00FF00" radius={[0, 0, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="brutal-card overflow-hidden !p-0">
          <div className="p-6 border-b-2 border-brutal-white flex items-center justify-between bg-brutal-white/5">
            <h2 className="text-2xl font-display uppercase tracking-wider text-brutal-white">Raw Data Log</h2>
            <span className="text-[10px] font-mono text-neon-green uppercase tracking-widest">Entries: {filteredData.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-brutal-white bg-brutal-white/10">
                  <th className="px-6 py-4 text-[11px] font-mono uppercase tracking-widest text-neon-blue">ID</th>
                  <th className="px-6 py-4 text-[11px] font-mono uppercase tracking-widest text-neon-blue">Product_Name</th>
                  <th className="px-6 py-4 text-[11px] font-mono uppercase tracking-widest text-neon-blue">Timestamp</th>
                  <th className="px-6 py-4 text-[11px] font-mono uppercase tracking-widest text-neon-blue">Method</th>
                  <th className="px-6 py-4 text-[11px] font-mono uppercase tracking-widest text-neon-blue text-right">Value</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {filteredData.map((item, idx) => (
                    <motion.tr 
                      key={`${item.orderNumber}-${idx}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="border-b border-brutal-white/20 hover:bg-neon-green hover:text-brutal-black transition-all group cursor-crosshair"
                    >
                      <td className="px-6 py-4 text-xs font-mono">{item.orderNumber}</td>
                      <td className="px-6 py-4 text-xs font-bold uppercase tracking-tight">{item.product}</td>
                      <td className="px-6 py-4 text-xs font-mono opacity-60 group-hover:opacity-100">{item.date}</td>
                      <td className="px-6 py-4 text-xs">
                        <div className="flex items-center gap-2">
                          <PaymentIcon method={item.paymentMethod} />
                          <span className="text-[10px] uppercase tracking-widest font-mono">{item.paymentMethod}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-right font-bold">${item.price.toFixed(2)}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <footer className="p-8 border-t-2 border-brutal-white flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-6">
          <p className="text-[10px] font-mono uppercase tracking-[0.4em] opacity-40">© 2025 NEON_ANALYTICS</p>
          <div className="h-4 w-[1px] bg-brutal-white/20" />
          <div className="flex items-center gap-2 text-[10px] font-mono text-neon-green uppercase tracking-widest">
            <div className="w-2 h-2 bg-neon-green rounded-full animate-pulse" />
            Live_Feed
          </div>
        </div>
        <div className="flex items-center gap-4 text-[10px] font-mono opacity-40 uppercase tracking-widest">
          <span>Security_Level: High</span>
          <span>Encryption: AES-256</span>
        </div>
      </footer>
    </div>
  );
}

function MetricCard({ title, value, icon, trend, isPositive }: { title: string, value: string, icon: React.ReactNode, trend?: string, isPositive?: boolean }) {
  return (
    <div 
      tabIndex={0}
      className="brutal-card group cursor-pointer focus:outline-none focus:border-neon-green focus:shadow-[0_0_20px_rgba(0,255,0,0.4)]"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="p-3 border-2 border-brutal-white group-hover:border-neon-green group-focus:border-neon-green transition-colors text-brutal-white group-hover:text-neon-green group-focus:text-neon-green">
          {icon}
        </div>
        {trend && (
          <div className={cn(
            "flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-1 border",
            isPositive 
              ? "text-neon-green border-neon-green/30 bg-neon-green/5" 
              : "text-rose-500 border-rose-500/30 bg-rose-500/5"
          )}>
            {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {trend}
          </div>
        )}
      </div>
      <div>
        <p className="text-[10px] font-mono uppercase tracking-[0.3em] opacity-50 group-hover:opacity-100 group-hover:text-neon-blue transition-all mb-2">{title}</p>
        <p className="text-4xl font-display uppercase tracking-tighter group-hover:text-neon-green transition-colors">{value}</p>
      </div>
    </div>
  );
}

function PaymentIcon({ method }: { method: string }) {
  switch (method.toLowerCase()) {
    case 'credit card':
      return <CreditCard className="w-3 h-3" />;
    case 'ewallet':
      return <Smartphone className="w-3 h-3" />;
    case 'cash':
      return <Banknote className="w-3 h-3" />;
    case 'debit card':
      return <Wallet className="w-3 h-3" />;
    default:
      return <CreditCard className="w-3 h-3" />;
  }
}
