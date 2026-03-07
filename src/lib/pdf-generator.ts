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
    const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const PAGE_WIDTH = 621; // 8.625 cali
    const PAGE_HEIGHT = 810; // 11.25 cali
    const SAFE_MARGIN = 27; // ~0.375 cala

    // Usuwamy polskie znaki dla StandardFonts (WinAnsi nie obsługuje ł, ń itp.)
    const safeTitle = removeDiacritics(title);

    // 1. OKŁADKA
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
    thanksPage.drawText("Coloring book created by Bartlomiej Zubkowski", {
        x: SAFE_MARGIN + 20,
        y: PAGE_HEIGHT - 160,
        size: 14,
        font: font,
        color: rgb(0.3, 0.3, 0.3),
    });

    // 3. STRONY KOLOROWANEK (z pustymi stronami)
    for (const imgBuffer of images) {
        const img = await embedImage(pdfDoc, imgBuffer);
        const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

        page.drawImage(img, {
            x: SAFE_MARGIN,
            y: SAFE_MARGIN,
            width: PAGE_WIDTH - (SAFE_MARGIN * 2),
            height: PAGE_HEIGHT - (SAFE_MARGIN * 2),
        });

        // Pusta strona "lewa"
        pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    }

    // 4. STRONA Z PODZIĘKOWANIAMI (Na samym końcu)
    const lastPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

    const textX = SAFE_MARGIN + 40;
    let currentY = PAGE_HEIGHT - 100;

    lastPage.drawText("Thank you for being here!", {
        x: textX,
        y: currentY,
        size: 24,
        font: fontBold,
    });
    currentY -= 60;

    // Tekst podziękowania (bez polskich znaków dla bezpieczeństwa biblioteki pdf-lib)
    const mainText = `My name is Bartlomiej Zubkowski, I come from Poland, and creating coloring books is my absolute passion. I am honored and deeply grateful that you decided to purchase my book. I poured my heart into it, and I truly hope that coloring these pages brings you as much joy as creating them brought me!`;

    const wrappedMain = wrapText(mainText, 50);
    for (const line of wrappedMain) {
        lastPage.drawText(line, { x: textX, y: currentY, size: 12, font: font });
        currentY -= 18;
    }
    currentY -= 40;

    lastPage.drawText("Do you have an idea for the next coloring book?", {
        x: textX,
        y: currentY,
        size: 16,
        font: fontBold,
    });
    currentY -= 30;

    const subText = `If you have a specific theme, a dream style, or a vision you'd love to see in my next coloring book - please let me know! I would love to hear your ideas.`;
    const wrappedSub = wrapText(subText, 55);
    for (const line of wrappedSub) {
        lastPage.drawText(line, { x: textX, y: currentY, size: 11, font: font });
        currentY -= 16;
    }
    currentY -= 40;

    lastPage.drawText("Write to me at: bartlomiej.zubkowski@gmail.com", {
        x: textX,
        y: currentY,
        size: 12,
        font: fontBold,
        color: rgb(0.1, 0.4, 0.7),
    });
    currentY -= 40;

    lastPage.drawText("Thank you once again, and happy coloring!", {
        x: textX,
        y: currentY,
        size: 12,
        font: fontItalic,
    });
    currentY -= 30;

    lastPage.drawText("Bartlomiej Zubkowski", {
        x: textX,
        y: currentY,
        size: 14,
        font: fontBold,
    });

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

function wrapText(text: string, maxChars: number): string[] {
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
        if ((currentLine + word).length > maxChars) {
            lines.push(currentLine.trim());
            currentLine = word + ' ';
        } else {
            currentLine += word + ' ';
        }
    }
    lines.push(currentLine.trim());
    return lines;
}
