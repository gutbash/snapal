import { PDFDocument, StandardFonts } from 'pdf-lib';
import { formatUSPhone } from './phone';

function base64ToBytes(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Crops the signature pad image down to the ink, so it fills the signature line. */
async function trimSignature(dataUrl: string): Promise<Uint8Array> {
  const bytes = base64ToBytes(dataUrl.split(',')[1]);
  const bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/png' }));
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return bytes;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return bytes;
  const pad = 4;
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(canvas.width - 1, maxX + pad); maxY = Math.min(canvas.height - 1, maxY + pad);
  const out = document.createElement('canvas');
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext('2d')!.drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return base64ToBytes(out.toDataURL('image/png').split(',')[1]);
}

/**
 * Fills the official PA 600 form entirely in the browser.
 * The only network request is for the blank template from this site;
 * nothing the applicant typed is ever sent anywhere.
 */
export async function generateApplicationPDF(data: {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  language?: string;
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
  voterRegistration?: boolean;
  hasCriminalRecord?: boolean;
  signature?: string;
  /** JPEG bytes of the applicant's photo ID, attached as proof of identity. */
  idPhoto?: Uint8Array;
}): Promise<Uint8Array> {
  const res = await fetch('/PA-600.pdf');
  if (!res.ok) throw new Error(`Could not load the form template (${res.status})`);
  const pdfDoc = await PDFDocument.load(await res.arrayBuffer());
  const form = pdfDoc.getForm();

  const safeSetText = (name: string, value: string) => {
    try { form.getTextField(name).setText(value); } catch(e) {}
  };
  
  const safeSelectRadio = (name: string, option: string) => {
    try { form.getRadioGroup(name).select(option); } catch(e) {}
  };

  const safeCheck = (name: string) => {
    try { form.getCheckBox(name).check(); } catch(e) {}
  };

  const finalFirstName = data.firstName;
  const finalLastName = data.lastName;
  const finalDob = data.dob;
  const finalSsn = data.ssn;

  // Application Type (The checkbox next to Cash/Health is the SNAP checkbox)
  safeCheck('What do you want to apply for?');

  // Basic Info
  safeSetText('Applicant Name', `${finalFirstName} ${finalLastName}`);
  safeSetText('Applicant Home Address', `${data.address}, ${data.zipCode}`);
  safeSetText('Phone Number', formatUSPhone(data.phone));
  safeSelectRadio('Phone Type', 'Cell');

  // The PA 600 has no applicant email field. ('appendix b Email address:' is the
  // employer's health-coverage contact, so the applicant's email must not go there.)
  if (data.language) {
    if (data.language === 'English') {
      safeSelectRadio('What language do you prefer? ¿Qué idioma prefiere usted?', 'English/Inglés');
      safeSelectRadio('Do you need an interpreter? ¿Necesita un intérprete?', 'No');
    } else if (data.language === 'Spanish') {
      safeSelectRadio('What language do you prefer? ¿Qué idioma prefiere usted?', 'Spanish/Español');
      safeSelectRadio('Do you need an interpreter? ¿Necesita un intérprete?', 'Yes/Sí');
      safeSetText('If yes, what language? En caso afirmativo, ¿de qué idioma?', 'Spanish');
    } else {
      safeSelectRadio('What language do you prefer? ¿Qué idioma prefiere usted?', 'Other/Otro (specify/especifique)');
      safeSetText('Specify Other/Especifique EspeOtro', data.language);
      safeSelectRadio('Do you need an interpreter? ¿Necesita un intérprete?', 'Yes/Sí');
      safeSetText('If yes, what language? En caso afirmativo, ¿de qué idioma?', data.language);
    }
  }

  // Total monthly income general field
  try {
    const fields = form.getFields();
    const incomeField = fields.find(f => f.getName().includes('Total monthly income, for you and anyone'));
    if (incomeField) {
      form.getTextField(incomeField.getName()).setText(`$${data.monthlyIncome}`);
    }
  } catch(e) {}

  safeSelectRadio('Does anyone in your household have any income?', data.monthlyIncome > 0 ? 'Yes' : 'No');

  // Person 1 (Applicant)
  safeSetText('Person 1 Name', `${finalFirstName} ${finalLastName}`);
  safeSetText('Person 1 Social Security number', finalSsn || '');
  safeSetText('Person 1 Birthdate MM/DD/YYYY', finalDob);
  
  if (data.sex === 'M') safeSelectRadio('Person 1 Sex', 'Male');
  if (data.sex === 'F') safeSelectRadio('Person 1 Sex', 'Female');

  safeSelectRadio('Person 1 Are you a U.S. citizen or national?', data.isCitizen ? 'Yes' : 'No');
  safeSelectRadio('Person 1 Are you applying for yourself?', 'Yes');
  
  // Person 1 Optional fields (from householdMembers[0])
  const person1Data = data.householdMembers.length > 0 && data.householdMembers[0].relationship === 'Self' ? data.householdMembers[0] : null;
  if (person1Data) {
    if (person1Data.pregnant !== undefined) safeSelectRadio('Person 1 Are you pregnant?', person1Data.pregnant ? 'Yes' : 'No');
    if (person1Data.student !== undefined) {
      safeSelectRadio('Person 1 fulltime student', person1Data.student ? 'Yes' : 'No');
      safeSelectRadio('Person 1 Are you in school?', person1Data.student ? 'Yes' : 'No');
    }
    if (person1Data.maritalStatus) safeSelectRadio('Person 1 Marital Status', person1Data.maritalStatus.toLowerCase()); // Single, separated, married, divorced, widowed
  }

  // Household Members (starting from Person 2)
  const others = data.householdMembers.filter(m => m.relationship !== 'Self' && (m.firstName || m.lastName));
  others.forEach((member, i) => {
    const personNum = i + 2; // Person 2, Person 3, etc.
    if (personNum <= 7) {
      safeSetText(`Person ${personNum} Name`, `${member.firstName} ${member.lastName}`);
      safeSetText(`Person ${personNum} Social Security number`, member.ssn || '');
      safeSetText(`Person ${personNum} Birthdate MM/DD/YYYY`, member.dob || '');
      
      if (member.sex === 'M') safeSelectRadio(`Person ${personNum} Sex`, 'Male');
      if (member.sex === 'F') safeSelectRadio(`Person ${personNum} Sex`, 'Female');
      
      safeSelectRadio(`Person ${personNum} Are you a U.S. citizen or national?`, member.isCitizen ? 'Yes' : 'No');
      safeSelectRadio(`Person ${personNum} Are you applying for yourself?`, 'Yes');
      
      if (member.pregnant !== undefined) safeSelectRadio(`Person ${personNum} Are you pregnant?`, member.pregnant ? 'Yes' : 'No');
      if (member.student !== undefined) {
        safeSelectRadio(`Person ${personNum} fulltime student`, member.student ? 'Yes' : 'No');
        safeSelectRadio(`Is person ${personNum} in school?`, member.student ? 'Yes' : 'No');
      }
      if (member.maritalStatus) safeSelectRadio(`Person ${personNum} Marital Status`, member.maritalStatus.toLowerCase());
    }
  });

  // Global household questions
  const disabledMembers = data.householdMembers.filter(m => m.isDisabled).map(m => `${m.firstName} ${m.lastName}`);
  if (disabledMembers.length > 0) {
    safeSelectRadio('Is anyone disabled, seriously ill, or in need of medical attention?', 'Yes');
    safeSetText('If yes, who is disabled, seriously ill, or in need of medical attention?', disabledMembers.join(', '));
  } else {
    safeSelectRadio('Is anyone disabled, seriously ill, or in need of medical attention?', 'No');
  }

  const fosterMembers = data.householdMembers.filter(m => m.wasInFosterCare).map(m => `${m.firstName} ${m.lastName}`);
  if (fosterMembers.length > 0) {
    safeSelectRadio('Was anyone in foster care at age 18 or older?', 'Yes');
    safeSetText('If yes, who was in foster care at age 18 or older?', fosterMembers.join(', '));
  } else {
    safeSelectRadio('Was anyone in foster care at age 18 or older?', 'No');
  }

  if (data.voterRegistration !== undefined) {
    safeSelectRadio('Voter Registration', data.voterRegistration ? 'Yes' : 'No');
  }

  if (data.hasCriminalRecord !== undefined) {
    safeSelectRadio('Criminal history convicted of welfare fraud', data.hasCriminalRecord ? 'Yes' : 'No');
    safeSelectRadio('Criminal history fleeing from law', data.hasCriminalRecord ? 'Yes' : 'No');
  } else {
    safeSelectRadio('Criminal history convicted of welfare fraud', 'No');
    safeSelectRadio('Criminal history fleeing from law', 'No');
  }

  // Finances / Expenses
  safeSetText('Total resources (resources are money in cash, checking and savings accounts):', `$${data.bankBalance || '0'}`);
  safeSetText('Total monthly rent or mortgage for you and anyone who is applying:', `$${data.rentMortgage || '0'}`);
  safeSetText('do you pay rent', `$${data.rentMortgage || '0'}`);
  safeSelectRadio('Are meals included in your rent?', 'No');
  
  if (data.utilities && parseFloat(data.utilities) > 0) {
    safeSelectRadio('Do you pay for utilities other than telephone?', 'Yes');
    safeSelectRadio('Do you pay for heating or the cost to run air conditioning?', 'Yes');
    safeSelectRadio('Do you pay for heat?', 'Yes');
    safeSelectRadio('Do you pay for central air or to run a room air conditioner(s)?', 'Yes');
    safeSetText('If yes, which utilities?', `$${data.utilities} / month`);
    safeCheck('Electric expenses');
    safeCheck('Water expenses');
    safeCheck('Sewer expenses');
    safeCheck('Gas expenses');
    safeCheck('Garbage expenses');
  } else {
    safeSelectRadio('Do you pay for utilities other than telephone?', 'No');
    safeSelectRadio('Do you pay for heating or the cost to run air conditioning?', 'No');
    safeSelectRadio('Do you pay for heat?', 'No');
    safeSelectRadio('Do you pay for central air or to run a room air conditioner(s)?', 'No');
  }
  
  if (data.monthlyIncome > 0) {
    safeSelectRadio('Has anyone worked in the last 90 days?', 'Yes');
    try {
      const fields = form.getFields();
      const workedField = fields.find(f => f.getName().includes('income-Has anyone worked in the last 90 days?'));
      if (workedField) form.getTextField(workedField.getName()).setText('Yes');
    } catch(e) {}

    safeCheck('Income from Wages from Employment');
    safeSetText('Person 1 Income/Pay:\n How much?', `$${data.monthlyIncome}`);
    safeSetText('Person 1 Type/Source of income/Name of employer:', data.employerName || 'Employment');
    safeSetText('Person 1 How often paid?', 'Monthly');
  } else {
    safeSelectRadio('Has anyone worked in the last 90 days?', 'No');
  }

  // Sign and date both signature lines: the Quick SNAP page and the certification page.
  if (data.signature) {
    const signatureImage = await pdfDoc.embedPng(await trimSignature(data.signature));
    const today = new Date();
    const dateText = `${String(today.getMonth() + 1).padStart(2, '0')}/${String(today.getDate()).padStart(2, '0')}/${today.getFullYear()}`;
    const pages = pdfDoc.getPages();
    for (const prefix of ['Page A1', 'Page 15']) {
      const widget = form.getSignature(`${prefix} Signature`).acroField.getWidgets()[0];
      const page = pages.find((p) => p.ref === widget.P());
      if (!page) throw new Error(`Could not find the signature line for ${prefix}`);
      const box = widget.getRectangle();
      // Let the signature rise above the line a little, like a pen signature would.
      const scale = Math.min(box.width / signatureImage.width, (box.height * 2) / signatureImage.height);
      page.drawImage(signatureImage, {
        x: box.x + 4,
        y: box.y + 1,
        width: signatureImage.width * scale,
        height: signatureImage.height * scale,
      });
      safeSetText(`${prefix} Date of Signature`, dateText);
    }
  }

  form.flatten();

  // Attach the photo ID as an extra page so proof of identity travels with the form.
  if (data.idPhoto) {
    const image = await pdfDoc.embedJpg(data.idPhoto);
    const page = pdfDoc.addPage([612, 792]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    page.drawText('Proof of identity (photo ID)', { x: 54, y: 730, size: 14, font });
    const scale = Math.min(504 / image.width, 640 / image.height, 1);
    const width = image.width * scale;
    const height = image.height * scale;
    page.drawImage(image, { x: (612 - width) / 2, y: 710 - height, width, height });
  }

  return pdfDoc.save();
}
