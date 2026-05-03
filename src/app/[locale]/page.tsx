import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/routing';
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, CheckCircle2, Clock, ShieldCheck, Languages, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'zh', name: '中文' },
  { code: 'vi', name: 'Tiếng Việt' },
  { code: 'ht', name: 'Kreyòl' },
  { code: 'ar', name: 'العربية' },
  { code: 'km', name: 'ភាសាខ្មែរ' },
  { code: 'ru', name: 'Русский' },
  { code: 'pt', name: 'Português' },
  { code: 'fr', name: 'Français' },
  { code: 'wo', name: 'Wolof' },
  { code: 'ff', name: 'Pulaar' },
  { code: 'sw', name: 'Kiswahili' },
  { code: 'ne', name: 'नेपाली' },
  { code: 'my', name: 'မြန်မာ' },
  { code: 'uk', name: 'Українська' },
];

export default function Home() {
  const t = useTranslations('Home');

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900">
      <header className="px-4 py-4 border-b bg-white flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-lg">S</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800">SNAPAL</h1>
        </div>
        
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="hidden md:flex gap-1">
            <Link href="/" locale="en" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "font-semibold text-xs")}>
              English
            </Link>
            <Link href="/" locale="es" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "font-semibold text-xs")}>
              Español
            </Link>
            <Link href="/" locale="zh" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "font-semibold text-xs")}>
              中文
            </Link>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 gap-1 text-xs border-slate-200")}>
              <Languages className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Other Languages</span>
              <span className="sm:hidden">Lang</span>
              <ChevronDown className="w-3 h-3 opacity-50" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 max-h-[400px] overflow-y-auto">
              {LANGUAGES.map((lang) => (
                <DropdownMenuItem key={lang.code} className="p-0">
                  <Link href="/" locale={lang.code} className="w-full px-2 py-1.5 block">
                    {lang.name}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 max-w-4xl mx-auto w-full">
        <div className="text-center space-y-6 max-w-2xl mx-auto mb-12">
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {t('title').split('.')[0]}. <br className="hidden md:block" />
            <span className="text-blue-600">{t('subtitle')}</span>
          </h2>
          <p className="text-xl text-slate-600">
            {t('description')}
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/apply" className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto text-lg h-14 px-8 bg-blue-600 hover:bg-blue-700")}>
              {t('startButton')} <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
            <p className="text-sm text-slate-500 sm:hidden">{t('timeEstimate')}</p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 w-full">
          <Card className="border-0 shadow-sm bg-white">
            <CardHeader>
              <Clock className="w-8 h-8 text-blue-500 mb-2" />
              <CardTitle>{t('cards.fast.title')}</CardTitle>
            </CardHeader>
            <CardContent className="text-slate-600">
              {t('cards.fast.description')}
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm bg-white">
            <CardHeader>
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
              <CardTitle>{t('cards.scanner.title')}</CardTitle>
            </CardHeader>
            <CardContent className="text-slate-600">
              {t('cards.scanner.description')}
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm bg-white">
            <CardHeader>
              <ShieldCheck className="w-8 h-8 text-indigo-500 mb-2" />
              <CardTitle>{t('cards.secure.title')}</CardTitle>
            </CardHeader>
            <CardContent className="text-slate-600">
              {t('cards.secure.description')}
            </CardContent>
          </Card>
        </div>

        <div className="mt-16 text-center max-w-xl mx-auto border-t pt-8 text-slate-500 text-sm space-y-4">
          <p>
            <strong>{t('disclaimer.bold')}</strong> {t('disclaimer.text')}
          </p>
        </div>
      </main>
    </div>
  );
}
