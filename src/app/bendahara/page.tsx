"use client";

import { useState, useEffect } from "react";
import { Wallet, TrendingUp, Users } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function DashboardBendahara() {
  const [totalTabungan, setTotalTabungan] = useState(0);
  const [totalSiswa, setTotalSiswa] = useState(0);
  const [setoranBulanIni, setSetoranBulanIni] = useState(0);
  const supabase = createClient();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    // 1. Total Siswa Aktif
    const { count } = await supabase.from("students").select("*", { count: "exact", head: true }).eq("status", "aktif");
    setTotalSiswa(count || 0);

    // 2. Fetch all active transactions for summing
    const { data: trx } = await supabase.from("transactions").select("jenis, nominal, tanggal").eq("status", "aktif");
    
    if (trx) {
      let sumTabungan = 0;
      let sumSetoranBulanIni = 0;
      
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      trx.forEach(t => {
        const nominal = Number(t.nominal);
        
        // Hitung total saldo
        if (t.jenis === 'setor') {
          sumTabungan += nominal;
        } else if (t.jenis === 'tarik') {
          sumTabungan -= nominal;
        }

        // Hitung setoran bulan ini
        const tDate = new Date(t.tanggal);
        if (t.jenis === 'setor' && tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
          sumSetoranBulanIni += nominal;
        }
      });

      setTotalTabungan(sumTabungan);
      setSetoranBulanIni(sumSetoranBulanIni);
    }
  };

  const formatRupiah = (number: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(number);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 mt-1">Ringkasan tabungan siswa saat ini.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel p-6 border-l-4 border-l-primary relative overflow-hidden group">
          <div className="absolute right-[-10%] top-[-10%] w-24 h-24 bg-primary/5 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
          <div className="flex items-start justify-between relative z-10">
            <div>
              <p className="text-sm font-semibold text-slate-500 mb-1">Total Tabungan Keseluruhan</p>
              <h3 className="text-3xl font-bold text-slate-800">{formatRupiah(totalTabungan)}</h3>
            </div>
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <Wallet className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="glass-panel p-6 border-l-4 border-l-secondary relative overflow-hidden group">
          <div className="absolute right-[-10%] top-[-10%] w-24 h-24 bg-secondary/5 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
          <div className="flex items-start justify-between relative z-10">
            <div>
              <p className="text-sm font-semibold text-slate-500 mb-1">Total Siswa Aktif</p>
              <h3 className="text-3xl font-bold text-slate-800">{totalSiswa} <span className="text-sm font-medium text-slate-400">siswa</span></h3>
            </div>
            <div className="p-3 bg-secondary/10 rounded-xl text-secondary">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="glass-panel p-6 border-l-4 border-l-success relative overflow-hidden group">
          <div className="absolute right-[-10%] top-[-10%] w-24 h-24 bg-success/5 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
          <div className="flex items-start justify-between relative z-10">
            <div>
              <p className="text-sm font-semibold text-slate-500 mb-1">Setoran Bulan Ini</p>
              <h3 className="text-3xl font-bold text-slate-800">{formatRupiah(setoranBulanIni)}</h3>
            </div>
            <div className="p-3 bg-success/10 rounded-xl text-success">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Detail Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6">
          <h3 className="font-bold text-slate-800 mb-4">Statistik Penggunaan</h3>
          <div className="h-64 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <p>Fitur grafik akan hadir pada pembaruan selanjutnya.</p>
          </div>
        </div>

        <div className="glass-panel p-6">
          <h3 className="font-bold text-slate-800 mb-4">Info Sistem</h3>
          <div className="space-y-4">
            <div className="p-4 bg-primary/10 text-primary rounded-xl text-sm font-medium">
              Sistem tabungan berjalan normal. Anda dapat mulai menambahkan data siswa dan mencatat transaksi.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
