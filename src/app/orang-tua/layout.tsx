"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LogOut, 
  Wallet,
  Home
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function OrangTuaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-xl text-primary">
              <Wallet className="w-6 h-6" />
            </div>
            <div className="font-bold text-slate-800">
              Tabungan Mabit Anak
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link 
              href="/orang-tua" 
              className={`p-2 rounded-full transition-colors ${
                pathname === "/orang-tua" ? "bg-primary/10 text-primary" : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              <Home className="w-5 h-5" />
            </Link>
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-500 hover:text-danger hover:bg-danger/10 rounded-full transition-colors"
              title="Keluar"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
