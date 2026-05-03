import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import Image from "next/image";

export default function ApplyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
      <header className="px-4 py-4 bg-white border-b sticky top-0 z-10 flex items-center justify-between">
        <Link href="/" className="text-primary flex items-center gap-1 hover:opacity-80 transition-opacity">
          <ArrowLeft className="w-5 h-5" />
          <span className="font-bold hidden sm:inline">Back</span>
        </Link>
        <div className="flex items-center gap-2">
          <Image src="/logo.svg" alt="SNAPAL Logo" width={24} height={24} />
          <span className="font-bold text-primary">SNAPAL</span>
        </div>
        <div className="w-12 md:hidden"></div> {/* Spacer for alignment */}
        <div className="hidden md:block text-xs font-bold text-slate-400 uppercase tracking-widest">
          Application
        </div>
      </header>
      
      <main className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 max-w-2xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
