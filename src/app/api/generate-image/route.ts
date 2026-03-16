import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { processToLineArt } from "@/lib/image-processor";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Modele obrazkowe — aktualna lista (marzec 2026)
// nano-banana-pro-preview = Gemini 3 Pro Image (Nano Banana Pro) — najlepsza jakość
// gemini-2.5-flash-image = Nano Banana — szybki, stabilny
// gemini-3.1-flash-image-preview = Nano Banana 2 — 4K, nowy preview
const IMAGE_MODEL_FALLBACKS = [
    "nano-banana-pro-preview",
    "gemini-2.5-flash-image",
    "gemini-3.1-flash-image-preview",
];

export const maxDuration = 60;

export async function POST(req: Request) {
    try {
        const { prompt, style } = await req.json();

        // Struktura promptu zainspirowana OpenArt
        const finalPrompt = `[Subject]: A professional coloring book illustration of ${prompt}.
[Action]: The subject is clearly depicted in a centered, well-balanced pose, optimized for a coloring page.
[Environment]: A clean, simplified background or minimal setting that complements the subject without overcomplicating the scene.
[Cinematography]: Centered composition, full-body or meaningful close-up view, vertical 8.5x11 framing with consistent margins.
[Lighting/Style]: ${style ? style : 'Professional coloring book aesthetic'}; high contrast, thick and clean black outlines, ABSOLUTELY NO solid black filled areas, NO shading, NO grayscale, NO gradients, NO cross-hatching, NO shadows.
[Technical]: Vector-style line art, smooth and crisp strokes, pure white background (#FFFFFF) ONLY. All internal areas must be empty (pure white) and ready for coloring. Flat 2D illustration. 3:4 aspect ratio (portrait).`;

        let imageBase64: string | null = null;
        let lastError: any = null;
        let successModel: string | null = null;

        for (const modelName of IMAGE_MODEL_FALLBACKS) {
            try {
                console.log(`[Image] Próbuję model: ${modelName}`);
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent(finalPrompt);
                const response = await result.response;

                const parts = response.candidates?.[0]?.content?.parts || [];
                const imagePart = parts.find((p: any) => p.inlineData);

                if (imagePart?.inlineData?.data) {
                    imageBase64 = imagePart.inlineData.data;
                    successModel = modelName;
                    console.log(`[Image] Sukces z modelem: ${modelName}`);
                    break;
                } else {
                    console.warn(`[Image] Model ${modelName} nie zwrócił obrazu (brak inlineData)`);
                    lastError = new Error(`Model ${modelName} nie zwrócił obrazu w odpowiedzi.`);
                }
            } catch (error: any) {
                const msg = error.message?.substring(0, 200) || "Unknown error";
                console.warn(`[Image] Model ${modelName} nie zadziałał: ${msg}`);
                lastError = error;
            }
        }

        if (!imageBase64) {
            const errorMsg = lastError?.message || "Żaden model nie wygenerował obrazu.";
            console.error(`[Image] Wszystkie modele zawiodły. Ostatni błąd: ${errorMsg}`);
            return NextResponse.json(
                { success: false, error: `Generowanie obrazu nie powiodło się: ${errorMsg.substring(0, 300)}` },
                { status: 500 }
            );
        }

        const imageBuffer = Buffer.from(imageBase64, "base64");

        // Przetwarzanie i Upscaling do ~2K (Sharp)
        const processedBuffer = await processToLineArt(imageBuffer);

        console.log(`[Image] Obraz przetworzony (model: ${successModel}, rozmiar: ${(processedBuffer.length / 1024).toFixed(0)} KB)`);

        return new NextResponse(new Uint8Array(processedBuffer), {
            headers: {
                "Content-Type": "image/png",
            },
        });
    } catch (error: any) {
        console.error("[Image] Krytyczny błąd:", error.message);
        return NextResponse.json(
            { success: false, error: `Krytyczny błąd generowania: ${error.message}` },
            { status: 500 }
        );
    }
}
