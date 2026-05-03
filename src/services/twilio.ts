import twilio from 'twilio';

// Initialize the Twilio client.
// In a real scenario, ensure TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are set in your environment.
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID || 'mock_sid',
  process.env.TWILIO_AUTH_TOKEN || 'mock_token'
);

/**
 * Sends an SMS message to the provided phone number.
 * @param to The recipient's phone number (E.164 format)
 * @param body The message text
 */
export async function sendSMS(to: string, body: string) {
  try {
    if (!process.env.TWILIO_ACCOUNT_SID) {
      console.warn('Twilio SMS skipped: TWILIO_ACCOUNT_SID not set.', { to, body });
      return { success: true, mocked: true };
    }

    const message = await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
    });

    return { success: true, messageId: message.sid };
  } catch (error) {
    console.error('Error sending SMS:', error);
    return { success: false, error };
  }
}
