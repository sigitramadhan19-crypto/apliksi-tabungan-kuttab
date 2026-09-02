"use client";

import { useState, useEffect } from "react";
import { Wallet, TrendingUp, Users, CheckCircle } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function DashboardBendahara() {
  const [totalTabungan, setTotalTabungan] = useState(0);
  const [totalSiswa, setTotalSiswa] = useState(0);
  const [setoranBulanIni, setSetoranBulanIni] = useState(0);
  const [totalSiswaLunas, setTotalSiswaLunas] = useState(0);
  const supabase = createClient();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    const { data: activeStudents, error } = await supabase.from("students").select("*").eq("status", "aktif");
    if (error) console.error("Error fetching students:", error);
    setTotalSiswa(activeStudents?.length || 0);

    // 2. Fetch all active transactions for summing
    const { data: trx } = await supabase.from("transactions").select("jenis, nominal, tanggal, student_id").eq("status", "aktif");
    
    if (trx) {
      let sumTabungan = 0;
      let sumSetoranBulanIni = 0;
      const studentBalances: Record<string, number> = {};
      
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      trx.forEach(t => {
        const nominal = Number(t.nominal);
        const studentId = t.student_id;
        
        if (!studentBalances[studentId]) studentBalances[studentId] = 0;

        // Hitung total saldo
        if (t.jenis === 'setor') {
          sumTabungan += nominal;
          studentBalances[studentId] += nominal;
        } else if (t.jenis === 'tarik') {
          sumTabungan -= nominal;
          studentBalances[studentId] -= nominal;
        }

        // Hitung setoran bulan ini
        const tDate = new Date(t.tanggal);
        if (t.jenis === 'setor' && tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
          sumSetoranBulanIni += nominal;
        }
      });

      let lunasCount = 0;
      activeStudents?.forEach(student => {
        const balance = studentBalances[student.id] || 0;
        const target = student.ikut_mabit !== false ? 115000 : 58000;
        if (balance >= target) {
          lunasCount++;
        }
      });

      setTotalTabungan(sumTabungan);
      setSetoranBulanIni(sumSetoranBulanIni);
      setTotalSiswaLunas(lunasCount);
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
        <div className="glass-panel p-6 relative overflow-hidden group border-l-4 border-l-primary">
          <div className="absolute right-[-5%] top-[-10%] w-32 h-32 bg-primary/5 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
          <div className="flex items-start justify-between relative z-10 mb-4">
            <h3 className="font-bold text-slate-800">Siswa Lunas Bayaran</h3>
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-end gap-3 mt-4">
            <h2 className="text-4xl font-bold text-slate-800">{totalSiswaLunas}</h2>
            <p className="text-slate-500 mb-1 font-medium">dari {totalSiswa} siswa aktif</p>
          </div>
          <div className="mt-6 w-full bg-slate-100 rounded-full h-2.5">
            <div 
              className="bg-primary h-2.5 rounded-full transition-all duration-1000" 
              style={{ width: `${totalSiswa === 0 ? 0 : Math.min(100, Math.round((totalSiswaLunas / totalSiswa) * 100))}%` }}
            ></div>
          </div>
          <p className="text-xs text-slate-400 mt-3 flex items-center justify-between">
            <span>Target menyesuaikan Mabit</span>
            <span className="font-semibold text-primary">{totalSiswa === 0 ? 0 : Math.round((totalSiswaLunas / totalSiswa) * 100)}% Lunas</span>
          </p>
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
