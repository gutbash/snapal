import { PDFDocument } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

/**
 * Generates a formal SNAP Application PDF summary.
 * Uses the official PA 600 FS form template.
 */
export async function generateApplicationPDF(data: {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  zipCode: string;
  dob: string;
  ssn?: string;
  isCitizen: boolean;
  sex: string;
  householdMembers: any[];
  monthlyIncome: number;
  employerName?: string;
  rentMortgage?: string;
  utilities?: string;
  bankBalance?: string;
  isLikelyEligible: boolean;
}) {
  const templatePath = path.join(process.cwd(), 'public', 'PA-600.pdf');
  const pdfBytes = fs.readFileSync(templatePath);
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const form = pdfDoc.getForm();

  // Basic Info
  try { form.getTextField('Applicant Name').setText(`${data.firstName} ${data.lastName}`); } catch(e) {}
  try { form.getTextField('Applicant Home Address').setText(`${data.address}, ${data.zipCode}`); } catch(e) {}
  try { form.getTextField('Phone Number').setText(data.phone); } catch(e) {}

  // Person 1 (Applicant)
  try { form.getTextField('Person 1 Name').setText(`${data.firstName} ${data.lastName}`); } catch(e) {}
  try { form.getTextField('Person 1 Social Security number').setText(data.ssn || ''); } catch(e) {}
  try { form.getTextField('Person 1 Birthdate MM/DD/YYYY').setText(data.dob); } catch(e) {}
  
  try {
    const sexGroup = form.getRadioGroup('Person 1 Sex');
    if (data.sex === 'M') sexGroup.select('Male');
    if (data.sex === 'F') sexGroup.select('Female');
  } catch(e) {}

  try {
    const citizenGroup = form.getRadioGroup('Person 1 Are you a U.S. citizen or national?');
    if (data.isCitizen) citizenGroup.select('Yes');
    else citizenGroup.select('No');
  } catch(e) {}

  // Household Members (starting from Person 2)
  // Our householdMembers array might include "Self" as index 0, so let's filter or handle it.
  const others = data.householdMembers.filter(m => m.relationship !== 'Self' && (m.firstName || m.lastName));
  others.forEach((member, i) => {
    const personNum = i + 2; // Person 2, Person 3, etc.
    if (personNum <= 7) {
      try { form.getTextField(`Person ${personNum} Name`).setText(`${member.firstName} ${member.lastName}`); } catch(e) {}
      try { form.getTextField(`Person ${personNum} Social Security number`).setText(member.ssn || ''); } catch(e) {}
      try { form.getTextField(`Person ${personNum} Birthdate MM/DD/YYYY`).setText(member.dob || ''); } catch(e) {}
      try {
        const sexGroup = form.getRadioGroup(`Person ${personNum} Sex`);
        if (member.sex === 'M') sexGroup.select('Male');
        if (member.sex === 'F') sexGroup.select('Female');
      } catch(e) {}
      try {
        const citizenGroup = form.getRadioGroup(`Person ${personNum} Are you a U.S. citizen or national?`);
        if (member.isCitizen) citizenGroup.select('Yes');
        else citizenGroup.select('No');
      } catch(e) {}
    }
  });

  // Finances
  try { form.getTextField('Total resources (resources are money in cash, checking and savings accounts):').setText(`$${data.bankBalance || '0'}`); } catch(e) {}
  try { form.getTextField('Total monthly rent or mortgage for you and anyone who is applying:').setText(`$${data.rentMortgage || '0'}`); } catch(e) {}
  if (data.utilities) {
    try { form.getTextField('If yes, which utilities?').setText(`$${data.utilities} / month`); } catch(e) {}
  }
  
  if (data.monthlyIncome > 0) {
    try { form.getTextField('Person 1 Income/Pay:\n How much?').setText(`$${data.monthlyIncome}`); } catch(e) {}
    try { form.getTextField('Person 1 Type/Source of income/Name of employer:').setText(data.employerName || 'Employment'); } catch(e) {}
  }

  form.flatten();
  return Buffer.from(await pdfDoc.save());
}
