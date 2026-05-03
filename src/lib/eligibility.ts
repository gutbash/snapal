/**
 * Pennsylvania SNAP Income Limits (200% of Federal Poverty Income Guidelines - FPIG)
 * Valid through September 30, 2025 (Estimates for 2025-2026)
 */
const INCOME_LIMITS_200_FPIG: Record<number, number> = {
  1: 2510,
  2: 3407,
  3: 4303,
  4: 5200,
  5: 6097,
  6: 6993,
  7: 7890,
  8: 8787,
};

const PER_ADDITIONAL_MEMBER = 897;

/**
 * Calculates likely SNAP eligibility based on household size and gross monthly income.
 * 
 * @param householdSize Number of people in the household
 * @param monthlyGrossIncome Total monthly income before taxes
 * @returns Object with eligibility status and the applicable limit
 */
export function checkSnapEligibility(householdSize: number, monthlyGrossIncome: number) {
  let limit = 0;
  
  if (householdSize <= 8) {
    limit = INCOME_LIMITS_200_FPIG[householdSize] || 0;
  } else {
    limit = INCOME_LIMITS_200_FPIG[8] + (PER_ADDITIONAL_MEMBER * (householdSize - 8));
  }

  const isLikelyEligible = monthlyGrossIncome <= limit;

  return {
    isLikelyEligible,
    limit,
    difference: limit - monthlyGrossIncome
  };
}
