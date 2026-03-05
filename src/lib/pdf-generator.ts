import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

/**
 * Generuje finalny dokument PDF kolorowanki.
 * Przeplata strony obrazami oraz pustymi arkuszami dla wygody kolorowania.
 */
export async function generateColoringBookPDF(
    images: Buffer[],
    cover: Buffer,
    title: string
): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Tytuł bez polskich znaków (WinAnsi nie obsługuje)
    const safeTitle = removeDiacritics(title);

    // Dodajemy okładkę (pierwsza strona)
    const coverImage = await embedImage(pdfDoc, cover);
    const coverPage = pdfDoc.addPage([612, 792]); // Standard 8.5 x 11 cali
    coverPage.drawImage(coverImage, {
        x: 0,
        y: 0,
        width: 612,
        height: 792,
    });

    // Dodajemy stronę tytułową
    const thanksPage = pdfDoc.addPage([612, 792]);
    thanksPage.drawText(safeTitle, {
        x: 50,
        y: 700,
        size: 28,
        font: fontBold,
        color: rgb(0.2, 0.2, 0.2),
    });
    thanksPage.drawText("Kolorowanka stworzona przez ColoringBook.ai", {
        x: 50,
        y: 660,
        size: 12,
        font: font,
        color: rgb(0.5, 0.5, 0.5),
    });
    thanksPage.drawText("Dziekujemy za zakup! Mamy nadzieje, ze przyniesie Ci radosc.", {
        x: 50,
        y: 630,
        size: 11,
        font: font,
        color: rgb(0.4, 0.4, 0.4),
    });

    // Dodajemy strony kolorowanek (przeplatane pustymi)
    for (const imgBuffer of images) {
        const img = await embedImage(pdfDoc, imgBuffer);
        const page = pdfDoc.addPage([612, 792]);

        // Rysowanie obrazu z zachowaniem marginesów
        page.drawImage(img, {
            x: 30,
            y: 30,
            width: 552,
            height: 732,
        });

        // Pusta strona po każdym rysunku (zapobieganie przebijaniu pisaków)
        pdfDoc.addPage([612, 792]);
    }

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
}

/**
 * Embeds an image (PNG or JPEG) into the PDF document.
 */
async function embedImage(pdfDoc: PDFDocument, buffer: Buffer) {
    // Sprawdź czy to PNG (nagłówek: 89 50 4E 47) czy JPEG (nagłówek: FF D8 FF)
    if (buffer[0] === 0x89 && buffer[1] === 0x50) {
        return await pdfDoc.embedPng(buffer);
    } else {
        return await pdfDoc.embedJpg(buffer);
    }
}

/**
 * Zamienia polskie znaki diakrytyczne na ich odpowiedniki ASCII.
 */
function removeDiacritics(str: string): string {
    const map: { [key: string]: string } = {
        'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n',
        'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z',
        'Ą': 'A', 'Ć': 'C', 'Ę': 'E', 'Ł': 'L', 'Ń': 'N',
        'Ó': 'O', 'Ś': 'S', 'Ź': 'Z', 'Ż': 'Z',
    };
    return str.replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (char) => map[char] || char);
}
