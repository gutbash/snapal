import { GoogleGenerativeAI, Schema, SchemaType } from "@google/generative-ai";

export async function extractTextFromDocument(imageBuffer: Buffer, mimeType: string) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.warn("OCR skipped: GEMINI_API_KEY not set.");
      return { success: true, mocked: true, isValidId: true, data: { rawText: "MOCK OCR TEXT" } };
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const schema: Schema = {
      type: SchemaType.OBJECT,
      properties: {
        isValidId: {
          type: SchemaType.BOOLEAN,
          description: "True ONLY if the image is a clear, legible photograph of an official government-issued identification document (e.g., Driver's License, State ID, Passport)."
        },
        reason: {
          type: SchemaType.STRING,
          description: "Required if isValidId is false. Explain why it was rejected."
        },
        extractedData: {
          type: SchemaType.OBJECT,
          description: "Information extracted from the ID. ONLY provide this if isValidId is true.",
          properties: {
            firstName: { type: SchemaType.STRING },
            lastName: { type: SchemaType.STRING },
            dob: { type: SchemaType.STRING, description: "Date of birth in YYYY-MM-DD format" },
            idNumber: { type: SchemaType.STRING, description: "Primary ID/Document number" }
          },
          required: ["firstName", "lastName", "idNumber"]
        }
      },
      required: ["isValidId", "reason"]
    };

    const prompt = "CRITICAL: You are an identity verification assistant. " +
      "1. Examine the image. If it is NOT a government ID (passport, license, green card, etc.), you MUST set isValidId to false. " +
      "2. If it is a person, a pet, a landscape, or a random object, set isValidId to false. " +
      "3. If it is an ID, extract the name and number. " +
      "4. If you cannot find a name or ID number, set isValidId to false.";
    
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: imageBuffer.toString("base64"),
                mimeType
              }
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    const response = await result.response;
    const jsonStr = response.text();
    console.log("Gemini OCR Raw Response:", jsonStr);
    const parsed = JSON.parse(jsonStr);

    // Safety check: if valid but no data, reject it.
    if (parsed.isValidId && (!parsed.extractedData || !parsed.extractedData.firstName || !parsed.extractedData.idNumber)) {
      console.warn("Gemini claimed valid ID but failed to extract required fields.");
      return { success: false, error: "The ID information could not be clearly read. Please try a clearer photo." };
    }

    if (!parsed.isValidId) {
      return { success: false, error: parsed.reason || "The uploaded image is not a valid identification document." };
    }

    return {
      success: true,
      isValidId: true,
      extractedData: parsed.extractedData,
      data: {
        rawText: "ID Validated successfully.",
      }
    };
  } catch (error) {
    console.error("OCR Validation failed:", error);
    return { success: false, error: "Failed to validate document due to an internal error." };
  }
}
