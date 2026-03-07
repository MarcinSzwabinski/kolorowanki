import sharp from "sharp";

/**
 * Przetwarza obraz wygenerowany przez AI na czysty line-art o wysokiej rozdzielczości (Upscaling 2K).
 */
export async function processToLineArt(inputBuffer: Buffer): Promise<Buffer> {
    const targetWidth = 2048;

    return await sharp(inputBuffer)
        .resize(targetWidth, null, {
            kernel: sharp.kernel.lanczos3,
            withoutEnlargement: false
        })
        .grayscale()
        .linear(1.8, -0.3)
        .sharpen({ sigma: 1.5, m1: 0.5, m2: 20 })
        .threshold(180)
        .png({ quality: 100, compressionLevel: 9 })
        .toBuffer();
}

/**
 * Renderuje tekst na przezroczystym tle za pomocą Sharp's Pango text API.
 * To NIE jest SVG — używa libvips/Pango bezpośrednio, co ma własną rozpoznawalność fontów.
 */
async function renderText(
    text: string,
    width: number,
    height: number,
    fontSize: number,
    color: string,
    isBold: boolean = true
): Promise<Buffer> {
    const weight = isBold ? "bold" : "normal";
    const pangoMarkup = `<span foreground="${color}" font_weight="${weight}" font_size="${Math.round(fontSize * 1024)}">${escapeXml(text)}</span>`;

    try {
        const textBuffer = await (sharp as any)({
            text: {
                text: pangoMarkup,
                width: width,
                height: height,
                align: "centre",
                rgba: true,
                font: "sans",
                dpi: 300,
            }
        }).png().toBuffer();

        // Resize to exact target dimensions (Pango may output different size)
        return await sharp(textBuffer)
            .resize(width, height, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .png()
            .toBuffer();
    } catch (err) {
        console.error("[Cover] Pango text rendering failed, using fallback:", err);
        // Fallback: return transparent buffer (text won't show but won't crash)
        return await sharp({
            create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
        }).png().toBuffer();
    }
}

function escapeXml(str: string): string {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

/**
 * Tworzy profesjonalną okładkę kolorowanki.
 * Wymiar: 2550 x 3300 px (8.5" x 11" @ 300 DPI)
 */
export async function createBookCover(
    lineartBuffer: Buffer,
    coloredBuffer: Buffer,
    title: string,
    author: string = "Bartlomiej Zubkowski"
): Promise<Buffer> {
    const COVER_WIDTH = 2550;
    const COVER_HEIGHT = 3300;
    const HALF_WIDTH = Math.floor(COVER_WIDTH / 2);

    const TITLE_BANNER_HEIGHT = 450;
    const BOTTOM_BANNER_HEIGHT = 250;
    const IMAGE_HEIGHT = COVER_HEIGHT - TITLE_BANNER_HEIGHT - BOTTOM_BANNER_HEIGHT;

    // --- Przygotuj połówki obrazu ---
    const fullLineArt = await sharp(lineartBuffer)
        .resize(COVER_WIDTH, IMAGE_HEIGHT, { fit: "cover" })
        .grayscale()
        .linear(1.3, -0.1)
        .png()
        .toBuffer();

    const fullColored = await sharp(coloredBuffer)
        .resize(COVER_WIDTH, IMAGE_HEIGHT, { fit: "cover" })
        .png()
        .toBuffer();

    const leftHalf = await sharp(fullLineArt)
        .extract({ left: 0, top: 0, width: HALF_WIDTH, height: IMAGE_HEIGHT })
        .toBuffer();

    const rightHalf = await sharp(fullColored)
        .extract({ left: HALF_WIDTH, top: 0, width: HALF_WIDTH, height: IMAGE_HEIGHT })
        .toBuffer();

    // --- Czarny baner tytułowy ---
    const titleBanner = await sharp({
        create: { width: COVER_WIDTH, height: TITLE_BANNER_HEIGHT, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 255 } },
    }).png().toBuffer();

    // --- Renderuj tytuł (Pango) ---
    const safeTitle = removeDiacritics(title).toUpperCase();
    const titleFontSize = safeTitle.length > 35 ? 48 : safeTitle.length > 25 ? 60 : safeTitle.length > 15 ? 80 : 100;
    const titleText = await renderText(safeTitle, COVER_WIDTH, TITLE_BANNER_HEIGHT, titleFontSize, "white", true);

    // --- Dolny baner ---
    const bottomBanner = await sharp({
        create: { width: COVER_WIDTH, height: BOTTOM_BANNER_HEIGHT, channels: 4, background: { r: 252, g: 250, b: 248, alpha: 255 } },
    }).png().toBuffer();

    // --- Renderuj podpis autora (Pango) ---
    const safeAuthor = removeDiacritics(author);
    const authorText = await renderText(safeAuthor, COVER_WIDTH, BOTTOM_BANNER_HEIGHT, 32, "#333333", false);

    // --- Separator (biała linia pionowa) ---
    const separator = await sharp({
        create: { width: 6, height: IMAGE_HEIGHT, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 220 } },
    }).png().toBuffer();

    // --- Białe tło ---
    const background = await sharp({
        create: { width: COVER_WIDTH, height: COVER_HEIGHT, channels: 3, background: { r: 255, g: 255, b: 255 } },
    }).png().toBuffer();

    // --- Złóż wszystko ---
    return await sharp(background)
        .composite([
            { input: titleBanner, left: 0, top: 0 },
            { input: titleText, left: 0, top: 0 },
            { input: leftHalf, left: 0, top: TITLE_BANNER_HEIGHT },
            { input: rightHalf, left: HALF_WIDTH, top: TITLE_BANNER_HEIGHT },
            { input: separator, left: HALF_WIDTH - 3, top: TITLE_BANNER_HEIGHT },
            { input: bottomBanner, left: 0, top: TITLE_BANNER_HEIGHT + IMAGE_HEIGHT },
            { input: authorText, left: 0, top: TITLE_BANNER_HEIGHT + IMAGE_HEIGHT },
        ])
        .png({ quality: 100 })
        .toBuffer();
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
