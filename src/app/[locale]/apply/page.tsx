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
import { useRouter } from "@/i18n/routing";
import { Camera, FileCheck, HelpCircle, Plus, Trash2, Info } from "lucide-react";
import { submitApplication, validateIDDocument } from "@/app/actions";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Image from "next/image";
import { Link } from "@/i18n/routing";

const applySchema = z.object({
  // Step 1: Basics
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().min(10, "Valid phone number required"),
  email: z.string().email("Invalid email").or(z.literal("")).optional(),
  language: z.string().optional(),
  dob: z.string().min(1, "Date of birth is required"),
  ssn: z.string().optional(),
  isCitizen: z.boolean(),
  sex: z.string().min(1, "Sex is required"),
  
  // Step 2: Location
  zipCode: z.string().length(5, "ZIP code must be exactly 5 digits"),
  address: z.string().min(1, "Address is required"),
  
  // Step 3: Household
  householdMembers: z.array(z.object({
    firstName: z.string().min(1, "Required"),
    lastName: z.string().min(1, "Required"),
    relationship: z.string().min(1, "Required"),
    dob: z.string().min(1, "Required"),
    ssn: z.string().optional(),
    isCitizen: z.boolean(),
    sex: z.string().min(1, "Required"),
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

  // Step 6 (new): Additional Questions
  voterRegistration: z.boolean().optional(),
  hasCriminalRecord: z.boolean().optional(),
  
  // Step 5: Documents - Mandatory
  document: z.any().refine((val) => val && val.length > 0, "ID upload is required"),
  documentFirstName: z.string().min(1, "First name from ID is required"),
  documentLastName: z.string().min(1, "Last name from ID is required"),
  documentDob: z.string().min(1, "Date of birth from ID is required"),
  documentIdNumber: z.string().min(1, "ID number is required"),
});

type ApplyFormValues = z.infer<typeof applySchema>;

export default function ApplyWizard() {
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(1);
  const totalSteps = 6;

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
      language: "",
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

    const isStepValid = await form.trigger(fieldsToValidate);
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
          toast.success(`Document ${selectedFile.name} verified as valid ID!`);
          if (result.extractedData) {
            if (result.extractedData.firstName) form.setValue("documentFirstName", result.extractedData.firstName);
            if (result.extractedData.lastName) form.setValue("documentLastName", result.extractedData.lastName);
            if (result.extractedData.dob) form.setValue("documentDob", result.extractedData.dob);
            if (result.extractedData.idNumber) form.setValue("documentIdNumber", result.extractedData.idNumber);
          }
        } else {
          toast.error(result.error || "Failed to verify ID.");
          setFileName(null);
          form.setValue("document", undefined as any);
          form.setValue("documentFirstName", "");
          form.setValue("documentLastName", "");
          form.setValue("documentDob", "");
          form.setValue("documentIdNumber", "");
        }
      } catch (err) {
        toast.error("An error occurred while validating the document.");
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
      toast.success("Application generated successfully!");
      if (result.pdfBase64) {
        try {
          sessionStorage.setItem("snapal_pdf", result.pdfBase64);
        } catch (e) {
          console.warn("Could not save PDF to session storage", e);
        }
      }
      router.push(`/apply/success?eligible=${result.isLikelyEligible}&limit=${result.limit}`);
    } else {
      toast.error(`Error: ${result.error}`);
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
              {step === 1 && "About You"}
              {step === 2 && "Where you live"}
              {step === 3 && "Who lives with you?"}
              {step === 4 && "Income & Money"}
              {step === 5 && "ID Photo"}
              {step === 6 && "Final Details"}
              </CardTitle>
              <div className="text-sm font-medium text-slate-400 bg-slate-50 px-3 py-1 rounded-full border">
              Step {step} of {totalSteps}
              </div>
              </div>
              <CardDescription className="text-lg text-slate-600 leading-relaxed">
              {step === 1 && "Tell us your name and how to reach you."}
              {step === 2 && "Tell us your address in Pennsylvania."}
              {step === 3 && "List everyone who lives and eats food with you."}
              {step === 4 && "Tell us about any money you or your housemates get."}
              {step === 5 && "Take a photo of your ID. This helps us work faster."}
              {step === 6 && "Optional questions to help finish your form."}
              </CardDescription>        </CardHeader>
        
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
                          <FormLabel className="text-slate-700 font-semibold">First Name (Required)</FormLabel>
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
                          <FormLabel className="text-slate-700 font-semibold">Last Name (Required)</FormLabel>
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
                          <FormLabel className="text-slate-700 font-semibold">Phone Number (Required)</FormLabel>
                          <Tooltip>
                            <TooltipTrigger type="button" aria-label="More information about phone number">
                              <HelpCircle className="w-4 h-4 text-slate-400" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-[250px] bg-slate-900 text-white p-3">
                              We use this to text you updates about your application.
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
                          We will text you after you finish this form.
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
                          <FormLabel className="text-slate-700 font-semibold">Date of Birth (Required)</FormLabel>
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
                          <FormLabel className="text-slate-700 font-semibold">Social Security Number (Optional)</FormLabel>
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
                          <FormLabel className="text-slate-700 font-semibold">Sex (Required)</FormLabel>
                          <FormControl>
                            <div className="flex gap-4 h-12 items-center">
                              <label className="flex items-center gap-2"><input type="radio" {...field} value="M" checked={field.value === "M"} className="w-4 h-4 text-primary focus:ring-primary border-slate-300" /> Male</label>
                              <label className="flex items-center gap-2"><input type="radio" {...field} value="F" checked={field.value === "F"} className="w-4 h-4 text-primary focus:ring-primary border-slate-300" /> Female</label>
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
                            <FormLabel className="text-slate-700 font-semibold">US Citizen</FormLabel>
                            <FormDescription>Check if you are a US Citizen</FormDescription>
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
                        <FormLabel className="text-slate-700 font-semibold">Street Address (Required)</FormLabel>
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
                        <FormLabel className="text-slate-700 font-semibold">Zip Code (Required)</FormLabel>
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
                      <strong>No home?</strong> You can still apply. Use the address of a shelter or a place where you get mail.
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
                          {index === 0 ? "You" : `Person #${index + 1}`}
                        </h4>
                        {index > 0 && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => remove(index)}
                            aria-label={`Remove person ${index + 1}`}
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Last Name (Required)</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Date of Birth (Required)</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">SSN (Optional)</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Sex</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">US Citizen</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Pregnant</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Full-time Student</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Disabled/Ill</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Foster Care at 18+</FormLabel>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`householdMembers.${index}.maritalStatus`}
                          render={({ field }) => (
                            <FormItem className="col-span-1 sm:col-span-2">
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Marital Status (Optional)</FormLabel>
                              <FormControl>
                                <select className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2" {...field}>
                                  <option value="">Select...</option>
                                  <option value="Single">Single</option>
                                  <option value="Married">Married</option>
                                  <option value="Separated">Separated</option>
                                  <option value="Divorced">Divorced</option>
                                  <option value="Widowed">Widowed</option>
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
                    <Plus className="w-4 h-4 mr-2" aria-hidden="true" /> Add someone who lives with you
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
                            Does anyone you live with get money?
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
                                    ? "border-primary bg-primary/5 text-primary shadow-sm ring-1 ring-primary" 
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}
                                `}
                              >
                                <span className="font-bold text-lg">No</span>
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
                          <FormLabel className="text-slate-700 font-semibold">Total monthly money (Before taxes)</FormLabel>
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
                        <FormLabel className="text-slate-700 font-semibold">Photo of ID (Required)</FormLabel>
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
                                    <p className="text-sm text-slate-400">Success! Tap to change.</p>
                                  </>
                                ) : (
                                  <>
                                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                      <Camera className="w-8 h-8 text-primary" aria-hidden="true" />
                                    </div>
                                    <p className="mb-1 text-lg text-slate-700 font-bold">
                                      {isUploading ? "Reading..." : "Tap to open camera"}
                                    </p>
                                    <p className="text-sm text-slate-400">Drivers license or ID card</p>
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
                        <h4 className="font-semibold text-primary">Please verify extracted information</h4>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="documentFirstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">First Name</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Last Name</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">Date of Birth</FormLabel>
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
                              <FormLabel className="text-xs uppercase tracking-wider text-slate-500 font-bold">ID Number</FormLabel>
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
                          <FormLabel className="text-slate-700 font-semibold">Voter Registration</FormLabel>
                          <FormDescription>Check if you want to register to vote or update your registration.</FormDescription>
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
                          <FormLabel className="text-slate-700 font-semibold">Criminal History Statement</FormLabel>
                          <FormDescription>Check if anyone in your household has a history of welfare fraud or felony warrants.</FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />

                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                    <div className="flex gap-2">
                      <HelpCircle className="w-5 h-5 text-amber-600" />
                      <div>
                        <p className="text-sm font-bold text-amber-800">Why are we asking this?</p>
                        <p className="text-xs text-amber-700 mt-1">
                          The state requires these questions to process your application. You can leave them blank if you prefer, but it might slow down your application.
                        </p>
                      </div>
                    </div>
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
                className="w-full sm:w-auto h-14 bg-primary hover:opacity-90 px-10 text-lg font-bold shadow-md shadow-primary/10" 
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
