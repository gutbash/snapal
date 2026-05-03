import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/routing";

export default function SuccessPage() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center space-y-6">
      <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center">
        <CheckCircle2 className="w-12 h-12 text-emerald-600" />
      </div>
      
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">Application Submitted!</h1>
        <p className="text-lg text-slate-600 max-w-md">
          Thank you. Your application has been sent to the PA Department of Human Services.
        </p>
      </div>

      <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 text-left w-full max-w-md">
        <h3 className="font-semibold text-blue-900 mb-2">What happens next?</h3>
        <ul className="text-blue-800 space-y-3 text-sm">
          <li className="flex gap-2">
            <span className="font-bold">1.</span>
            <span>You will receive a text message confirming your submission.</span>
          </li>
          <li className="flex gap-2">
            <span className="font-bold">2.</span>
            <span>A caseworker will review your application and may call you for an interview.</span>
          </li>
          <li className="flex gap-2">
            <span className="font-bold">3.</span>
            <span>You'll get a final decision in the mail within 30 days.</span>
          </li>
        </ul>
      </div>

      <Link href="/">
        <Button variant="outline" size="lg">
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
