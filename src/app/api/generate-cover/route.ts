import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { createBookCover } from "@/lib/image-processor";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const IMAGE_MODEL_FALLBACKS = [
    "gemini-2.5-flash-image",
    "gemini-3.1-flash-image-preview",
    "gemini-2.0-flash-exp",
];

async function generateColoredVersion(imageBase64: string): Promise<Buffer> {
    let lastError: any = null;

    for (const modelName of IMAGE_MODEL_FALLBACKS) {
        try {
            console.log(`[Cover] Próbuję kolorowanie modelem: ${modelName}`);

            const prompt = `Take this black and white line art illustration and color it in a beautiful, professional way. 
Use a style that mimics traditional colored pencils:
- Rich, vibrant but natural colors
- Visible pencil texture and paper grain  
- Dense hatching and cross-hatching technique
- Keep the original black outlines clearly visible
- No digital perfect gradients - make it look hand-colored
- Warm, inviting color palette suitable for a coloring book cover`;

            const response = await ai.models.generateContent({
                model: modelName,
                contents: [
                    {
                        role: "user",
                        parts: [
                            { text: prompt },
                            {
                                inlineData: {
                                    mimeType: "image/png",
                                    data: imageBase64,
                                },
                            },
                        ],
                    },
                ],
                config: {
                    responseModalities: ["Image", "Text"],
                },
            });

            const parts = response.candidates?.[0]?.content?.parts || [];

            for (const part of parts) {
                if ((part as any).inlineData?.data) {
                    console.log(`[Cover] Kolorowanie sukces z: ${modelName}`);
                    return Buffer.from((part as any).inlineData.data, "base64");
                }
            }

            throw new Error("Model nie zwrócił obrazu");
        } catch (error: any) {
            console.warn(`[Cover] Model ${modelName} nie zadziałał:`, error.message?.substring(0, 120));
            lastError = error;
        }
    }

    throw lastError || new Error("Żaden model nie może pokolorować obrazu.");
}

export async function POST(req: Request) {
    try {
        const { imageBase64, title } = await req.json();

        if (!imageBase64 || !title) {
            return NextResponse.json({ error: "Brak obrazu lub tytułu" }, { status: 400 });
        }

        console.log(`[Cover] Generuję okładkę dla: "${title}"`);

        const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
        const lineartBuffer = Buffer.from(cleanBase64, "base64");

        // Wygeneruj kolorową wersję przez AI
        let coloredBuffer: Buffer;
        try {
            coloredBuffer = await generateColoredVersion(cleanBase64);
        } catch (colorError: any) {
            console.warn("[Cover] Nie udało się pokolorować AI, używam oryginału z kolorowym tint:", colorError.message);
            const sharp = (await import("sharp")).default;
            coloredBuffer = await sharp(lineartBuffer)
                .tint({ r: 180, g: 130, b: 200 })
                .png()
                .toBuffer();
        }

        // Stwórz okładkę (bez tekstu — tekst dodawany po stronie klienta)
        const coverBuffer = await createBookCover(lineartBuffer, coloredBuffer);

        console.log(`[Cover] Gotowe! Rozmiar: ${(coverBuffer.length / 1024 / 1024).toFixed(2)} MB`);

        return new Response(new Uint8Array(coverBuffer), {
            headers: {
                "Content-Type": "image/png",
            },
        });
    } catch (error: any) {
        console.error("[Cover] Błąd:", error.message);
        return NextResponse.json(
            { error: error.message || "Nie udało się wygenerować okładki." },
            { status: 500 }
        );
    }
}
