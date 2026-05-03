"use server";

import { createClient } from "@/lib/supabase/server";
import { sendSMS } from "@/services/twilio";
import { checkSnapEligibility } from "@/lib/eligibility";
import { generateApplicationPDF } from "@/services/pdf";
import { sendApplicationEmail } from "@/services/email";

export async function submitApplication(formData: {
  firstName: string;
  lastName: string;
  phone: string;
  zipCode: string;
  address: string;
  householdMembers: any[];
  householdSize: string;
  hasIncome: boolean;
  monthlyIncome?: string;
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
  const pdfBuffer = await generateApplicationPDF({
    ...formData,
    monthlyIncome,
    isLikelyEligible: eligibility.isLikelyEligible
  });

  // 4. Submit via Email to CAO
  const emailResult = await sendApplicationEmail(
    pdfBuffer, 
    `${formData.firstName} ${formData.lastName}`,
    formData.zipCode
  );

  // 5. Trigger SMS notification to Applicant
  if (formData.phone) {
    const message = eligibility.isLikelyEligible 
      ? `SNAPAL: Success! We sent your form to the state. You might get help! Please answer your phone even if you do not know the number.`
      : `SNAPAL: We sent your form to the state. They will send you a letter or call you within 30 days.`;
    
    await sendSMS(formData.phone, message);
  }

  return { 
    success: true, 
    id: data.id,
    isLikelyEligible: eligibility.isLikelyEligible,
    limit: eligibility.limit,
    emailed: emailResult.success
  };
}
