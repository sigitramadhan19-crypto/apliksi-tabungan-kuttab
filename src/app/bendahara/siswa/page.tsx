"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, Search, X, Download, Upload, Pencil, Trash2, AlertTriangle } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import * as XLSX from "xlsx";

interface Student {
  id: string;
  nama_lengkap: string;
  nis: string;
  kelas: string;
  rombel: string | null;
  status: string;
  ikut_mabit: boolean;
  student_parent?: { parents?: { id: string, no_hp?: string } }[];
}

export default function SiswaPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [kelasFilter, setKelasFilter] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<{id: string, nama: string} | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  // Form State
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editingParentId, setEditingParentId] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [nis, setNis] = useState("");
  const [kelas, setKelas] = useState("4");
  const [rombel, setRombel] = useState("");
  const [noHp, setNoHp] = useState("");
  const [ikutMabit, setIkutMabit] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, [search, kelasFilter]);

  const fetchStudents = async () => {
    setLoading(true);
    let query = supabase.from("students")
      .select("*, student_parent(parents(id, no_hp))")
      .order("nama_lengkap");

    if (search) {
      query = query.ilike("nama_lengkap", `%${search}%`);
    }
    if (kelasFilter) {
      query = query.eq("kelas", kelasFilter);
    }

    const { data, error } = await query;
    if (!error && data) {
      setStudents(data as any);
    }
    setLoading(false);
  };

  const resetForm = () => {
    setEditingStudentId(null);
    setEditingParentId(null);
    setNama("");
    setNis("");
    setKelas("4");
    setRombel("");
    setNoHp("");
    setIkutMabit(true);
    setShowModal(false);
  };

  const handleEditClick = (student: Student) => {
    setEditingStudentId(student.id);
    
    const parentData = student.student_parent?.[0]?.parents;
    setEditingParentId(parentData?.id || null);
    
    setNama(student.nama_lengkap);
    setNis(student.nis);
    setKelas(student.kelas);
    setRombel(student.rombel || "");
    setNoHp(parentData?.no_hp || "");
    setIkutMabit(student.ikut_mabit !== false);
    setShowModal(true);
  };

  const confirmDelete = async () => {
    if (!studentToDelete) return;
    setLoading(true);
    const { error } = await supabase.from("students").delete().eq("id", studentToDelete.id);
    if (error) {
      alert("Gagal menghapus siswa. Kemungkinan siswa ini sudah memiliki riwayat transaksi.\n\nDetail error: " + error.message);
    } else {
      fetchStudents();
    }
    setLoading(false);
    setShowDeleteModal(false);
    setStudentToDelete(null);
  };

  const initiateDelete = (id: string, nama: string) => {
    setStudentToDelete({ id, nama });
    setShowDeleteModal(true);
  };

  const handleAddOrUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (editingStudentId) {
      // PROSES UPDATE
      const { error: studentError } = await supabase.from("students")
        .update({
          nama_lengkap: nama,
          nis: nis,
          kelas: kelas,
          rombel: rombel || null,
          ikut_mabit: ikutMabit,
        })
        .eq("id", editingStudentId);

      if (studentError) {
        alert("Gagal mengupdate siswa: " + studentError.message);
        setIsSubmitting(false);
        return;
      }

      if (editingParentId) {
        await supabase.from("parents")
          .update({
            nama: "Ortu dari " + nama,
            no_hp: noHp,
          })
          .eq("id", editingParentId);
      } else if (noHp) {
        // Jika sebelumnya belum ada parent tapi sekarang diisi
        const { data: parent } = await supabase.from("parents").insert([{ nama: "Ortu dari " + nama, no_hp: noHp }]).select().single();
        if (parent) {
          await supabase.from("student_parent").insert([{ student_id: editingStudentId, parent_id: parent.id }]);
        }
      }

    } else {
      // PROSES INSERT (TAMBAH BARU)
      const { data: student, error: studentError } = await supabase.from("students").insert([
        {
          nama_lengkap: nama,
          nis: nis,
          kelas: kelas,
          rombel: rombel || null,
          status: "aktif",
          ikut_mabit: ikutMabit,
        },
      ]).select().single();

      if (studentError || !student) {
        alert("Gagal menambahkan siswa: " + (studentError?.message || "Unknown error"));
        setIsSubmitting(false);
        return;
      }

      const { data: parent, error: parentError } = await supabase.from("parents").insert([
        {
          nama: "Ortu dari " + nama,
          no_hp: noHp,
        }
      ]).select().single();

      if (!parentError && parent) {
        await supabase.from("student_parent").insert([
          { student_id: student.id, parent_id: parent.id }
        ]);
      } else {
        alert("Siswa berhasil ditambah, tapi gagal menyimpan data nomor HP.");
      }
    }

    setIsSubmitting(false);
    resetForm();
    fetchStudents();
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      { nama_lengkap: "Fulan bin Fulan", nis: "123456", kelas: "4", rombel: "A", no_hp_orang_tua: "6281234567890", ikut_mabit: "Ya" }
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Siswa");
    XLSX.writeFile(wb, "Template_Data_Siswa.xlsx");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          alert("File Excel kosong!");
          setIsImporting(false);
          return;
        }

        const insertData = data.map((row: any) => ({
          nama_lengkap: String(row.nama_lengkap || ""),
          nis: String(row.nis || ""),
          kelas: String(row.kelas || "4"),
          rombel: row.rombel ? String(row.rombel) : null,
          no_hp: String(row.no_hp_orang_tua || ""),
          status: "aktif",
          ikut_mabit: row.ikut_mabit?.toString().toLowerCase() === "tidak" ? false : true
        })).filter(row => row.nama_lengkap && row.nis);

        if (insertData.length === 0) {
          alert("Format tidak sesuai. Pastikan kolom nama_lengkap dan nis terisi.");
          setIsImporting(false);
          return;
        }

        let successCount = 0;
        let failCount = 0;

        for (const row of insertData) {
          const { data: student, error: studentError } = await supabase.from("students").insert([
            { nama_lengkap: row.nama_lengkap, nis: row.nis, kelas: row.kelas, rombel: row.rombel, status: row.status, ikut_mabit: row.ikut_mabit }
          ]).select().single();
          
          if (studentError || !student) { 
            failCount++; 
            continue; 
          }

          const { data: parent, error: parentError } = await supabase.from("parents").insert([
            { nama: "Ortu dari " + row.nama_lengkap, no_hp: row.no_hp }
          ]).select().single();
          
          if (parentError || !parent) { 
            failCount++; 
            continue; 
          }

          const { error: relError } = await supabase.from("student_parent").insert([
            { student_id: student.id, parent_id: parent.id }
          ]);
          
          if (!relError) {
            successCount++;
          }
        }

        alert(`Proses Import Selesai!\nBerhasil: ${successCount} siswa\nGagal/Dilewati: ${failCount} siswa`);
        fetchStudents();
        
      } catch (err: any) {
        alert("Terjadi kesalahan saat membaca file: " + err.message);
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Data Siswa</h1>
          <p className="text-slate-500 mt-1">Kelola data siswa dan orang tua.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={downloadTemplate}
            className="flex items-center gap-2 bg-white text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl font-medium shadow-sm hover:bg-slate-50 transition-all"
            title="Download Template Excel"
          >
            <Download className="w-5 h-5" />
            <span className="hidden sm:inline">Template</span>
          </button>
          
          <input 
            type="file" 
            accept=".xlsx, .xls" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="flex items-center gap-2 bg-white text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl font-medium shadow-sm hover:bg-slate-50 transition-all disabled:opacity-50"
            title="Import Excel"
          >
            <Upload className="w-5 h-5" />
            <span className="hidden sm:inline">{isImporting ? "Mengimpor..." : "Import"}</span>
          </button>

          <button 
            onClick={() => { resetForm(); setShowModal(true); }}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-xl font-medium shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all"
          >
            <Plus className="w-5 h-5" />
            Tambah Siswa
          </button>
        </div>
      </div>

      <div className="glass-panel overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-4 bg-white/40">
          <div className="relative flex-1 max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Cari nama siswa..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-slate-900"
            />
          </div>
          <select 
            value={kelasFilter}
            onChange={(e) => setKelasFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 outline-none text-slate-900"
          >
            <option value="">Semua Kelas</option>
            <option value="4">Kelas 4</option>
            <option value="5">Kelas 5</option>
            <option value="6">Kelas 6</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-slate-500 text-sm border-b border-slate-100">
                <th className="p-4 font-medium whitespace-nowrap">Nama Siswa</th>
                <th className="p-4 font-medium whitespace-nowrap">NISN</th>
                <th className="p-4 font-medium whitespace-nowrap">Kelas</th>
                <th className="p-4 font-medium whitespace-nowrap">No. HP Wali</th>
                <th className="p-4 font-medium text-center whitespace-nowrap">Mabit</th>
                <th className="p-4 font-medium text-center whitespace-nowrap">Status</th>
                <th className="p-4 font-medium text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    Memuat data...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    Belum ada data siswa.
                  </td>
                </tr>
              ) : (
                students.map((student) => {
                  const noHpWali = student.student_parent?.[0]?.parents?.no_hp || "-";

                  return (
                    <tr key={student.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-medium text-slate-700 whitespace-nowrap">{student.nama_lengkap}</td>
                      <td className="p-4 text-slate-600 whitespace-nowrap">{student.nis}</td>
                      <td className="p-4 text-slate-600 whitespace-nowrap">{student.kelas} {student.rombel}</td>
                      <td className="p-4 text-slate-600 font-medium whitespace-nowrap">{noHpWali}</td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          student.ikut_mabit !== false ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {student.ikut_mabit !== false ? "Ikut" : "Tidak"}
                        </span>
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          student.status === 'aktif' ? 'bg-success/10 text-success' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {student.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => handleEditClick(student)}
                            className="p-2 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                            title="Edit Siswa"
                          >
                            <Pencil className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => initiateDelete(student.id, student.nama_lengkap)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Hapus Siswa"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah/Edit Siswa */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-800">
                {editingStudentId ? "Edit Siswa & Orang Tua" : "Tambah Siswa & Orang Tua"}
              </h2>
              <button onClick={resetForm} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddOrUpdateStudent} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nama Lengkap Siswa</label>
                <input required type="text" value={nama} onChange={(e) => setNama(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none text-slate-900" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">NISN</label>
                  <input required type="text" value={nis} onChange={(e) => setNis(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none text-slate-900" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">No. HP Orang Tua (WA)</label>
                  <input required type="text" placeholder="62812..." value={noHp} onChange={(e) => setNoHp(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none text-slate-900" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Kelas</label>
                  <select value={kelas} onChange={(e) => setKelas(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none bg-white text-slate-900">
                    <option value="4">Kelas 4</option>
                    <option value="5">Kelas 5</option>
                    <option value="6">Kelas 6</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Rombel (Opsional)</label>
                  <input type="text" placeholder="Misal: A" value={rombel} onChange={(e) => setRombel(e.target.value.toUpperCase())} maxLength={2} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary outline-none text-slate-900" />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={ikutMabit} 
                    onChange={(e) => setIkutMabit(e.target.checked)} 
                    className="w-5 h-5 rounded border-slate-300 text-primary focus:ring-primary"
                  />
                  <span className="text-sm font-semibold text-slate-700">Ikut Program Mabit</span>
                </label>
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={resetForm} className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors">
                  Batal
                </button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-2.5 rounded-xl font-bold text-white bg-primary hover:bg-orange-600 transition-colors shadow-lg shadow-primary/30 disabled:opacity-70">
                  {isSubmitting ? "Menyimpan..." : (editingStudentId ? "Update Data" : "Simpan Data")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 text-red-500" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Hapus Data Siswa</h3>
              <p className="text-slate-600 text-sm mb-1">
                Apakah Anda yakin ingin menghapus data <strong>{studentToDelete?.nama}</strong>?
              </p>
              <p className="text-red-500/80 text-xs font-medium bg-red-50 p-2 rounded-lg mt-3">
                Perhatian: Siswa yang sudah memiliki riwayat transaksi tidak dapat dihapus.
              </p>
            </div>
            <div className="flex border-t border-slate-100">
              <button 
                onClick={() => { setShowDeleteModal(false); setStudentToDelete(null); }} 
                className="flex-1 px-4 py-4 font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={confirmDelete}
                className="flex-1 px-4 py-4 font-bold text-white bg-red-500 hover:bg-red-600 transition-colors"
              >
                Ya, Hapus Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
