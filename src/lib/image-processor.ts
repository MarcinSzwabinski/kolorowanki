import sharp from "sharp";

/**
 * Przetwarza obraz wygenerowany przez AI na czysty line-art o wysokiej rozdzielczości (Upscaling 2K).
 * Zwiększa kontrast, usuwa szarości, konwertuje na czarno-białe i skaluje do ~2048px.
 */
export async function processToLineArt(inputBuffer: Buffer): Promise<Buffer> {
    const metadata = await sharp(inputBuffer).metadata();
    const targetWidth = 2048; // Standard 2K upscaling

    // Jeśli obraz jest mniejszy niż 2K, powiększamy go z wyostrzaniem
    return await sharp(inputBuffer)
        .resize(targetWidth, null, {
            kernel: sharp.kernel.lanczos3, // Wysokiej jakości filtr skalowania
            withoutEnlargement: false
        })
        .grayscale()
        .linear(1.8, -0.3) // Jeszcze silniejszy kontrast dla 2K
        .sharpen({ sigma: 1.5, m1: 0.5, m2: 20 }) // Wyostrzenie linii po skalowaniu
        .threshold(180)
        .png({ quality: 100, compressionLevel: 9 })
        .toBuffer();
}

/**
 * Tworzy profesjonalną okładkę kolorowanki w stylu Bartka.
 * Wymiar: 2550 x 3300 px (8.5" x 11" @ 300 DPI)
 */
export async function createBookCover(
    lineartBuffer: Buffer,
    coloredBuffer: Buffer,
    title: string,
    author: string = "Bartłomiej Żubkowski"
): Promise<Buffer> {
    const COVER_WIDTH = 2550;
    const COVER_HEIGHT = 3300;
    const HALF_WIDTH = Math.floor(COVER_WIDTH / 2);

    const TITLE_BANNER_HEIGHT = 320;
    const BOTTOM_BANNER_HEIGHT = 200;
    const IMAGE_HEIGHT = COVER_HEIGHT - TITLE_BANNER_HEIGHT - BOTTOM_BANNER_HEIGHT;

    // Przygotuj lewą połówkę (lineart - skalowany do 1.5K dla okładki)
    const leftHalf = await sharp(lineartBuffer)
        .resize(HALF_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: "right" })
        .grayscale()
        .linear(1.3, -0.1)
        .sharpen()
        .png()
        .toBuffer();

    // Przygotuj prawą połówkę (kolorowa)
    const rightHalf = await sharp(coloredBuffer)
        .resize(HALF_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: "left" })
        .sharpen()
        .png()
        .toBuffer();

    const safeTitle = title
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .toUpperCase();
    const safeAuthor = author
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const titleLen = safeTitle.length;
    const titleFontSize = titleLen > 40 ? 70 : titleLen > 30 ? 85 : titleLen > 20 ? 105 : 130;

    const words = safeTitle.split(" ");
    let titleLines: string[] = [];
    if (words.length <= 3) {
        titleLines = [safeTitle];
    } else {
        const mid = Math.ceil(words.length / 2);
        titleLines = [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
    }

    const lineHeight = titleFontSize * 1.2;
    const totalTitleHeight = titleLines.length * lineHeight;
    const titleStartY = (TITLE_BANNER_HEIGHT - totalTitleHeight) / 2 + titleFontSize * 0.8;

    const titleTexts = titleLines.map((line, i) =>
        `<text 
            x="${COVER_WIDTH / 2}" 
            y="${titleStartY + i * lineHeight}" 
            text-anchor="middle" 
            font-family="'Arial Black', 'Impact', sans-serif" 
            font-weight="900" 
            font-size="${titleFontSize}" 
            fill="white"
            letter-spacing="4"
        >${line}</text>`
    ).join("\n");

    const svgOverlay = Buffer.from(`
        <svg width="${COVER_WIDTH}" height="${COVER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
            <rect x="80" y="${(TITLE_BANNER_HEIGHT - totalTitleHeight - 60) / 2}" 
                  width="${COVER_WIDTH - 160}" height="${totalTitleHeight + 60}" 
                  rx="8" fill="black"/>
            ${titleTexts}
            <line x1="${HALF_WIDTH}" y1="${TITLE_BANNER_HEIGHT}" x2="${HALF_WIDTH}" y2="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT}" 
                  stroke="white" stroke-width="4"/>
            <rect x="0" y="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT}" width="${COVER_WIDTH}" height="${BOTTOM_BANNER_HEIGHT}" fill="#f5f0eb"/>
            <text 
                x="${COVER_WIDTH / 2}" 
                y="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT + BOTTOM_BANNER_HEIGHT / 2 + 12}" 
                text-anchor="middle" 
                dominant-baseline="middle"
                font-family="'Georgia', serif" 
                font-weight="400" 
                font-style="italic"
                font-size="44" 
                fill="#444"
                letter-spacing="3"
            >${safeAuthor}</text>
        </svg>
    `);

    const background = await sharp({
        create: {
            width: COVER_WIDTH,
            height: COVER_HEIGHT,
            channels: 3,
            background: { r: 245, g: 240, b: 235 },
        },
    })
        .png()
        .toBuffer();

    return await sharp(background)
        .composite([
            { input: leftHalf, left: 0, top: TITLE_BANNER_HEIGHT },
            { input: rightHalf, left: HALF_WIDTH, top: TITLE_BANNER_HEIGHT },
            { input: svgOverlay, left: 0, top: 0 },
        ])
        .png({ quality: 100 })
        .toBuffer();
}
