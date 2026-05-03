import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/routing";
import Image from "next/image";

export default function SuccessPage() {
  return (
    <div className="flex flex-col items-center justify-center py-12 pb-24 text-center space-y-8">
      <Link href="/" className="flex items-center gap-2 mb-4">
        <Image src="/logo.svg" alt="SNAPAL Logo" width={32} height={32} />
        <span className="font-bold text-2xl text-primary">SNAPAL</span>
      </Link>

      <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center">
        <CheckCircle2 className="w-12 h-12 text-emerald-600" />
      </div>
      
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-primary">Application Submitted!</h1>
        <p className="text-lg text-slate-600 max-w-md">
          Thank you. We sent your application to the state office.
        </p>
      </div>

      <div className="bg-primary/5 p-6 rounded-xl border border-primary/10 text-left w-full max-w-md">
        <h3 className="font-semibold text-primary mb-2">What happens next?</h3>
        <ul className="text-slate-700 space-y-3 text-sm">
          <li className="flex gap-2">
            <span className="font-bold text-primary">1.</span>
            <span>We will text you to say we got your application.</span>
          </li>
          <li className="flex gap-2">
            <span className="font-bold text-primary">2.</span>
            <span>A worker will look at your form. They might call you to talk.</span>
          </li>
          <li className="flex gap-2">
            <span className="font-bold text-primary">3.</span>
            <span>You will get a letter in the mail within 30 days.</span>
          </li>
        </ul>
      </div>

      <Link href="/">
        <Button variant="outline" size="lg" className="border-primary text-primary hover:bg-primary/5">
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
