import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { processToLineArt } from "@/lib/image-processor";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Nano Banana – modele obrazkowe dostępne w ramach Gemini Ultra
const IMAGE_MODEL_FALLBACKS = [
    "nano-banana-pro-preview",
    "gemini-2.5-flash-image",
    "gemini-3.1-flash-image-preview",
    "gemini-3-pro-image-preview",
];

export async function POST(req: Request) {
    try {
        const { prompt, style } = await req.json();

        const finalPrompt = `Professional coloring book page illustration. 
STYLE: Clean vector-like line art with varying line weights (thick outlines, thin details). 
COLORS: ONLY pure black lines (#000000) on pure white background (#FFFFFF). 
ABSOLUTELY NO: shading, gradients, grey tones, halftones, crosshatching fills, colors, text, watermarks, signatures.
COMPOSITION: Single centered illustration filling 80% of the page, with clear distinct areas meant to be colored in.
LINES: Smooth, confident, professional-quality outlines. All shapes must be fully closed for easy coloring.
DETAIL LEVEL: ${style === 'Minimalistyczny' ? 'Simple, bold outlines with large open areas' : style === 'Komiksowy' ? 'Comic/cartoon style with exaggerated proportions and bold outlines' : 'Intricate details with many small areas to color, decorative patterns and textures'}.
SUBJECT: ${prompt}`;

        let imageBase64: string | null = null;
        let lastError: any = null;

        for (const modelName of IMAGE_MODEL_FALLBACKS) {
            try {
                console.log(`[Image] Próbuję model: ${modelName}`);
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent(finalPrompt);
                const response = await result.response;

                // Szukamy danych obrazu w odpowiedzi
                const parts = response.candidates?.[0]?.content?.parts || [];
                const imagePart = parts.find((p: any) => p.inlineData);

                if (imagePart?.inlineData?.data) {
                    imageBase64 = imagePart.inlineData.data;
                    console.log(`[Image] Sukces z modelem: ${modelName}`);
                    break;
                } else {
                    console.warn(`[Image] Model ${modelName} nie zwrócił obrazu.`);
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

        // Przetwarzanie na line-art (Sharp)
        const processedBuffer = await processToLineArt(imageBuffer);

        return new NextResponse(new Uint8Array(processedBuffer), {
            headers: {
                "Content-Type": "image/png",
            },
        });
    } catch (error: any) {
        console.error("[Image] Błąd końcowy:", error.message);

        let userMessage = "Nie udało się wygenerować obrazu.";
        if (error.message?.includes("429") || error.message?.includes("RESOURCE_EXHAUSTED")) {
            userMessage = "Przekroczono limit zapytań API dla obrazów. Poczekaj minutę i spróbuj ponownie.";
        }

        return NextResponse.json({
            success: false,
            error: userMessage
        }, { status: 500 });
    }
}
