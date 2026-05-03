import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key');

/**
 * Sends the completed application PDF to the CAO.
 * 
 * @param pdfBuffer The generated PDF document
 * @param applicantName Name of the applicant
 * @param applicantZip ZIP code to determine routing
 */
export async function sendApplicationEmail(pdfBuffer: Buffer, applicantName: string, applicantZip: string) {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.warn('Email Submission skipped: RESEND_API_KEY not set.', { applicantName, applicantZip });
      return { success: true, mocked: true };
    }

    // In production, routing would be dynamic based on ZIP
    const caoEmail = 'applications@phila.gov'; 

    const { data, error } = await resend.emails.send({
      from: 'SNAPAL <submissions@snapal.org>',
      to: [caoEmail],
      subject: `NEW SNAP APPLICATION: ${applicantName} (ZIP: ${applicantZip})`,
      text: `Attached is a new SNAP application submitted via SNAPAL for ${applicantName}.`,
      attachments: [
        {
          filename: `SNAP_Application_${applicantName.replace(/\s+/g, '_')}.pdf`,
          content: pdfBuffer,
        },
      ],
    });

    if (error) {
      console.error('Resend Error:', error);
      return { success: false, error };
    }

    return { success: true, id: data?.id };
  } catch (error) {
    console.error('Email submission failed:', error);
    return { success: false, error };
  }
}
