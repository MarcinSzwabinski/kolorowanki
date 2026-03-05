import { NextResponse } from "next/server";
import { generateColoringBookPDF } from "@/lib/pdf-generator";

export async function POST(req: Request) {
    try {
        const { images, title } = await req.json();
        // images: array of base64-encoded PNG strings
        // title: string

        if (!images || images.length === 0) {
            return NextResponse.json(
                { success: false, error: "Brak obrazów do złożenia w PDF." },
                { status: 400 }
            );
        }

        console.log(`[PDF] Składam PDF: "${title}" z ${images.length} stronami`);

        // Konwertuj base64 na Buffer
        const imageBuffers: Buffer[] = images.map((img: string) => {
            // Usuń prefix data:image/png;base64, jeśli istnieje
            const base64Data = img.replace(/^data:image\/\w+;base64,/, "");
            return Buffer.from(base64Data, "base64");
        });

        // Użyj pierwszego obrazu jako okładki
        const cover = imageBuffers[0];
        const pages = imageBuffers;

        const pdfBuffer = await generateColoringBookPDF(pages, cover, title);

        console.log(`[PDF] Gotowe! Rozmiar PDF: ${(pdfBuffer.length / 1024 / 1024).toFixed(2)} MB`);

        return new NextResponse(new Uint8Array(pdfBuffer), {
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="${encodeURIComponent(title || "kolorowanka")}.pdf"`,
            },
        });
    } catch (error: any) {
        console.error("[PDF] Błąd:", error.message);
        return NextResponse.json(
            { success: false, error: "Nie udało się wygenerować PDF." },
            { status: 500 }
        );
    }
}
