"use client";

import { useState, useEffect } from "react";
import { Download, Search, FileText, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import * as XLSX from "xlsx";

interface Transaction {
  id: string;
  tanggal: string;
  jenis: string;
  nominal: number;
  metode: string;
  status: string;
  students: { nama_lengkap: string; kelas: string; rombel: string | null };
}

export default function RekapPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [kelasFilter, setKelasFilter] = useState("");
  const [rombelFilter, setRombelFilter] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"transaksi" | "siswa">("transaksi");
  const [studentStatuses, setStudentStatuses] = useState<any[]>([]);
  const [loadingStatuses, setLoadingStatuses] = useState(false);

  const supabase = createClient();

  const fetchStudentStatuses = async () => {
    setLoadingStatuses(true);
    const { data: studentsData, error: studentsError } = await supabase
      .from("students")
      .select("*")
      .eq("status", "aktif")
      .order("nama_lengkap");
    const { data: trxData } = await supabase.from("transactions").select("jenis, nominal, student_id").eq("status", "aktif");
    
    if (studentsData && trxData) {
      const balances: Record<string, number> = {};
      trxData.forEach(t => {
        if (!balances[t.student_id]) balances[t.student_id] = 0;
        if (t.jenis === 'setor') balances[t.student_id] += Number(t.nominal);
        if (t.jenis === 'tarik') balances[t.student_id] -= Number(t.nominal);
      });

      const statuses = studentsData.map(s => {
        const saldo = balances[s.id] || 0;
        const target = s.ikut_mabit !== false ? 115000 : 58000;
        let status = "Belum bayaran";
        if (saldo >= target) status = "Lunas";
        else if (saldo > 0) status = "Masih nyicil";

        return { ...s, saldo, target, status };
      });

      setStudentStatuses(statuses);
    }
    setLoadingStatuses(false);
  };

  useEffect(() => {
    if (activeTab === "siswa" && studentStatuses.length === 0) {
      fetchStudentStatuses();
    }
  }, [activeTab]);

  useEffect(() => {
    // Set default date range (1st day of current month to today)
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    
    // adjust for timezone offset simply for defaults
    const formatDate = (date: Date) => {
      const d = new Date(date);
      let month = '' + (d.getMonth() + 1);
      let day = '' + d.getDate();
      const year = d.getFullYear();

      if (month.length < 2) month = '0' + month;
      if (day.length < 2) day = '0' + day;

      return [year, month, day].join('-');
    };
    
    setStartDate(formatDate(firstDay));
    setEndDate(formatDate(today));
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      fetchTransactions();
    }
  }, [startDate, endDate]);

  const fetchTransactions = async () => {
    setLoading(true);
    let query = supabase.from("transactions").select(`
      id, tanggal, jenis, nominal, metode, status,
      students!inner ( nama_lengkap, kelas, rombel )
    `)
    .gte("tanggal", startDate)
    .lte("tanggal", endDate)
    .eq("status", "aktif")
    .order("tanggal", { ascending: false });

    const { data, error } = await query;
    
    if (!error && data) {
      setTransactions(data as unknown as Transaction[]);
    } else {
      console.error(error);
    }
    setLoading(false);
  };

  // Client-side filtering for Search and Kelas
  const filteredTransactions = transactions.filter(t => {
    const matchSearch = t.students?.nama_lengkap.toLowerCase().includes(search.toLowerCase());
    const matchKelas = kelasFilter ? t.students?.kelas === kelasFilter : true;
    const matchRombel = rombelFilter ? t.students?.rombel === rombelFilter : true;
    return matchSearch && matchKelas && matchRombel;
  });

  const filteredStudentStatuses = studentStatuses.filter(s => {
    const matchSearch = s.nama_lengkap.toLowerCase().includes(search.toLowerCase());
    const matchKelas = kelasFilter ? s.kelas === kelasFilter : true;
    const matchRombel = rombelFilter ? s.rombel === rombelFilter : true;
    return matchSearch && matchKelas && matchRombel;
  });

  // Kalkulasi Ringkasan
  const totalSetoran = filteredTransactions
    .filter(t => t.jenis === "setor")
    .reduce((sum, t) => sum + t.nominal, 0);

  const totalPenarikan = filteredTransactions
    .filter(t => t.jenis === "tarik")
    .reduce((sum, t) => sum + t.nominal, 0);

  const saldoBersih = totalSetoran - totalPenarikan;

  const formatRupiah = (number: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(number);
  };

  const handleExportExcel = () => {
    if (activeTab === "transaksi") {
      if (filteredTransactions.length === 0) {
        alert("Tidak ada data untuk diekspor!");
        return;
      }
      const dataToExport = filteredTransactions.map(t => ({
        "Tanggal": new Date(t.tanggal).toLocaleDateString('id-ID'),
        "Nama Siswa": t.students?.nama_lengkap,
        "Kelas": `${t.students?.kelas}${t.students?.rombel || ""}`,
        "Jenis": t.jenis === "setor" ? "Setoran" : "Penarikan",
        "Nominal": t.nominal,
        "Metode": t.metode.toUpperCase()
      }));
      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Rekap Transaksi");
      XLSX.writeFile(wb, `Rekap_Tabungan_${startDate}_sd_${endDate}.xlsx`);
    } else {
      if (filteredStudentStatuses.length === 0) {
        alert("Tidak ada data untuk diekspor!");
        return;
      }
      const dataToExport = filteredStudentStatuses.map(s => ({
        "Nama Siswa": s.nama_lengkap,
        "Kelas": `${s.kelas}${s.rombel || ""}`,
        "Ikut Mabit": s.ikut_mabit !== false ? "Ya" : "Tidak",
        "Target": s.target,
        "Saldo Saat Ini": s.saldo,
        "Status Pembayaran": s.status
      }));
      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Rekap Status Siswa");
      XLSX.writeFile(wb, `Rekap_Status_Pembayaran.xlsx`);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Rekap Transaksi</h1>
          <p className="text-slate-500 mt-1">Laporan dan rekapitulasi tabungan siswa.</p>
        </div>
        <button 
          onClick={handleExportExcel}
          className="flex items-center gap-2 bg-success text-white px-4 py-2.5 rounded-xl font-medium shadow-lg shadow-success/20 hover:shadow-success/40 hover:-translate-y-0.5 transition-all"
        >
          <Download className="w-5 h-5" />
          Download Excel
        </button>
      </div>

      <div className="flex border-b border-slate-200 mb-6 gap-6">
        <button 
          onClick={() => setActiveTab("transaksi")} 
          className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${activeTab === "transaksi" ? "border-primary text-primary" : "border-transparent text-slate-400 hover:text-slate-600"}`}
        >
          Riwayat Transaksi
        </button>
        <button 
          onClick={() => setActiveTab("siswa")} 
          className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${activeTab === "siswa" ? "border-primary text-primary" : "border-transparent text-slate-400 hover:text-slate-600"}`}
        >
          Status Pembayaran Siswa
        </button>
      </div>

      {/* Filter Section */}
      <div className="glass-panel p-4 flex flex-col md:flex-row gap-4 items-center bg-white/60">
        {activeTab === "transaksi" && (
          <>
            <div className="flex flex-col w-full md:w-auto">
              <label className="text-xs font-semibold text-slate-500 mb-1 ml-1">Dari Tanggal</label>
              <input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-primary outline-none"
              />
            </div>
            <div className="flex flex-col w-full md:w-auto">
              <label className="text-xs font-semibold text-slate-500 mb-1 ml-1">Sampai Tanggal</label>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-primary outline-none"
              />
            </div>
          </>
        )}
        <div className="flex flex-col w-full md:w-auto flex-1">
          <label className="text-xs font-semibold text-slate-500 mb-1 ml-1">Cari Siswa</label>
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Nama siswa..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-primary outline-none"
            />
          </div>
        </div>
        <div className="flex flex-col w-full md:w-auto">
          <label className="text-xs font-semibold text-slate-500 mb-1 ml-1">Filter Kelas</label>
          <select 
            value={kelasFilter}
            onChange={(e) => setKelasFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white outline-none"
          >
            <option value="">Semua Kelas</option>
            <option value="4">Kelas 4</option>
            <option value="5">Kelas 5</option>
            <option value="6">Kelas 6</option>
          </select>
        </div>
        <div className="flex flex-col w-full md:w-auto">
          <label className="text-xs font-semibold text-slate-500 mb-1 ml-1">Filter Rombel</label>
          <select 
            value={rombelFilter}
            onChange={(e) => setRombelFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white outline-none"
          >
            <option value="">Semua Rombel</option>
            <option value="A">Rombel A</option>
            <option value="B">Rombel B</option>
            <option value="C">Rombel C</option>
          </select>
        </div>
      </div>

      {activeTab === "transaksi" ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-panel p-6 border-l-4 border-l-success flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total Setoran</p>
                <h3 className="text-2xl font-bold text-slate-800">{formatRupiah(totalSetoran)}</h3>
              </div>
              <div className="bg-success/10 p-3 rounded-2xl text-success">
                <TrendingUp className="w-8 h-8" />
              </div>
            </div>
            
            <div className="glass-panel p-6 border-l-4 border-l-danger flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total Penarikan</p>
                <h3 className="text-2xl font-bold text-slate-800">{formatRupiah(totalPenarikan)}</h3>
              </div>
              <div className="bg-danger/10 p-3 rounded-2xl text-danger">
                <TrendingDown className="w-8 h-8" />
              </div>
            </div>

            <div className="glass-panel p-6 border-l-4 border-l-primary flex items-center justify-between bg-primary/5">
              <div>
                <p className="text-sm font-medium text-primary mb-1">Saldo Bersih (Net)</p>
                <h3 className="text-2xl font-bold text-primary">{formatRupiah(saldoBersih)}</h3>
              </div>
              <div className="bg-primary/20 p-3 rounded-2xl text-primary">
                <Wallet className="w-8 h-8" />
              </div>
            </div>
          </div>

          {/* Detail Table */}
          <div className="glass-panel overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-white/40">
              <h3 className="font-semibold text-slate-700">Detail Transaksi ({filteredTransactions.length} data)</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-500 text-sm border-b border-slate-100">
                    <th className="p-4 font-medium">Tanggal</th>
                    <th className="p-4 font-medium">Siswa</th>
                    <th className="p-4 font-medium">Jenis</th>
                    <th className="p-4 font-medium text-right">Nominal</th>
                    <th className="p-4 font-medium">Metode</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-400">Memuat data...</td></tr>
                  ) : filteredTransactions.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-400">Tidak ada transaksi yang sesuai filter.</td></tr>
                  ) : (
                    filteredTransactions.map((t) => (
                      <tr key={t.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 text-slate-600">{new Date(t.tanggal).toLocaleDateString('id-ID')}</td>
                        <td className="p-4 font-medium text-slate-700">
                          {t.students?.nama_lengkap} 
                          <span className="text-slate-400 text-xs ml-2 font-normal">(Kls {t.students?.kelas}{t.students?.rombel})</span>
                        </td>
                        <td className="p-4">
                          {t.jenis === 'setor' ? (
                            <span className="text-success text-sm font-medium bg-success/10 px-2 py-1 rounded-md">Setoran</span>
                          ) : (
                            <span className="text-danger text-sm font-medium bg-danger/10 px-2 py-1 rounded-md">Penarikan</span>
                          )}
                        </td>
                        <td className="p-4 text-right font-bold text-slate-700">{formatRupiah(t.nominal)}</td>
                        <td className="p-4 text-slate-600 capitalize text-sm">{t.metode}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="glass-panel overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-white/40">
            <h3 className="font-semibold text-slate-700">Status Pembayaran Siswa ({filteredStudentStatuses.length} data)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-slate-500 text-sm border-b border-slate-100">
                  <th className="p-4 font-medium">Siswa</th>
                  <th className="p-4 font-medium">Mabit</th>
                  <th className="p-4 font-medium">Target</th>
                  <th className="p-4 font-medium">Saldo</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {loadingStatuses ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-400">Memuat data status siswa...</td></tr>
                ) : filteredStudentStatuses.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-400">Tidak ada siswa yang sesuai filter.</td></tr>
                ) : (
                  filteredStudentStatuses.map((s) => (
                    <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-medium text-slate-700">
                        {s.nama_lengkap} 
                        <span className="text-slate-400 text-xs ml-2 font-normal">(Kls {s.kelas}{s.rombel})</span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                          s.ikut_mabit !== false ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {s.ikut_mabit !== false ? "Ikut" : "Tidak"}
                        </span>
                      </td>
                      <td className="p-4 text-slate-600 font-medium">{formatRupiah(s.target)}</td>
                      <td className="p-4 text-slate-800 font-bold">{formatRupiah(s.saldo)}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          s.status === 'Lunas' ? 'bg-success/10 text-success' : 
                          s.status === 'Masih nyicil' ? 'bg-secondary/10 text-secondary' : 'bg-danger/10 text-danger'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
