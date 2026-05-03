"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle2, Download, Printer } from "lucide-react";
import { Link } from "@/i18n/routing";
import Image from "next/image";
import { useEffect, useState } from "react";

export default function SuccessPage() {
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);

  useEffect(() => {
    const storedPdf = sessionStorage.getItem("snapal_pdf");
    if (storedPdf) {
      setPdfBase64(storedPdf);
    }
  }, []);

  const handleDownload = () => {
    if (!pdfBase64) return;
    const link = document.createElement("a");
    link.href = `data:application/pdf;base64,${pdfBase64}`;
    link.download = "SNAP_Application_PA600.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 pb-24 text-center space-y-8 px-4">
      <Link href="/" className="flex items-center gap-2 mb-4">
        <Image src="/logo.svg" alt="SNAPAL Logo" width={32} height={32} />
        <span className="font-bold text-2xl text-primary">SNAPAL</span>
      </Link>

      <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center">
        <CheckCircle2 className="w-12 h-12 text-amber-600" />
      </div>
      
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-primary">Application Generated!</h1>
        <p className="text-lg text-slate-600 max-w-md mx-auto font-medium">
          Your application is ready, but <span className="text-red-600 font-bold uppercase underline">it is not submitted yet</span>. You must download and send it to the state.
        </p>
      </div>

      <div className="bg-primary/5 p-6 rounded-xl border border-primary/10 text-left w-full max-w-md">
        <h3 className="font-semibold text-primary mb-4 text-xl">How to submit your application</h3>
        
        <div className="space-y-6">
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 text-lg border-b pb-1">1. Download and Print</h4>
            <p className="text-sm text-slate-600">First, download your completed application as a PDF.</p>
            {pdfBase64 ? (
              <Button onClick={handleDownload} className="w-full bg-emerald-600 hover:bg-emerald-700">
                <Download className="mr-2 h-5 w-5" /> Download My Application
              </Button>
            ) : (
              <p className="text-sm text-amber-600 italic">Generating PDF... If button doesn't appear, please try filling out the form again.</p>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 text-lg border-b pb-1">2. Send to the State</h4>
            <p className="text-sm text-slate-600 mb-2">Choose <span className="font-bold">one</span> of these ways to send your form to the Philadelphia County Assistance Office (CAO):</p>
            
            <ul className="text-slate-700 space-y-4 text-sm">
              <li className="bg-white p-3 rounded shadow-sm border border-slate-100">
                <span className="font-bold text-primary flex items-center gap-2 mb-1"><Printer className="h-4 w-4"/> By Fax (Fastest)</span>
                Fax your printed application to the Philadelphia CAO Headquarters at <span className="font-bold">215-560-3214</span>.
              </li>
              <li className="bg-white p-3 rounded shadow-sm border border-slate-100">
                <span className="font-bold text-primary flex items-center gap-2 mb-1">📫 By Mail</span>
                Mail your printed form to your local Philadelphia CAO office.
              </li>
              <li className="bg-white p-3 rounded shadow-sm border border-slate-100">
                <span className="font-bold text-primary flex items-center gap-2 mb-1">🏢 In Person</span>
                Drop it off at a Philadelphia CAO drop box (open 24/7).
              </li>
            </ul>
          </div>
        </div>
      </div>

      <Link href="/">
        <Button variant="outline" size="lg" className="border-primary text-primary hover:bg-primary/5">
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
