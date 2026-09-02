import Link from "next/link";
import { Wallet } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 sm:p-8 bg-gradient-to-b from-primary-light/30 to-background">
      <div className="max-w-md w-full text-center space-y-8 animate-in fade-in zoom-in duration-700">
        <div className="flex justify-center">
          <div className="bg-white p-4 rounded-full shadow-lg border border-primary/10">
            <Wallet className="w-16 h-16 text-primary" />
          </div>
        </div>
        
        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-800 tracking-tight">
            Tabungan Mabit
          </h1>
          <h2 className="text-lg sm:text-xl font-medium text-slate-600">
            SD Qu Kuttab Zad
          </h2>
          <p className="text-lg md:text-xl text-slate-600 mb-8 max-w-2xl mx-auto leading-relaxed">
            Pantau tabungan mabit ananda dengan mudah, transparan, dan aman.
          </p>
        </div>

        <div className="pt-8">
          <Link 
            href="/login"
            className="inline-block w-full sm:w-auto px-8 py-4 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/30 hover:shadow-primary/50 hover:-translate-y-1 transition-all duration-300"
          >
            Masuk ke Aplikasi
          </Link>
        </div>
      </div>
      
      <div className="absolute bottom-8 text-sm text-slate-400">
        &copy; {new Date().getFullYear()} Yayasan Zad Al-Insaniyyah
      </div>
    </div>
  );
}
