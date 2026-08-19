"use client";

import { Wallet, ArrowDownToLine, ArrowUpFromLine, Calendar, Info } from "lucide-react";

export default function DashboardOrangTua() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Saldo Utama */}
      <div className="glass-panel p-6 sm:p-10 text-center bg-gradient-to-br from-white to-primary-light/30 border-t-4 border-t-primary relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Wallet className="w-32 h-32" />
        </div>
        <p className="text-slate-500 font-medium mb-2 relative z-10">Total Saldo Tabungan</p>
        <h2 className="text-4xl sm:text-5xl font-bold text-slate-800 relative z-10">
          Rp 0
        </h2>
        <div className="mt-4 inline-flex items-center gap-2 bg-white/60 px-4 py-1.5 rounded-full text-sm font-medium text-slate-600 relative z-10">
          <Info className="w-4 h-4 text-primary" />
          Anak: <span className="font-bold">Belum ada data</span>
        </div>
      </div>

      {/* Riwayat Transaksi */}
      <div className="glass-panel p-6">
        <h3 className="font-bold text-slate-800 text-lg mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-secondary" />
          Riwayat Transaksi Terbaru
        </h3>
        
        <div className="space-y-4">
          {/* Empty State */}
          <div className="text-center py-10 bg-slate-50 rounded-xl border border-slate-100 border-dashed">
            <div className="bg-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
              <Wallet className="w-6 h-6 text-slate-300" />
            </div>
            <p className="text-slate-500 font-medium">Belum ada transaksi</p>
            <p className="text-sm text-slate-400 mt-1">Transaksi tabungan anak Anda akan muncul di sini.</p>
          </div>
          
          {/* Contoh Card Transaksi (dikomen)
          <div className="p-4 rounded-xl border border-slate-100 bg-white flex items-center justify-between hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
              <div className="bg-success/10 p-3 rounded-xl text-success">
                <ArrowDownToLine className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-slate-800">Setoran Tunai</p>
                <p className="text-sm text-slate-500">12 Agustus 2026</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-bold text-success">+ Rp 50.000</p>
              <span className="text-xs font-medium px-2 py-0.5 bg-slate-100 text-slate-500 rounded">Berhasil</span>
            </div>
          </div>
          */}
        </div>
      </div>
    </div>
  );
}
