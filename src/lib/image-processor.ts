import sharp from "sharp";

/**
 * Przetwarza obraz wygenerowany przez AI na czysty line-art.
 * Zwiększa kontrast, usuwa szarości i konwertuje na czarno-białe.
 */
export async function processToLineArt(inputBuffer: Buffer): Promise<Buffer> {
    return await sharp(inputBuffer)
        .grayscale() // Konwersja na odcienie szarości
        .linear(1.5, -0.2) // Zwiększenie kontrastu
        .threshold(180) // Próg binarny (wszystko poniżej 180 -> czarne, powyżej -> białe)
        .png()
        .toBuffer();
}

/**
 * Tworzy okładkę typu "pół-kolor/pół-szkic".
 */
export async function createPremiumCover(baseImage: Buffer): Promise<Buffer> {
    const metadata = await sharp(baseImage).metadata();
    const width = metadata.width || 1000;
    const height = metadata.height || 1000;

    // Lewa strona: Kolor (oryginał)
    // Prawa strona: Line-art
    const lineArt = await processToLineArt(baseImage);

    return await sharp(baseImage)
        .composite([
            {
                input: await sharp(lineArt)
                    .extract({ left: Math.floor(width / 2), top: 0, width: Math.floor(width / 2), height })
                    .toBuffer(),
                left: Math.floor(width / 2),
                top: 0,
            },
        ])
        .png()
        .toBuffer();
}
