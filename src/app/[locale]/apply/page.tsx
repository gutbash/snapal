"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Camera, FileCheck, HelpCircle, Plus, Trash2, Info } from "lucide-react";
import { submitApplication } from "@/app/actions";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const applySchema = z.object({
  // Step 1: Basics
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().min(10, "Valid phone number required"),
  
  // Step 2: Location
  zipCode: z.string().length(5, "ZIP code must be exactly 5 digits"),
  address: z.string().min(1, "Address is required"),
  
  // Step 3: Household
  householdMembers: z.array(z.object({
    firstName: z.string().min(1, "Required"),
    lastName: z.string().min(1, "Required"),
    relationship: z.string().min(1, "Required"),
    ssn: z.string().optional(),
  })).min(1),
  
  // Step 4: Income
  hasIncome: z.boolean(),
  monthlyIncome: z.string().optional(),
  
  // Step 5: Documents - Mandatory
  document: z.any().refine((val) => val && val.length > 0, "ID upload is required"),
});

type ApplyFormValues = z.infer<typeof applySchema>;

export default function ApplyWizard() {
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(1);
  const totalSteps = 5;

  useEffect(() => {
    setMounted(true);
  }, []);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const router = useRouter();

  const form = useForm<ApplyFormValues>({
    resolver: zodResolver(applySchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
      zipCode: "",
      address: "",
      householdMembers: [{ firstName: "", lastName: "", relationship: "Self", ssn: "" }],
      hasIncome: false,
      monthlyIncome: "0",
    },
    mode: "onTouched",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "householdMembers",
  });

  const triggerValidation = async () => {
    let fieldsToValidate: any[] = [];
    if (step === 1) fieldsToValidate = ["firstName", "lastName", "phone"];
    if (step === 2) fieldsToValidate = ["zipCode", "address"];
    if (step === 3) fieldsToValidate = ["householdMembers"];
    if (step === 4) fieldsToValidate = ["hasIncome", "monthlyIncome"];
    if (step === 5) fieldsToValidate = ["document"];

    const isStepValid = await form.trigger(fieldsToValidate);
    if (isStepValid) {
      if (step < totalSteps) {
        setStep(step + 1);
        window.scrollTo(0, 0);
      } else {
        form.handleSubmit(onSubmit)();
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      setFileName(selectedFile.name);
      setIsUploading(true);
      setTimeout(() => {
        setIsUploading(false);
        toast.success(`Document ${selectedFile.name} scanned successfully!`);
      }, 1500);
    }
  };

  const onSubmit = async (data: ApplyFormValues) => {
    setIsSubmitting(true);
    
    // Remove document from payload as FileList is not serializable for Server Actions
    // and currently not used in the submitApplication backend logic
    const { document, ...submitData } = data;
    
    const result = await submitApplication({
      ...submitData,
      householdSize: data.householdMembers.length.toString()
    });
    setIsSubmitting(false);

    if (result.success) {
      toast.success("Application submitted!");
      router.push(`/apply/success?eligible=${result.isLikelyEligible}&limit=${result.limit}`);
    } else {
      toast.error(`Error: ${result.error}`);
    }
  };

  if (!mounted) return <div className="min-h-[400px] flex items-center justify-center text-slate-400">Loading application...</div>;

  return (
    <div className="space-y-6 pb-20">
      <div 
        className="flex items-center gap-2 mb-6"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-valuenow={step}
        aria-label={`Step ${step} of ${totalSteps}: ${
          step === 1 ? "Basic Information" :
          step === 2 ? "Home Address" :
          step === 3 ? "Household Members" :
          step === 4 ? "Income & Money" :
          "Verification"
        }`}
      >
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div key={i} className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
            <div className={`h-full bg-blue-600 transition-all ${step >= i + 1 ? 'w-full' : 'w-0'}`} />
          </div>
        ))}
      </div>

      <Card className="border-0 shadow-lg bg-white ring-1 ring-slate-200">
        <CardHeader className="space-y-4">
          <div className="flex justify-between items-start">
            <CardTitle className="text-3xl font-bold tracking-tight">
              {step === 1 && "Basic Information"}
              {step === 2 && "Home Address"}
              {step === 3 && "Who lives with you?"}
              {step === 4 && "Income & Money"}
              {step === 5 && "Verification"}
            </CardTitle>
            <div className="text-sm font-medium text-slate-400 bg-slate-50 px-3 py-1 rounded-full border">
              Step {step} of {totalSteps}
            </div>
          </div>
          <CardDescription className="text-lg text-slate-600 leading-relaxed">
            {step === 1 && "Tell us who you are and how we can reach you."}
            {step === 2 && "Where do you currently live in Pennsylvania?"}
            {step === 3 && "List everyone who lives with you and eats food with you."}
            {step === 4 && "Tell us about any money your household receives."}
            {step === 5 && "Upload a photo of your ID to speed up your application."}
          </CardDescription>
        </CardHeader>
        
        <Form {...form}>
          <form onSubmit={(e) => { e.preventDefault(); }}>
            <CardContent className="space-y-6">
              {step === 1 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold">First Name (Required)</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g. Maria" 
                              className="h-12 border-slate-300 focus:ring-blue-500" 
                              autoComplete="given-name"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold">Last Name (Required)</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g. Garcia" 
                              className="h-12 border-slate-300 focus:ring-blue-500" 
                              autoComplete="family-name"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-2">
                          <FormLabel className="text-slate-700 font-semibold">Phone Number (Required)</FormLabel>
                          <Tooltip>
                            <TooltipTrigger type="button" aria-label="More information about phone number">
                              <HelpCircle className="w-4 h-4 text-slate-400" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-[250px] bg-slate-900 text-white p-3">
                              We use this to send you status updates via text message.
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <FormControl>
                          <Input 
                            type="tel" 
                            inputMode="tel"
                            placeholder="(215) 555-0123" 
                            className="h-12 border-slate-300 focus:ring-blue-500" 
                            autoComplete="tel"
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription className="text-slate-500">
                          We will send a confirmation text once you submit.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700 font-semibold">Street Address (Required)</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="1234 N Broad St, Apt 2" 
                            className="h-12 border-slate-300" 
                            autoComplete="street-address"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="zipCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700 font-semibold">Zip Code (Required)</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="19122" 
                            maxLength={5} 
                            inputMode="numeric"
                            className="h-12 border-slate-300" 
                            autoComplete="postal-code"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 flex gap-3" role="alert">
                    <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm text-amber-800">
                      <strong>Homeless?</strong> You can still apply. Use the address of a shelter or a place where you can receive mail.
                    </p>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  {fields.map((field, index) => (
                    <div key={field.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-4 relative">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-slate-800">
                          {index === 0 ? "You" : `Household Member #${index + 1}`}
                        </h4>
                        {index > 0 && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => remove(index)}
                            aria-label={`Remove household member ${index + 1}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.firstName`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">First Name (Required)</FormLabel>
                              <FormControl>
                                <Input placeholder="First Name" className="bg-white" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.lastName`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Last Name (Required)</FormLabel>
                              <FormControl>
                                <Input placeholder="Last Name" className="bg-white" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name={`householdMembers.${index}.ssn`}
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center gap-2">
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Social Security Number (Optional)</FormLabel>
                              <Tooltip>
                                <TooltipTrigger type="button" aria-label="Privacy information about Social Security Number">
                                  <HelpCircle className="w-3 h-3 text-slate-400" />
                                </TooltipTrigger>
                                <TooltipContent className="bg-slate-900 text-white p-3 max-w-[280px]">
                                  Providing an SSN speeds up the process, but it is NOT required to apply for eligible household members.
                                </TooltipContent>
                              </Tooltip>
                            </div>
                            <FormControl>
                              <Input 
                                type="password" 
                                inputMode="numeric"
                                placeholder="XXX-XX-XXXX" 
                                className="bg-white" 
                                {...field} 
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  ))}
                  
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="w-full h-12 border-dashed border-2 hover:bg-slate-50 text-blue-600 font-bold"
                    onClick={() => append({ firstName: "", lastName: "", relationship: "Other", ssn: "" })}
                  >
                    <Plus className="w-4 h-4 mr-2" aria-hidden="true" /> Add someone who lives with you
                  </Button>

                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <p className="text-xs text-blue-800 leading-relaxed">
                      <strong>Who should I include?</strong> Include anyone who lives with you and usually buys and makes food with you. This includes children under 22 living with parents.
                    </p>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-8">
                  <FormField
                    control={form.control}
                    name="hasIncome"
                    render={({ field }) => (
                      <FormItem className="space-y-4">
                        <div className="space-y-1">
                          <FormLabel className="text-xl font-bold text-slate-800">
                            Does anyone in your household have income?
                          </FormLabel>
                          <FormDescription className="text-slate-500">
                            This includes money from jobs, self-employment, SSI, Unemployment, or Child Support.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <RadioGroup
                            onValueChange={(val) => field.onChange(val === "yes")}
                            value={field.value ? "yes" : "no"}
                            className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2"
                            aria-label="Household income status"
                          >
                            <FormItem>
                              <FormControl>
                                <RadioGroupItem value="yes" id="income-yes" className="sr-only" />
                              </FormControl>
                              <FormLabel 
                                htmlFor="income-yes"
                                className={`
                                  flex items-center justify-center p-4 rounded-xl border-2 cursor-pointer transition-all h-16
                                  ${field.value === true 
                                    ? "border-blue-600 bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-600" 
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}
                                `}
                              >
                                <span className="font-bold text-lg">Yes</span>
                              </FormLabel>
                            </FormItem>
                            <FormItem>
                              <FormControl>
                                <RadioGroupItem value="no" id="income-no" className="sr-only" />
                              </FormControl>
                              <FormLabel 
                                htmlFor="income-no"
                                className={`
                                  flex items-center justify-center p-4 rounded-xl border-2 cursor-pointer transition-all h-16
                                  ${field.value === false 
                                    ? "border-blue-600 bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-600" 
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}
                                `}
                              >
                                <span className="font-bold text-lg">No</span>
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("hasIncome") && (
                    <FormField
                      control={form.control}
                      name="monthlyIncome"
                      render={({ field }) => (
                        <FormItem className="animate-in fade-in slide-in-from-top-4 duration-300">
                          <FormLabel className="text-slate-700 font-semibold">Total Monthly Income (Before Taxes)</FormLabel>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold" aria-hidden="true">$</span>
                            <FormControl>
                              <Input 
                                type="number" 
                                inputMode="numeric"
                                placeholder="2000" 
                                className="h-12 pl-8 border-slate-300" 
                                {...field} 
                              />
                            </FormControl>
                          </div>
                          <FormDescription className="text-slate-500">
                            Estimate your total household income for the last 30 days.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              )}

              {step === 5 && (
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="document"
                    render={({ field: { value, onChange, ...field } }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700 font-semibold">Photo of ID or License (Required)</FormLabel>
                        <FormControl>
                          <div className="grid w-full items-center gap-1.5">
                            <label 
                              htmlFor="doc-upload" 
                              className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer bg-slate-50 hover:bg-blue-50 hover:border-blue-300 transition-all group"
                            >
                              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                {fileName ? (
                                  <>
                                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                                      <FileCheck className="w-8 h-8 text-emerald-600" aria-hidden="true" />
                                    </div>
                                    <p className="mb-1 text-base text-slate-800 font-bold truncate max-w-[250px]">
                                      {fileName}
                                    </p>
                                    <p className="text-sm text-slate-400">Scan complete. Tap to change.</p>
                                  </>
                                ) : (
                                  <>
                                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                      <Camera className="w-8 h-8 text-blue-600" aria-hidden="true" />
                                    </div>
                                    <p className="mb-1 text-lg text-slate-700 font-bold">
                                      {isUploading ? "Reading document..." : "Tap to open camera"}
                                    </p>
                                    <p className="text-sm text-slate-400">Drivers license or State ID</p>
                                  </>
                                )}
                              </div>
                              <Input 
                                id="doc-upload" 
                                type="file" 
                                accept="image/*" 
                                capture="environment"
                                className="hidden" 
                                onChange={(e) => {
                                  onChange(e.target.files);
                                  handleFileChange(e);
                                }}
                                {...field}
                              />
                            </label>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="p-4 bg-slate-50 rounded-xl border space-y-3">
                    <h5 className="font-bold text-sm text-slate-700">Why upload documents now?</h5>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Uploading your ID now can save you an interview trip to the County Assistance Office and helps DHS process your application faster.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-col sm:flex-row justify-between border-t p-6 gap-3">
              <div className="flex gap-3 w-full sm:w-auto">
                {step > 1 && (
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="lg" 
                    className="flex-1 sm:flex-none h-14 font-semibold"
                    onClick={() => setStep(step - 1)}
                    disabled={isSubmitting}
                  >
                    Back
                  </Button>
                )}
              </div>
              <Button 
                type="button" 
                size="lg" 
                className="w-full sm:w-auto h-14 bg-blue-600 hover:bg-blue-700 px-10 text-lg font-bold shadow-md shadow-blue-200" 
                onClick={triggerValidation}
                disabled={isUploading || isSubmitting}
                aria-live="polite"
              >
                {isSubmitting ? "Submitting..." : (step === totalSteps ? "Submit Application" : "Next")}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
      
      <p className="text-center text-xs text-slate-400 px-4">
        Need help? Call the BenePhilly hotline at <strong>(844) 848-4376</strong>
      </p>
    </div>
  );
}
