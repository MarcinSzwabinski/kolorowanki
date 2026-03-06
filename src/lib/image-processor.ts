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
 * Kompozycja "Przed i Po": lewa strona = lineart (B&W), prawa = kolorowa.
 * Typografia: tytuł na górze, autor na dole.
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
    const IMAGE_TOP = 400;  // Miejsce na tytuł
    const IMAGE_HEIGHT = COVER_HEIGHT - 700; // Miejsce na tytuł i autora

    // Przygotuj obie połówki
    const leftHalf = await sharp(lineartBuffer)
        .resize(HALF_WIDTH, IMAGE_HEIGHT, { fit: "cover" })
        .grayscale()
        .linear(1.5, -0.2)
        .threshold(180)
        .png()
        .toBuffer();

    const rightHalf = await sharp(coloredBuffer)
        .resize(HALF_WIDTH, IMAGE_HEIGHT, { fit: "cover" })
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
    const titleFontSize = safeTitle.length > 30 ? 80 : safeTitle.length > 20 ? 100 : 120;

    // SVG nakładka z typografią
    const svgOverlay = Buffer.from(`
        <svg width="${COVER_WIDTH}" height="${COVER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=League+Spartan:wght@900');
                </style>
            </defs>
            
            <!-- Tło tytułu (gradient) -->
            <rect x="0" y="0" width="${COVER_WIDTH}" height="${IMAGE_TOP}" fill="white"/>
            
            <!-- Tytuł -->
            <text 
                x="${COVER_WIDTH / 2}" 
                y="${IMAGE_TOP / 2 + 20}" 
                text-anchor="middle" 
                dominant-baseline="middle"
                font-family="'League Spartan', Arial Black, sans-serif" 
                font-weight="900" 
                font-size="${titleFontSize}" 
                fill="#1a1a2e"
                letter-spacing="2"
            >${safeTitle}</text>
            
            <!-- Separator line -->
            <line x1="${HALF_WIDTH}" y1="${IMAGE_TOP}" x2="${HALF_WIDTH}" y2="${IMAGE_TOP + IMAGE_HEIGHT}" 
                  stroke="white" stroke-width="6"/>
            
            <!-- Etykiety -->
            <rect x="${HALF_WIDTH - 200}" y="${IMAGE_TOP + IMAGE_HEIGHT - 80}" width="180" height="36" rx="18" fill="rgba(0,0,0,0.6)"/>
            <text x="${HALF_WIDTH - 110}" y="${IMAGE_TOP + IMAGE_HEIGHT - 56}" text-anchor="middle" font-family="Arial" font-size="18" font-weight="bold" fill="white" letter-spacing="3">LINEART</text>
            
            <rect x="${HALF_WIDTH + 20}" y="${IMAGE_TOP + IMAGE_HEIGHT - 80}" width="180" height="36" rx="18" fill="rgba(0,0,0,0.6)"/>
            <text x="${HALF_WIDTH + 110}" y="${IMAGE_TOP + IMAGE_HEIGHT - 56}" text-anchor="middle" font-family="Arial" font-size="18" font-weight="bold" fill="white" letter-spacing="3">COLORED</text>
            
            <!-- Tło autora -->
            <rect x="0" y="${IMAGE_TOP + IMAGE_HEIGHT}" width="${COVER_WIDTH}" height="${COVER_HEIGHT - IMAGE_TOP - IMAGE_HEIGHT}" fill="white"/>
            
            <!-- Autor -->
            <text 
                x="${COVER_WIDTH / 2}" 
                y="${IMAGE_TOP + IMAGE_HEIGHT + 150}" 
                text-anchor="middle" 
                font-family="'League Spartan', Arial, sans-serif" 
                font-weight="400" 
                font-size="48" 
                fill="#666"
                letter-spacing="4"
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
            { input: leftHalf, left: 0, top: IMAGE_TOP },
            { input: rightHalf, left: HALF_WIDTH, top: IMAGE_TOP },
            { input: svgOverlay, left: 0, top: 0 },
        ])
        .png({ quality: 100 })
        .toBuffer();
}
