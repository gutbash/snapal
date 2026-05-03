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
          description: "If isValidId is false, provide a brief, polite explanation of why the document was rejected (e.g., 'The image appears to be a picture of a pet rather than an official ID.', 'The ID is too blurry to read.')."
        }
      },
      required: ["isValidId", "reason"]
    };

    const prompt = "Analyze the provided image. Determine if it is a valid government-issued ID.";
    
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
    const parsed = JSON.parse(jsonStr);

    if (!parsed.isValidId) {
      return { success: false, error: parsed.reason };
    }

    return {
      success: true,
      isValidId: true,
      data: {
        rawText: "ID Validated successfully.",
      }
    };
  } catch (error) {
    console.error("OCR Validation failed:", error);
    return { success: false, error: "Failed to validate document due to an internal error." };
  }
}
