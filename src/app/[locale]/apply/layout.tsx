import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ApplyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
      <header className="px-4 py-4 bg-white border-b sticky top-0 z-10 flex items-center justify-between">
        <Link href="/" className="text-slate-500 flex items-center gap-1 hover:text-slate-800 transition-colors">
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium hidden sm:inline">Back</span>
        </Link>
        <div className="font-semibold text-slate-800">Application</div>
        <div className="w-12"></div> {/* Spacer for center alignment */}
      </header>
      
      <main className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 max-w-2xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
