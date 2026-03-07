import sharp from "sharp";

/**
 * Przetwarza obraz wygenerowany przez AI na czysty line-art o wysokiej rozdzielczości (Upscaling 2K).
 * Zwiększa kontrast, usuwa szarości, konwertuje na czarno-białe i skaluje do ~2048px.
 */
export async function processToLineArt(inputBuffer: Buffer): Promise<Buffer> {
    const targetWidth = 2048; // Standard 2K upscaling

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

    const TITLE_BANNER_HEIGHT = 350; // Nieco większy baner dla League Spartan style
    const BOTTOM_BANNER_HEIGHT = 220;
    const IMAGE_HEIGHT = COVER_HEIGHT - TITLE_BANNER_HEIGHT - BOTTOM_BANNER_HEIGHT;

    // Kadrowanie centralne dla obu połówek, aby idealnie pasowały
    // Najpierw przygotowujemy pełny obraz w docelowym rozmiarze kadru
    const fullLineArt = await sharp(lineartBuffer)
        .resize(COVER_WIDTH, IMAGE_HEIGHT, { fit: "cover" })
        .grayscale()
        .linear(1.3, -0.1) // Miękki lineart dla okładki
        .png()
        .toBuffer();

    const fullColored = await sharp(coloredBuffer)
        .resize(COVER_WIDTH, IMAGE_HEIGHT, { fit: "cover" })
        .png()
        .toBuffer();

    // Wycinamy lewą połowę z lineartu
    const leftHalf = await sharp(fullLineArt)
        .extract({ left: 0, top: 0, width: HALF_WIDTH, height: IMAGE_HEIGHT })
        .toBuffer();

    // Wycinamy prawą połowę z kolorowego
    const rightHalf = await sharp(fullColored)
        .extract({ left: HALF_WIDTH, top: 0, width: HALF_WIDTH, height: IMAGE_HEIGHT })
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
    // Agresywniejsze rozmiary czcionek dla stylu League Spartan Black
    const titleFontSize = titleLen > 40 ? 80 : titleLen > 25 ? 100 : titleLen > 15 ? 130 : 160;

    const words = safeTitle.split(" ");
    let titleLines: string[] = [];
    if (words.length <= 2 || (titleLen < 20 && words.length <= 3)) {
        titleLines = [safeTitle];
    } else {
        const mid = Math.ceil(words.length / 2);
        titleLines = [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
    }

    const lineHeight = titleFontSize * 1.1;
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
            letter-spacing="5"
        >${line}</text>`
    ).join("\n");

    const svgOverlay = Buffer.from(`
        <svg width="${COVER_WIDTH}" height="${COVER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
            <!-- Pasek tytułowy (czarny prostokąt z teksturą - symulowany przez lekką opacity lub grad) -->
            <rect x="0" y="0" width="${COVER_WIDTH}" height="${TITLE_BANNER_HEIGHT}" fill="black"/>
            
            <!-- Tytuł -->
            ${titleTexts}
            
            <!-- Linia podziału -->
            <line x1="${HALF_WIDTH}" y1="${TITLE_BANNER_HEIGHT}" x2="${HALF_WIDTH}" y2="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT}" 
                  stroke="white" stroke-width="4" stroke-opacity="0.8"/>
            
            <!-- Stopka - biała/kremowa strona papieru -->
            <rect x="0" y="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT}" width="${COVER_WIDTH}" height="${BOTTOM_BANNER_HEIGHT}" fill="#fcfaf8"/>
            
            <!-- Podpis Bartłomiej Żubkowski -->
            <text 
                x="${COVER_WIDTH / 2}" 
                y="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT + BOTTOM_BANNER_HEIGHT / 2 + 10}" 
                text-anchor="middle" 
                dominant-baseline="middle"
                font-family="Georgia, 'Times New Roman', serif" 
                font-size="48" 
                fill="#333"
                letter-spacing="2"
            >${safeAuthor}</text>
            
            <!-- Subtitle/Bottom line style z wzoru Bartka -->
            <text 
                x="${COVER_WIDTH / 2}" 
                y="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT + BOTTOM_BANNER_HEIGHT - 40}" 
                text-anchor="middle" 
                font-family="Arial, sans-serif" 
                font-size="28" 
                fill="#777"
                letter-spacing="1"
            >A BOLD &amp; EASY COLORING BOOK</text>
        </svg>
    `);

    const background = await sharp({
        create: {
            width: COVER_WIDTH,
            height: COVER_HEIGHT,
            channels: 3,
            background: { r: 255, g: 255, b: 255 },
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
