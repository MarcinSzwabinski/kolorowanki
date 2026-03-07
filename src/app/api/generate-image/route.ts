import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { processToLineArt } from "@/lib/image-processor";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Modele obrazkowe
const IMAGE_MODEL_FALLBACKS = [
    "nano-banana-pro-preview",
    "gemini-2.5-flash-image",
    "gemini-3.1-flash-image-preview",
    "gemini-3-pro-image-preview",
];

export async function POST(req: Request) {
    try {
        const { prompt, style } = await req.json();

        // Struktura promptu zainspirowana OpenArt (Nano Banana 2 / Gemini 3.1 Flash)
        // Zaktualizowano o rygorystyczne wytyczne dot. braku czarnych wypełnień i cieni
        const finalPrompt = `[Subject]: A professional coloring book illustration of ${prompt}.
[Action]: The subject is clearly depicted in a centered, well-balanced pose, optimized for a coloring page.
[Environment]: A clean, simplified background or minimal setting that complements the subject without overcomplicating the scene.
[Cinematography]: Centered composition, full-body or meaningful close-up view, vertical 8.5x11 framing with consistent margins.
[Lighting/Style]: ${style ? style : 'Professional coloring book aesthetic'}; high contrast, thick and clean black outlines, ABSOLUTELY NO solid black filled areas, NO shading, NO grayscale, NO gradients, NO cross-hatching, NO shadows.
[Technical]: Vector-style line art, smooth and crisp strokes, pure white background (#FFFFFF) ONLY. All internal areas must be empty (pure white) and ready for coloring. Flat 2D illustration. 3:4 aspect ratio (portrait).`;

        let imageBase64: string | null = null;
        let lastError: any = null;

        for (const modelName of IMAGE_MODEL_FALLBACKS) {
            try {
                console.log(`[Image] Próbuje model: ${modelName} z nową strukturą promptu (no-black-fills)`);
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent(finalPrompt);
                const response = await result.response;

                const parts = response.candidates?.[0]?.content?.parts || [];
                const imagePart = parts.find((p: any) => p.inlineData);

                if (imagePart?.inlineData?.data) {
                    imageBase64 = imagePart.inlineData.data;
                    console.log(`[Image] Sukces z modelem: ${modelName}`);
                    break;
                }
            } catch (error: any) {
                console.warn(`[Image] Model ${modelName} nie zadziałał:`, error.message?.substring(0, 120));
                lastError = error;
            }
        }

        if (!imageBase64) {
            throw lastError || new Error("Żaden model nie wygenerował obrazu.");
        }

        const imageBuffer = Buffer.from(imageBase64, "base64");

        // Przetwarzanie i Upscaling do ~2K (Sharp)
        const processedBuffer = await processToLineArt(imageBuffer);

        return new NextResponse(new Uint8Array(processedBuffer), {
            headers: {
                "Content-Type": "image/png",
            },
        });
    } catch (error: any) {
        console.error("[Image] Błąd:", error.message);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
