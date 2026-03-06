import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { createBookCover } from "@/lib/image-processor";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Modele do generowania kolorowej wersji
const IMAGE_MODEL_FALLBACKS = [
    "nano-banana-pro-preview",
    "gemini-2.5-flash-preview-native-audio-dialog",
    "gemini-2.0-flash",
];

async function generateColoredVersion(imageBase64: string): Promise<Buffer> {
    let lastError: any = null;

    for (const modelName of IMAGE_MODEL_FALLBACKS) {
        try {
            console.log(`[Cover] Próbuję kolorowanie modelem: ${modelName}`);
            const model = genAI.getGenerativeModel({ model: modelName });

            const prompt = `Take this black and white line art illustration and color it in a beautiful, professional way. 
Use a style that mimics traditional colored pencils:
- Rich, vibrant but natural colors
- Visible pencil texture and paper grain  
- Dense hatching and cross-hatching technique
- Keep the original black outlines clearly visible
- No digital perfect gradients - make it look hand-colored
- Warm, inviting color palette suitable for a coloring book cover`;

            const result = await model.generateContent([
                prompt,
                {
                    inlineData: {
                        mimeType: "image/png",
                        data: imageBase64,
                    },
                },
            ]);

            const response = await result.response;
            const parts = response.candidates?.[0]?.content?.parts || [];

            for (const part of parts) {
                if (part.inlineData?.data) {
                    console.log(`[Cover] Kolorowanie sukces z: ${modelName}`);
                    return Buffer.from(part.inlineData.data, "base64");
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
        const { imageBase64, title, author } = await req.json();

        if (!imageBase64 || !title) {
            return NextResponse.json({ error: "Brak obrazu lub tytułu" }, { status: 400 });
        }

        console.log(`[Cover] Generuję okładkę dla: "${title}"`);

        // Wyciągnij surowy base64 (bez data:image/... prefix)
        const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
        const lineartBuffer = Buffer.from(cleanBase64, "base64");

        // Wygeneruj kolorową wersję przez AI
        let coloredBuffer: Buffer;
        try {
            coloredBuffer = await generateColoredVersion(cleanBase64);
        } catch (colorError: any) {
            console.warn("[Cover] Nie udało się pokolorować AI, używam oryginału z kolorowym tint:", colorError.message);
            // Fallback: użyj samego linearta z lekkim kolorem
            const sharp = (await import("sharp")).default;
            coloredBuffer = await sharp(lineartBuffer)
                .tint({ r: 180, g: 130, b: 200 })
                .png()
                .toBuffer();
        }

        // Stwórz okładkę
        const coverBuffer = await createBookCover(
            lineartBuffer,
            coloredBuffer,
            title,
            author || "Bartłomiej Żubkowski"
        );

        console.log(`[Cover] Gotowe! Rozmiar: ${(coverBuffer.length / 1024 / 1024).toFixed(2)} MB`);

        return new Response(new Uint8Array(coverBuffer), {
            headers: {
                "Content-Type": "image/png",
                "Content-Disposition": `attachment; filename="okladka-${encodeURIComponent(title)}.png"`,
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
