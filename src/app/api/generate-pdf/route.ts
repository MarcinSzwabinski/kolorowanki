import { NextResponse } from "next/server";
import { generateColoringBookPDF } from "@/lib/pdf-generator";

// Increase body size limit for this route (30+ base64 images)
export const maxDuration = 60;

export async function POST(req: Request) {
    try {
        const { images, title } = await req.json();

        if (!images || images.length === 0) {
            return NextResponse.json(
                { success: false, error: "Brak obrazów do złożenia w PDF." },
                { status: 400 }
            );
        }

        console.log(`[PDF] Składam PDF: "${title}" z ${images.length} stronami`);

        // Konwertuj base64 na Buffer
        const imageBuffers: Buffer[] = images.map((img: string) => {
            const base64Data = img.replace(/^data:image\/\w+;base64,/, "");
            return Buffer.from(base64Data, "base64");
        });

        // Okładka jest generowana osobno (Krok 4 - okładka "przed i po").
        // PDF zawiera tylko strony kolorowanek (bez duplikowania okładki).
        const pdfBuffer = await generateColoringBookPDF(imageBuffers, title);

        console.log(`[PDF] Gotowe! Rozmiar PDF: ${(pdfBuffer.length / 1024 / 1024).toFixed(2)} MB`);

        // Nowe nazewnictwo: [Tytuł] - Bartłomiej Żubkowski.pdf
        const fileName = `${title || "kolorowanka"} - Bartlomiej Zubkowski.pdf`;

        return new NextResponse(new Uint8Array(pdfBuffer), {
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
            },
        });
    } catch (error: any) {
        console.error("[PDF] Błąd:", error.message);
        return NextResponse.json(
            { success: false, error: `Nie udało się wygenerować PDF: ${error.message}` },
            { status: 500 }
        );
    }
}
