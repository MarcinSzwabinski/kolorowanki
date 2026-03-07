import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

/**
 * Generuje finalny dokument PDF kolorowanki zoptymalizowany pod Amazon KDP.
 * Format: 8.5 x 11 cali ze spadem (8.625 x 11.25 cali).
 */
export async function generateColoringBookPDF(
    images: Buffer[],
    cover: Buffer,
    title: string
): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Rozmiar strony ze spadem (Bleed): 8.625 x 11.25 cali
    // 8.625 * 72 = 621 pt
    // 11.25 * 72 = 810 pt
    const PAGE_WIDTH = 621;
    const PAGE_HEIGHT = 810;

    // Bezpieczny obszar (Safe zone) dla 8.5x11:
    // Marginesy: 0.375 cala (wewnętrzny) i 0.25 (zewnętrzne)
    const SAFE_MARGIN = 27; // ~0.375 cala

    const safeTitle = removeDiacritics(title);

    // 1. OKŁADKA (jeśli dołączona w PDF, choć KDP woli osobny plik okładki)
    const coverImage = await embedImage(pdfDoc, cover);
    const coverPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    coverPage.drawImage(coverImage, {
        x: 0,
        y: 0,
        width: PAGE_WIDTH,
        height: PAGE_HEIGHT,
    });

    // 2. STRONA TYTUŁOWA
    const thanksPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    thanksPage.drawText(safeTitle, {
        x: SAFE_MARGIN + 20,
        y: PAGE_HEIGHT - 120,
        size: 32,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
    });
    thanksPage.drawText("Kolorowanka stworzona przez ColoringBook.ai", {
        x: SAFE_MARGIN + 20,
        y: PAGE_HEIGHT - 160,
        size: 14,
        font: font,
        color: rgb(0.3, 0.3, 0.3),
    });

    thanksPage.drawText("Bartlomiej Zubkowski", {
        x: PAGE_WIDTH / 2 - 60,
        y: 100,
        size: 12,
        font: font,
        color: rgb(0.5, 0.5, 0.5),
    });

    // 3. STRONY KOLOROWANEK
    for (const imgBuffer of images) {
        const img = await embedImage(pdfDoc, imgBuffer);
        const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

        // Rysowanie obrazu wypełniającego stronę z lekkim marginesem bezpieczeństwa
        // Amazon KDP wymaga aby istotne elementy były min. 0.375" od krawędzi (bez bleed)
        // My używamy bleed, więc obraz może dotykać krawędzi, ale bezpiecznie zostawiamy margines linii.
        page.drawImage(img, {
            x: SAFE_MARGIN,
            y: SAFE_MARGIN,
            width: PAGE_WIDTH - (SAFE_MARGIN * 2),
            height: PAGE_HEIGHT - (SAFE_MARGIN * 2),
        });

        // Pusta strona po każdym rysunku (KDP "Left-Hand Pages")
        pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    }

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
}

async function embedImage(pdfDoc: PDFDocument, buffer: Buffer) {
    if (buffer[0] === 0x89 && buffer[1] === 0x50) {
        return await pdfDoc.embedPng(buffer);
    } else {
        return await pdfDoc.embedJpg(buffer);
    }
}

function removeDiacritics(str: string): string {
    const map: { [key: string]: string } = {
        'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n',
        'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z',
        'Ą': 'A', 'Ć': 'C', 'Ę': 'E', 'Ł': 'L', 'Ń': 'N',
        'Ó': 'O', 'Ś': 'S', 'Ź': 'Z', 'Ż': 'Z',
    };
    return str.replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (char) => map[char] || char);
}
