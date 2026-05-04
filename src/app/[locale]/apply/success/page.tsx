"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle2, Download, Printer } from "lucide-react";
import { Link } from "@/i18n/routing";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

export default function SuccessPage() {
  const t = useTranslations('Success');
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
        <h1 className="text-3xl font-bold text-primary">{t('title')}</h1>
        <p className="text-lg text-slate-600 max-w-md mx-auto font-medium">
          {t('notSubmitted')}
        </p>
      </div>

      <div className="bg-primary/5 p-6 rounded-xl border border-primary/10 text-left w-full max-w-md">
        <h3 className="font-semibold text-primary mb-4 text-xl">{t('howToSubmit')}</h3>
        
        <div className="space-y-6">
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 text-lg border-b pb-1">{t('step1')}</h4>
            <p className="text-sm text-slate-600">{t('step1Desc')}</p>
            {pdfBase64 ? (
              <Button onClick={handleDownload} className="w-full bg-emerald-600 hover:bg-emerald-700">
                <Download className="mr-2 h-5 w-5" /> {t('downloadButton')}
              </Button>
            ) : (
              <p className="text-sm text-amber-600 italic">{t('generating')}</p>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 text-lg border-b pb-1">{t('step2')}</h4>
            <p className="text-sm text-slate-600 mb-2">{t('step2Desc')}</p>
            
            <ul className="text-slate-700 space-y-4 text-sm">
              <li className="bg-white p-3 rounded shadow-sm border border-slate-100">
                <span className="font-bold text-primary flex items-center gap-2 mb-1"><Printer className="h-4 w-4"/> {t('fax')}</span>
                {t('faxDesc')}
              </li>
              <li className="bg-white p-3 rounded shadow-sm border border-slate-100">
                <span className="font-bold text-primary flex items-center gap-2 mb-1">📫 {t('mail')}</span>
                {t('mailDesc')}
              </li>
              <li className="bg-white p-3 rounded shadow-sm border border-slate-100">
                <span className="font-bold text-primary flex items-center gap-2 mb-1">🏢 {t('person')}</span>
                {t('personDesc')}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <Link href="/">
        <Button variant="outline" size="lg" className="border-primary text-primary hover:bg-primary/5">
          {t('backHome')}
        </Button>
      </Link>
    </div>
  );
}
