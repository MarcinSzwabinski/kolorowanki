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
 * Tworzy okładkę kolorowanki BEZ TEKSTU (sam podział obrazu).
 * Tekst (tytuł + autor) jest dodawany po stronie klienta (Canvas API),
 * ponieważ Vercel serverless nie ma fontów systemowych.
 * 
 * Wymiar: 2550 x 3300 px (8.5" x 11" @ 300 DPI)
 */
export async function createBookCover(
    lineartBuffer: Buffer,
    coloredBuffer: Buffer,
): Promise<Buffer> {
    const COVER_WIDTH = 2550;
    const COVER_HEIGHT = 3300;
    const HALF_WIDTH = Math.floor(COVER_WIDTH / 2);

    // Obraz zajmuje całą stronę (tekst dodany po stronie klienta)
    const IMAGE_HEIGHT = COVER_HEIGHT;

    // Przygotuj połówki obrazu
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

    // Separator (biała linia)
    const separator = await sharp({
        create: { width: 6, height: IMAGE_HEIGHT, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 220 } },
    }).png().toBuffer();

    // Białe tło
    const background = await sharp({
        create: { width: COVER_WIDTH, height: COVER_HEIGHT, channels: 3, background: { r: 255, g: 255, b: 255 } },
    }).png().toBuffer();

    // Złóż bez tekstu
    return await sharp(background)
        .composite([
            { input: leftHalf, left: 0, top: 0 },
            { input: rightHalf, left: HALF_WIDTH, top: 0 },
            { input: separator, left: HALF_WIDTH - 3, top: 0 },
        ])
        .png({ quality: 100 })
        .toBuffer();
}
