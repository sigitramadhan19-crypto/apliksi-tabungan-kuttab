"use client";

import { useState, useEffect } from "react";
import { Plus, Search, X, ArrowDownToLine, ArrowUpFromLine, Trash2, AlertTriangle } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

interface Transaction {
  id: string;
  tanggal: string;
  jenis: string;
  nominal: number;
  metode: string;
  status: string;
  students: { nama_lengkap: string; kelas: string; rombel: string | null };
}

interface Student {
  id: string;
  nama_lengkap: string;
  kelas: string;
  rombel: string | null;
}

export default function TransaksiPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");

  const supabase = createClient();

  // Form State
  const [studentId, setStudentId] = useState("");
  const [studentSearchTerm, setStudentSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  
  const [jenis, setJenis] = useState("setor");
  const [nominal, setNominal] = useState("");
  const [metode, setMetode] = useState("cash");
  const [keterangan, setKeterangan] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: "", nominal: 0, jenis: "" });
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchTransactions();
    fetchStudents();
  }, [search]);

  const fetchStudents = async () => {
    const { data } = await supabase.from("students").select("id, nama_lengkap, kelas, rombel").eq("status", "aktif").order("nama_lengkap");
    if (data) setStudents(data);
  };

  const fetchTransactions = async () => {
    setLoading(true);
    let query = supabase.from("transactions").select(`
      id, tanggal, jenis, nominal, metode, status,
      students ( nama_lengkap, kelas, rombel )
    `).order("tanggal", { ascending: false }).order("created_at", { ascending: false });

    // Note: Filtering by relation (student name) in Supabase JS requires careful syntax
    // For simplicity here, we fetch and if search is complex, we might filter client side or use a view
    
    const { data, error } = await query;
    if (!error && data) {
      let filtered = data as unknown as Transaction[];
      if (search) {
        filtered = filtered.filter(t => t.students?.nama_lengkap.toLowerCase().includes(search.toLowerCase()));
      }
      setTransactions(filtered);
    }
    setLoading(false);
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Get user id (bendahara)
    const { data: userData } = await supabase.auth.getUser();

    if (!studentId) {
      alert("Mohon pilih siswa dari daftar nama yang muncul (klik namanya).");
      setIsSubmitting(false);
      return;
    }

    const { error } = await supabase.from("transactions").insert([
      {
        student_id: studentId,
        jenis: jenis,
        nominal: parseFloat(nominal.replace(/[^0-9]/g, "")),
        metode: metode,
        keterangan: keterangan,
        input_by: userData.user?.id
      },
    ]);

    setIsSubmitting(false);

    if (!error) {
      // Fire-and-forget: kirim notifikasi WA ke orang tua
      // Tidak blocking — jika gagal, transaksi tetap berhasil
      fetch('/api/notify-parent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: studentId,
          nominal: parseFloat(nominal.replace(/[^0-9]/g, "")),
          jenis: jenis,
          metode: metode,
          keterangan: keterangan,
        }),
      }).catch((err) => {
        console.warn('Gagal mengirim notifikasi WA:', err);
      });

      setShowModal(false);
      setStudentId("");
      setStudentSearchTerm("");
      setNominal("");
      setKeterangan("");
      fetchTransactions();
    } else {
      alert("Gagal menyimpan transaksi: " + error.message);
    }
  };

  const formatRupiah = (number: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(number);
  };

  const handleDeleteTransaction = (id: string, nominal: number, jenis: string) => {
    setDeleteModal({ isOpen: true, id, nominal, jenis });
  };

  const confirmDeleteTransaction = async () => {
    setIsDeleting(true);
    const { error } = await supabase.from("transactions").delete().eq("id", deleteModal.id);
    setIsDeleting(false);
    
    if (!error) {
      setDeleteModal({ isOpen: false, id: "", nominal: 0, jenis: "" });
      fetchTransactions();
    } else {
      alert("Gagal menghapus transaksi: " + error.message);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Transaksi</h1>
          <p className="text-slate-500 mt-1">Riwayat setoran dan penarikan tabungan.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-xl font-medium shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all"
        >
          <Plus className="w-5 h-5" />
          Input Transaksi
        </button>
      </div>

      <div className="glass-panel overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-4 bg-white/40">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Cari nama siswa..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
            />
          </div>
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
                <th className="p-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Memuat data...</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Belum ada data transaksi.</td></tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 text-slate-600">{new Date(t.tanggal).toLocaleDateString('id-ID')}</td>
                    <td className="p-4 font-medium text-slate-700">{t.students?.nama_lengkap}</td>
                    <td className="p-4">
                      {t.jenis === 'setor' ? (
                        <span className="flex items-center gap-1 text-success text-sm font-medium"><ArrowDownToLine className="w-4 h-4"/> Setor</span>
                      ) : (
                        <span className="flex items-center gap-1 text-primary text-sm font-medium"><ArrowUpFromLine className="w-4 h-4"/> Tarik</span>
                      )}
                    </td>
                    <td className="p-4 text-right font-bold text-slate-700">{formatRupiah(t.nominal)}</td>
                    <td className="p-4 text-slate-600 capitalize">{t.metode}</td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => handleDeleteTransaction(t.id, t.nominal, t.jenis)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Hapus Transaksi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Input Transaksi */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-800">Input Transaksi</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddTransaction} className="p-6 space-y-4">
              <div className="relative">
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Siswa</label>
                <input 
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="Ketik nama siswa..."
                  value={studentSearchTerm}
                  onFocus={() => setShowDropdown(true)}
                  onChange={(e) => {
                    setStudentSearchTerm(e.target.value);
                    setShowDropdown(true);
                    setStudentId(""); // Reset ID jika user mengetik ulang
                  }}
                  onBlur={() => {
                    // Delay sedikit agar onClick di dropdown list sempat tereksekusi
                    setTimeout(() => setShowDropdown(false), 200);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none bg-white text-slate-900"
                />
                
                {showDropdown && (
                  <ul className="absolute z-10 w-full mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg">
                    {students.filter(s => s.nama_lengkap.toLowerCase().includes(studentSearchTerm.toLowerCase())).length > 0 ? (
                      students
                        .filter(s => s.nama_lengkap.toLowerCase().includes(studentSearchTerm.toLowerCase()))
                        .map(s => (
                          <li 
                            key={s.id} 
                            onClick={() => {
                              setStudentId(s.id);
                              setStudentSearchTerm(`${s.nama_lengkap} (Kls ${s.kelas}${s.rombel || ""})`);
                              setShowDropdown(false);
                            }}
                            className="px-4 py-2.5 hover:bg-slate-50 cursor-pointer text-slate-700 text-sm border-b border-slate-50 last:border-0"
                          >
                            {s.nama_lengkap} <span className="text-slate-400 text-xs ml-1">(Kls {s.kelas}{s.rombel || ""})</span>
                          </li>
                        ))
                    ) : (
                      <li className="px-4 py-3 text-sm text-slate-500 text-center">Siswa tidak ditemukan</li>
                    )}
                  </ul>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Jenis Transaksi</label>
                  <select value={jenis} onChange={(e) => setJenis(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none bg-white">
                    <option value="setor">Setor</option>
                    <option value="tarik">Penarikan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Metode</label>
                  <select value={metode} onChange={(e) => setMetode(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none bg-white">
                    <option value="cash">Tunai (Cash)</option>
                    <option value="transfer">Transfer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nominal (Rp)</label>
                <input required type="number" min="1000" placeholder="50000" value={nominal} onChange={(e) => setNominal(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Keterangan (Opsional)</label>
                <input type="text" placeholder="Misal: Uang receh" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none" />
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors">
                  Batal
                </button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-2.5 rounded-xl font-bold text-white bg-primary hover:bg-orange-600 transition-colors shadow-lg shadow-primary/30 disabled:opacity-70">
                  {isSubmitting ? "Menyimpan..." : "Simpan Transaksi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
            <div className="p-6 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-red-500" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Hapus Transaksi?</h3>
              <p className="text-slate-500 mb-6 text-sm">
                Yakin ingin menghapus transaksi <span className="font-semibold text-slate-700 capitalize">{deleteModal.jenis}</span> sebesar <span className="font-bold text-slate-800">{formatRupiah(deleteModal.nominal)}</span>? Tindakan ini tidak dapat dibatalkan.
              </p>
              
              <div className="flex gap-3 w-full">
                <button 
                  onClick={() => setDeleteModal({ isOpen: false, id: "", nominal: 0, jenis: "" })}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  Batal
                </button>
                <button 
                  onClick={confirmDeleteTransaction}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2.5 rounded-xl font-bold text-white bg-red-500 hover:bg-red-600 transition-colors shadow-lg shadow-red-500/30 disabled:opacity-70 flex items-center justify-center"
                >
                  {isDeleting ? "Memproses..." : "Ya, Hapus"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
