"use server";

import { createClient } from "@/lib/supabase/server";
import { sendSMS } from "@/services/twilio";
import { checkSnapEligibility } from "@/lib/eligibility";
import { generateApplicationPDF } from "@/services/pdf";
import { sendApplicationEmail } from "@/services/email";

import { extractTextFromDocument } from "@/services/ocr";
import { getTranslations } from "next-intl/server";

export async function validateIDDocument(formData: FormData) {
  const file = formData.get("document") as File;
  if (!file) {
    return { success: false, error: "No document provided." };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  
  const result = await extractTextFromDocument(buffer, file.type);
  
  return result;
}

export async function submitApplication(formData: {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  language?: string;
  dob: string;
  ssn?: string;
  isCitizen: boolean;
  sex: string;
  zipCode: string;
  address: string;
  householdMembers: any[];
  householdSize: string;
  hasIncome: boolean;
  monthlyIncome?: string;
  employerName?: string;
  rentMortgage?: string;
  utilities?: string;
  bankBalance?: string;
  voterRegistration?: boolean;
  hasCriminalRecord?: boolean;
  documentFirstName?: string;
  documentLastName?: string;
  documentDob?: string;
  documentIdNumber?: string;
  signature?: string;
}) {
  const supabase = await createClient();
  const householdSize = parseInt(formData.householdSize) || 1;
  const monthlyIncome = formData.hasIncome ? parseFloat(formData.monthlyIncome || "0") : 0;

  if (isNaN(monthlyIncome)) {
    return { success: false, error: "Invalid monthly income value" };
  }

  // 1. Calculate Eligibility
  const eligibility = checkSnapEligibility(householdSize, monthlyIncome);

  // 2. Persist to Database
  const { data, error } = await supabase
    .from("applications")
    .insert([
      {
        first_name: formData.firstName,
        last_name: formData.lastName,
        phone: formData.phone,
        zip_code: formData.zipCode,
        address: formData.address,
        household_size: householdSize,
        monthly_income: monthlyIncome,
        is_likely_eligible: eligibility.isLikelyEligible,
        status: "submitted",
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Submission error:", error);
    return { success: false, error: error.message };
  }

  // 3. Generate PDF Application
  const pdfLanguageMap: Record<string, string> = {
    'en': 'English',
    'es': 'Spanish',
    'zh': 'Chinese',
    'vi': 'Vietnamese',
    'ht': 'Haitian Creole',
    'ar': 'Arabic',
    'km': 'Khmer',
    'ru': 'Russian',
    'pt': 'Portuguese',
    'fr': 'French',
    'wo': 'Wolof',
    'ff': 'Pulaar',
    'sw': 'Swahili',
    'ne': 'Nepali',
    'my': 'Burmese',
    'uk': 'Ukrainian'
  };

  const pdfBuffer = await generateApplicationPDF({
    ...formData,
    language: formData.language ? (pdfLanguageMap[formData.language] || formData.language) : 'English',
    monthlyIncome,
    isLikelyEligible: eligibility.isLikelyEligible,
    signature: formData.signature
  });

  // 4. Bypass Email (Not officially supported/secure for PA 600)
  // const emailResult = await sendApplicationEmail(
  //   pdfBuffer, 
  //   `${formData.firstName} ${formData.lastName}`,
  //   formData.zipCode
  // );

  // 5. Trigger SMS notification to Applicant
  if (formData.phone) {
    const tSms = await getTranslations({
      locale: formData.language || 'en',
      namespace: 'SMS'
    });
    const message = tSms('ready');
    
    await sendSMS(formData.phone, message);
  }

  // Convert PDF buffer to base64 for download
  const pdfBase64 = pdfBuffer.toString("base64");

  return { 
    success: true, 
    id: data.id,
    isLikelyEligible: eligibility.isLikelyEligible,
    limit: eligibility.limit,
    emailed: false,
    pdfBase64
  };
}
