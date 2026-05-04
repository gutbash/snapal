"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useRouter } from "@/i18n/routing";
import { Camera, FileCheck, HelpCircle, Plus, Trash2, Info } from "lucide-react";
import { submitApplication, validateIDDocument } from "@/app/actions";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { useTranslations, useLocale } from "next-intl";

function SignaturePad({ value, onChange, placeholder, clearLabel }: { 
  value?: string, 
  onChange: (val: string) => void,
  placeholder: string,
  clearLabel: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
  }, []);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    let x, y;

    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    onChange("");
  };

  return (
    <div className="space-y-2">
      <div className="relative border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseUp={stopDrawing}
          onMouseMove={draw}
          onTouchStart={startDrawing}
          onTouchEnd={stopDrawing}
          onTouchMove={draw}
          className="w-full h-48 cursor-crosshair"
        />
        {!value && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 font-medium">
            {placeholder}
          </div>
        )}
      </div>
      <Button type="button" variant="outline" size="sm" onClick={clear}>
        {clearLabel}
      </Button>
    </div>
  );
}

export default function ApplyWizard() {
  const t = useTranslations('Apply');
  const locale = useLocale();
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(1);
  const totalSteps = 7;

  const applySchema = useMemo(() => z.object({
    // Step 1: Basics
    firstName: z.string().min(1, t('errors.firstName')),
    lastName: z.string().min(1, t('errors.lastName')),
    phone: z.string().min(10, t('errors.phone')),
    email: z.string().email(t('errors.email')).or(z.literal("")).optional(),
    language: z.string().optional(),
    dob: z.string().min(1, t('errors.dob')),
    ssn: z.string().optional(),
    isCitizen: z.boolean(),
    sex: z.string().min(1, t('errors.sex')),
    
    // Step 2: Location
    zipCode: z.string().length(5, t('errors.zipCode')),
    address: z.string().min(1, t('errors.address')),
    
    // Step 3: Household
    householdMembers: z.array(z.object({
      firstName: z.string().min(1, t('errors.generic')),
      lastName: z.string().min(1, t('errors.generic')),
      relationship: z.string().min(1, t('errors.generic')),
      dob: z.string().min(1, t('errors.generic')),
      ssn: z.string().optional(),
      isCitizen: z.boolean(),
      sex: z.string().min(1, t('errors.generic')),
      pregnant: z.boolean().optional(),
      student: z.boolean().optional(),
      maritalStatus: z.string().optional(),
      isDisabled: z.boolean().optional(),
      wasInFosterCare: z.boolean().optional(),
    })).min(1),
    
    // Step 4: Income & Expenses
    hasIncome: z.boolean(),
    monthlyIncome: z.string().optional(),
    employerName: z.string().optional(),
    rentMortgage: z.string().optional(),
    utilities: z.string().optional(),
    bankBalance: z.string().optional(),

    // Step 6: Additional Questions
    voterRegistration: z.boolean().optional(),
    hasCriminalRecord: z.boolean().optional(),
    
    // Step 5: Documents - Mandatory
    document: z.any().refine((val) => val && val.length > 0, t('errors.idRequired')),
    documentFirstName: z.string().min(1, t('errors.firstName')),
    documentLastName: z.string().min(1, t('errors.lastName')),
    documentDob: z.string().min(1, t('errors.dob')),
    documentIdNumber: z.string().min(1, t('errors.idNumber')),

    // Step 7: Signature
    signature: z.string().min(1, t('errors.signatureRequired')),
  }), [t]);

  type ApplyFormValues = z.infer<typeof applySchema>;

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
      email: "",
      language: locale,
      dob: "",
      ssn: "",
      isCitizen: true,
      sex: "",
      zipCode: "",
      address: "",
      householdMembers: [{ firstName: "", lastName: "", relationship: "Self", dob: "", ssn: "", isCitizen: true, sex: "", pregnant: false, student: false, maritalStatus: "", isDisabled: false, wasInFosterCare: false }],
      hasIncome: false,
      monthlyIncome: "0",
      employerName: "",
      rentMortgage: "0",
      utilities: "0",
      bankBalance: "0",
      voterRegistration: false,
      hasCriminalRecord: false,
      documentFirstName: "",
      documentLastName: "",
      documentDob: "",
      documentIdNumber: "",
    },
    mode: "onTouched",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "householdMembers",
  });

  const triggerValidation = async () => {
    let fieldsToValidate: any[] = [];
    if (step === 1) fieldsToValidate = ["firstName", "lastName", "phone", "email", "language", "dob", "sex"];
    if (step === 2) fieldsToValidate = ["zipCode", "address"];
    if (step === 3) fieldsToValidate = ["householdMembers"];
    if (step === 4) fieldsToValidate = ["hasIncome", "monthlyIncome", "rentMortgage", "utilities", "bankBalance"];
    if (step === 5) fieldsToValidate = ["document", "documentFirstName", "documentLastName", "documentDob", "documentIdNumber"];
    if (step === 6) fieldsToValidate = ["voterRegistration", "hasCriminalRecord"];
    if (step === 7) fieldsToValidate = ["signature"];

    const isStepValid = await form.trigger(fieldsToValidate as any);
    if (isStepValid) {
      if (step === 1) {
        const values = form.getValues();
        const currentMembers = values.householdMembers || [];
        if (currentMembers.length > 0) {
          form.setValue("householdMembers.0", {
            ...currentMembers[0],
            firstName: values.firstName,
            lastName: values.lastName,
            dob: values.dob,
            sex: values.sex,
            isCitizen: values.isCitizen,
            ssn: values.ssn || "",
            relationship: "Self"
          });
        }
      }
      
      if (step < totalSteps) {
        setStep(step + 1);
        window.scrollTo(0, 0);
      } else {
        form.handleSubmit(onSubmit)();
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      setFileName(selectedFile.name);
      setIsUploading(true);
      
      try {
        const formData = new FormData();
        formData.append("document", selectedFile);
        
        const result = await validateIDDocument(formData);
        
        if (result.success && result.isValidId) {
          toast.success(t('toasts.idVerified', { name: selectedFile.name }));
          if (result.extractedData) {
            if (result.extractedData.firstName) form.setValue("documentFirstName", result.extractedData.firstName);
            if (result.extractedData.lastName) form.setValue("documentLastName", result.extractedData.lastName);
            if (result.extractedData.dob) form.setValue("documentDob", result.extractedData.dob);
            if (result.extractedData.idNumber) form.setValue("documentIdNumber", result.extractedData.idNumber);
          }
        } else {
          toast.error(t('toasts.idFailed'));
          setFileName(null);
          form.setValue("document", undefined as any);
          form.setValue("documentFirstName", "");
          form.setValue("documentLastName", "");
          form.setValue("documentDob", "");
          form.setValue("documentIdNumber", "");
        }
      } catch (err) {
        toast.error(t('toasts.idError'));
        setFileName(null);
        form.setValue("document", undefined as any);
        form.setValue("documentFirstName", "");
        form.setValue("documentLastName", "");
        form.setValue("documentDob", "");
        form.setValue("documentIdNumber", "");
      } finally {
        setIsUploading(false);
      }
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
      toast.success(t('toasts.success'));
      if (result.pdfBase64) {
        try {
          sessionStorage.setItem("snapal_pdf", result.pdfBase64);
        } catch (e) {
          console.warn("Could not save PDF to session storage", e);
        }
      }
      router.push(`/apply/success?eligible=${result.isLikelyEligible}&limit=${result.limit}`);
    } else {
      toast.error(t('toasts.error', { error: result.error || 'Unknown error' }));
    }
  };

  if (!mounted) return <div className="min-h-[400px] flex items-center justify-center text-slate-400">Loading application...</div>;

  return (
    <div className="space-y-8 pb-32">
      <div 
        className="flex items-center gap-2 mb-2"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-valuenow={step}
        aria-label={`Step ${step} of ${totalSteps}`}
      >
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div key={i} className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
            <div className={`h-full bg-primary transition-all ${step >= i + 1 ? 'w-full' : 'w-0'}`} />
          </div>
        ))}
      </div>

      <Card className="border-0 shadow-lg bg-white ring-1 ring-slate-200 mb-8">
        <CardHeader className="space-y-4">
          <div className="flex justify-between items-start">
            <CardTitle className="text-3xl font-bold tracking-tight text-primary">
              {step === 1 && t('steps.aboutYou')}
              {step === 2 && t('steps.whereYouLive')}
              {step === 3 && t('steps.whoLivesWithYou')}
              {step === 4 && t('steps.incomeMoney')}
              {step === 5 && t('steps.idPhoto')}
              {step === 6 && t('steps.finalDetails')}
              {step === 7 && t('steps.signature')}
            </CardTitle>
            <div className="text-sm font-medium text-slate-400 bg-slate-50 px-3 py-1 rounded-full border">
              {t('steps.step', { step, total: totalSteps })}
            </div>
          </div>
          <CardDescription className="text-lg text-slate-600 leading-relaxed">
            {step === 1 && t('steps.aboutYouDesc')}
            {step === 2 && t('steps.whereYouLiveDesc')}
            {step === 3 && t('steps.whoLivesWithYouDesc')}
            {step === 4 && t('steps.incomeMoneyDesc')}
            {step === 5 && t('steps.idPhotoDesc')}
            {step === 6 && t('steps.finalDetailsDesc')}
            {step === 7 && t('steps.signatureDesc')}
          </CardDescription>
        </CardHeader>
        
        <Form {...form}>
          <form onSubmit={(e) => { e.preventDefault(); }}>
            <CardContent className="px-6 pb-10 space-y-6">
              {step === 1 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.firstName')}</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g. Maria" 
                              className="h-12 border-slate-300 focus:ring-primary" 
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
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.lastName')}</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g. Garcia" 
                              className="h-12 border-slate-300 focus:ring-primary" 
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
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.phone')}</FormLabel>
                          <Tooltip>
                            <TooltipTrigger type="button" aria-label="More information about phone number">
                              <HelpCircle className="w-4 h-4 text-slate-400" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-[250px] bg-slate-900 text-white p-3">
                              {t('fields.phoneTooltip')}
                            </TooltipContent>
                          </Tooltip>
                        </div>
                        <FormControl>
                          <Input 
                            type="tel" 
                            inputMode="tel"
                            placeholder="(215) 555-0123" 
                            className="h-12 border-slate-300 focus:ring-primary" 
                            autoComplete="tel"
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription className="text-slate-500">
                          {t('fields.phoneDesc')}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="dob"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.dob')}</FormLabel>
                          <FormControl>
                            <Input type="date" className="h-12 border-slate-300 focus:ring-primary" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="ssn"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.ssn')}</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="XXX-XX-XXXX" className="h-12 border-slate-300 focus:ring-primary" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="sex"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.sex')}</FormLabel>
                          <FormControl>
                            <div className="flex gap-4 h-12 items-center">
                              <label className="flex items-center gap-2"><input type="radio" {...field} value="M" checked={field.value === "M"} className="w-4 h-4 text-primary focus:ring-primary border-slate-300" /> {t('fields.male')}</label>
                              <label className="flex items-center gap-2"><input type="radio" {...field} value="F" checked={field.value === "F"} className="w-4 h-4 text-primary focus:ring-primary border-slate-300" /> {t('fields.female')}</label>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="isCitizen"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-4 shadow-sm border-slate-200">
                          <FormControl>
                            <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="w-5 h-5 text-primary rounded border-slate-300 focus:ring-primary" />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="text-slate-700 font-semibold">{t('fields.isCitizen')}</FormLabel>
                            <FormDescription>{t('fields.isCitizenDesc')}</FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700 font-semibold">{t('fields.address')}</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="1234 N Broad St, Apt 2" 
                            className="h-12 border-slate-300 focus:ring-primary" 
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
                        <FormLabel className="text-slate-700 font-semibold">{t('fields.zipCode')}</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="19122" 
                            maxLength={5} 
                            inputMode="numeric"
                            className="h-12 border-slate-300 focus:ring-primary" 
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
                      <strong>{t('fields.noHome')}</strong> {t('fields.noHomeDesc')}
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
                          {index === 0 ? t('fields.you') : t('fields.person', { n: index + 1 })}
                        </h4>
                        {index > 0 && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => remove(index)}
                            aria-label={t('fields.person', { n: index + 1 })}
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.firstName')}</FormLabel>
                              <FormControl>
                                <Input placeholder="First Name" className="bg-white focus:ring-primary" {...field} />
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.lastName')}</FormLabel>
                              <FormControl>
                                <Input placeholder="Last Name" className="bg-white focus:ring-primary" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.dob`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.dob')}</FormLabel>
                              <FormControl>
                                <Input type="date" className="bg-white focus:ring-primary" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.ssn`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.ssn')}</FormLabel>
                              <FormControl>
                                <Input type="password" placeholder="XXX-XX-XXXX" className="bg-white focus:ring-primary" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.sex`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.sex')}</FormLabel>
                              <FormControl>
                                <div className="flex gap-4">
                                  <label className="flex items-center gap-1 text-sm"><input type="radio" {...field} value="M" checked={field.value === "M"} /> M</label>
                                  <label className="flex items-center gap-1 text-sm"><input type="radio" {...field} value="F" checked={field.value === "F"} /> F</label>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.isCitizen`}
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="w-4 h-4 text-primary rounded" />
                              </FormControl>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.isCitizen')}</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.pregnant`}
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="w-4 h-4 text-primary rounded" />
                              </FormControl>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.pregnant')}</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.student`}
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="w-4 h-4 text-primary rounded" />
                              </FormControl>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.student')}</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.isDisabled`}
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="w-4 h-4 text-primary rounded" />
                              </FormControl>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.disabled')}</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.wasInFosterCare`}
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                              <FormControl>
                                <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="w-4 h-4 text-primary rounded" />
                              </FormControl>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.fosterCare')}</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.maritalStatus`}
                          render={({ field }) => (
                            <FormItem className="col-span-1 sm:col-span-2">
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.maritalStatus')}</FormLabel>
                              <FormControl>
                                <select className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2" {...field}>
                                  <option value="">{t('fields.select')}</option>
                                  <option value="Single">{t('fields.maritalOptions.single')}</option>
                                  <option value="Married">{t('fields.maritalOptions.married')}</option>
                                  <option value="Separated">{t('fields.maritalOptions.separated')}</option>
                                  <option value="Divorced">{t('fields.maritalOptions.divorced')}</option>
                                  <option value="Widowed">{t('fields.maritalOptions.widowed')}</option>
                                </select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  ))}
                  
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="w-full h-12 border-dashed border-2 hover:bg-slate-50 text-primary font-bold border-primary/20"
                    onClick={() => append({ firstName: "", lastName: "", relationship: "Other", dob: "", ssn: "", isCitizen: true, sex: "", pregnant: false, student: false, maritalStatus: "", isDisabled: false, wasInFosterCare: false })}
                  >
                    <Plus className="w-4 h-4 mr-2" aria-hidden="true" /> {t('fields.addPerson')}
                  </Button>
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
                            {t('fields.hasIncome')}
                          </FormLabel>
                        </div>
                        <FormControl>
                          <RadioGroup
                            onValueChange={(val) => field.onChange(val === "yes")}
                            value={field.value ? "yes" : "no"}
                            className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2"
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
                                    ? "border-primary bg-primary/5 text-primary shadow-sm ring-1 ring-primary" 
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}
                                `}
                              >
                                <span className="font-bold text-lg">{t('fields.yes')}</span>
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
                                    ? "border-primary bg-primary/5 text-primary shadow-sm ring-1 ring-primary" 
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}
                                `}
                              >
                                <span className="font-bold text-lg">{t('fields.no')}</span>
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {form.watch("hasIncome") && (
                    <FormField
                      control={form.control}
                      name="monthlyIncome"
                      render={({ field }) => (
                        <FormItem className="animate-in fade-in slide-in-from-top-4 duration-300">
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.monthlyIncome')}</FormLabel>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold" aria-hidden="true">$</span>
                            <FormControl>
                              <Input 
                                type="number" 
                                inputMode="numeric"
                                placeholder="2000" 
                                className="h-12 pl-8 border-slate-300 focus:ring-primary" 
                                {...field} 
                              />
                            </FormControl>
                          </div>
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
                        <FormLabel className="text-slate-700 font-semibold">{t('fields.idPhotoLabel')}</FormLabel>
                        <FormControl>
                          <div className="grid w-full items-center gap-1.5">
                            <label 
                              htmlFor="doc-upload" 
                              className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer bg-slate-50 hover:bg-primary/5 hover:border-primary/30 transition-all group"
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
                                    <p className="text-sm text-slate-400">{t('fields.successTap')}</p>
                                  </>
                                ) : (
                                  <>
                                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                      <Camera className="w-8 h-8 text-primary" aria-hidden="true" />
                                    </div>
                                    <p className="mb-1 text-lg text-slate-700 font-bold">
                                      {isUploading ? t('fields.reading') : t('fields.tapCamera')}
                                    </p>
                                    <p className="text-sm text-slate-400">{t('fields.idDesc')}</p>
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

                  {fileName && !isUploading && (
                    <div className="bg-primary/5 p-4 rounded-xl border border-primary/20 space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                      <div className="flex items-center gap-2 mb-2">
                        <Info className="w-5 h-5 text-primary" />
                        <h4 className="font-semibold text-primary">{t('fields.verifyInfo')}</h4>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="documentFirstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.firstName')}</FormLabel>
                              <FormControl>
                                <Input className="bg-white focus:ring-primary" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="documentLastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.lastName')}</FormLabel>
                              <FormControl>
                                <Input className="bg-white focus:ring-primary" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="documentDob"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.dob')}</FormLabel>
                              <FormControl>
                                <Input type="date" className="bg-white focus:ring-primary" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="documentIdNumber"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">{t('fields.idNumber')}</FormLabel>
                              <FormControl>
                                <Input className="bg-white focus:ring-primary" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step === 6 && (
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="voterRegistration"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow-sm border-slate-200">
                        <FormControl>
                          <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="w-5 h-5 mt-1 text-primary rounded border-slate-300 focus:ring-primary" />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.voterReg')}</FormLabel>
                          <FormDescription>{t('fields.voterRegDesc')}</FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="hasCriminalRecord"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow-sm border-slate-200">
                        <FormControl>
                          <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="w-5 h-5 mt-1 text-primary rounded border-slate-300 focus:ring-primary" />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-slate-700 font-semibold">{t('fields.criminal')}</FormLabel>
                          <FormDescription>{t('fields.criminalDesc')}</FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />

                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                    <div className="flex gap-2">
                      <HelpCircle className="w-5 h-5 text-amber-600" />
                      <div>
                        <p className="text-sm font-bold text-amber-800">{t('fields.whyAsk')}</p>
                        <p className="text-xs text-amber-700 mt-1">
                          {t('fields.whyAskDesc')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 7 && (
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="signature"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700 font-semibold">{t('fields.signature')}</FormLabel>
                        <FormControl>
                          <SignaturePad 
                            value={field.value} 
                            onChange={field.onChange}
                            placeholder={t('fields.signature')}
                            clearLabel={t('fields.clear')}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <p className="text-xs text-slate-500 italic">
                      By signing above, I certify that all information provided is true and correct to the best of my knowledge. I understand that providing false information can lead to penalties or prosecution.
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
                    {t('buttons.back')}
                  </Button>
                )}
              </div>
              <Button 
                type="button" 
                size="lg" 
                className="w-full sm:w-auto h-14 bg-primary hover:opacity-90 px-10 text-lg font-bold shadow-md shadow-primary/10" 
                onClick={triggerValidation}
                disabled={isUploading || isSubmitting}
                aria-live="polite"
              >
                {isSubmitting ? t('buttons.submitting') : (step === totalSteps ? t('buttons.submit') : t('buttons.next'))}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      <p className="text-center text-xs text-slate-400 px-4">
        {t('footer.help')}
      </p>
    </div>
  );
}
