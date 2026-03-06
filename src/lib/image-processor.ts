import sharp from "sharp";

/**
 * Przetwarza obraz wygenerowany przez AI na czysty line-art.
 */
export async function processToLineArt(inputBuffer: Buffer): Promise<Buffer> {
    return await sharp(inputBuffer)
        .grayscale()
        .linear(1.5, -0.2)
        .threshold(180)
        .png()
        .toBuffer();
}

/**
 * Tworzy profesjonalną okładkę kolorowanki.
 * Kompozycja "Przed i Po": lewa strona = lineart (B&W), prawa = pokolorowana AI.
 * Typografia: tytuł na górze (bold), autor na dole.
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
    const TITLE_HEIGHT = 450;
    const AUTHOR_HEIGHT = 300;
    const IMAGE_HEIGHT = COVER_HEIGHT - TITLE_HEIGHT - AUTHOR_HEIGHT;

    // Przygotuj lewą połówkę (lineart - czarno-biały)
    const leftHalf = await sharp(lineartBuffer)
        .resize(HALF_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: "right" })
        .grayscale()
        .linear(1.5, -0.2)
        .threshold(180)
        .png()
        .toBuffer();

    // Przygotuj prawą połówkę (kolorowa)
    const rightHalf = await sharp(coloredBuffer)
        .resize(HALF_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: "left" })
        .png()
        .toBuffer();

    // Escape title for SVG
    const safeTitle = title
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const safeAuthor = author
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    // Dynamiczny rozmiar czcionki tytułu
    const titleFontSize = safeTitle.length > 35 ? 90 : safeTitle.length > 25 ? 110 : safeTitle.length > 15 ? 130 : 150;

    // SVG nakładka z typografią (system fonts only - sharp nie ładuje Google Fonts)
    const svgOverlay = Buffer.from(`
        <svg width="${COVER_WIDTH}" height="${COVER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
            <!-- Tło tytułu -->
            <rect x="0" y="0" width="${COVER_WIDTH}" height="${TITLE_HEIGHT}" fill="white"/>
            
            <!-- Tytuł - wycentrowany na górze -->
            <text 
                x="${COVER_WIDTH / 2}" 
                y="${TITLE_HEIGHT / 2 + 15}" 
                text-anchor="middle" 
                dominant-baseline="middle"
                font-family="Arial Black, Impact, Helvetica, sans-serif" 
                font-weight="900" 
                font-size="${titleFontSize}" 
                fill="#1a1a2e"
                letter-spacing="3"
            >${safeTitle}</text>
            
            <!-- Linia separatora między połówkami -->
            <line x1="${HALF_WIDTH}" y1="${TITLE_HEIGHT}" x2="${HALF_WIDTH}" y2="${TITLE_HEIGHT + IMAGE_HEIGHT}" 
                  stroke="white" stroke-width="8"/>
            
            <!-- Etykieta LINEART (lewa strona) -->
            <rect x="${HALF_WIDTH - 220}" y="${TITLE_HEIGHT + IMAGE_HEIGHT - 70}" width="200" height="40" rx="20" fill="rgba(0,0,0,0.7)"/>
            <text x="${HALF_WIDTH - 120}" y="${TITLE_HEIGHT + IMAGE_HEIGHT - 43}" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="white" letter-spacing="4">LINEART</text>
            
            <!-- Etykieta COLORED (prawa strona) -->
            <rect x="${HALF_WIDTH + 20}" y="${TITLE_HEIGHT + IMAGE_HEIGHT - 70}" width="200" height="40" rx="20" fill="rgba(0,0,0,0.7)"/>
            <text x="${HALF_WIDTH + 120}" y="${TITLE_HEIGHT + IMAGE_HEIGHT - 43}" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="white" letter-spacing="4">COLORED</text>
            
            <!-- Tło autora -->
            <rect x="0" y="${TITLE_HEIGHT + IMAGE_HEIGHT}" width="${COVER_WIDTH}" height="${AUTHOR_HEIGHT}" fill="white"/>
            
            <!-- Podpis autora - wycentrowany na dole -->
            <text 
                x="${COVER_WIDTH / 2}" 
                y="${TITLE_HEIGHT + IMAGE_HEIGHT + AUTHOR_HEIGHT / 2 + 10}" 
                text-anchor="middle" 
                dominant-baseline="middle"
                font-family="Arial, Helvetica, sans-serif" 
                font-weight="400" 
                font-size="52" 
                fill="#555"
                letter-spacing="6"
            >${safeAuthor}</text>
        </svg>
    `);

    // Stwórz białe tło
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

    // Złóż wszystko razem
    return await sharp(background)
        .composite([
            { input: leftHalf, left: 0, top: TITLE_HEIGHT },
            { input: rightHalf, left: HALF_WIDTH, top: TITLE_HEIGHT },
            { input: svgOverlay, left: 0, top: 0 },
        ])
        .png({ quality: 100 })
        .toBuffer();
}
