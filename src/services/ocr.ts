import { GoogleGenerativeAI } from "@google/generative-ai";

export async function extractTextFromDocument(imageBuffer: Buffer, mimeType: string) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.warn("OCR skipped: GEMINI_API_KEY not set.");
      return { success: true, mocked: true, data: { rawText: "MOCK OCR TEXT" } };
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = "Please extract all text from this identification document. Provide a structured summary of name, ID number, and expiration date if visible.";
    
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBuffer.toString("base64"),
          mimeType
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();

    return {
      success: true,
      data: {
        rawText: text,
        confidence: 1.0 // Gemini doesn't return a simple confidence score here
      }
    };
  } catch (error) {
    console.error("OCR Extraction failed:", error);
    return { success: false, error };
  }
}
