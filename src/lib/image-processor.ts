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
 * Tworzy profesjonalną okładkę kolorowanki w stylu Bartka.
 * Czarny pasek z tytułem na górze, obraz "przed i po" na środku,
 * podpis autora na dole. Styl: jak na KDP/Etsy.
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

    // Layout: kompaktowy tytuł i podpis, duży obraz
    const TITLE_BANNER_HEIGHT = 320;
    const BOTTOM_BANNER_HEIGHT = 200;
    const IMAGE_HEIGHT = COVER_HEIGHT - TITLE_BANNER_HEIGHT - BOTTOM_BANNER_HEIGHT;

    // Przygotuj lewą połówkę (lineart - ołówkowy szkic, miękki)
    const leftHalf = await sharp(lineartBuffer)
        .resize(HALF_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: "right" })
        .grayscale()
        .linear(1.3, -0.1) // Łagodniejszy kontrast - efekt ołówka
        .png()
        .toBuffer();

    // Przygotuj prawą połówkę (kolorowa)
    const rightHalf = await sharp(coloredBuffer)
        .resize(HALF_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: "left" })
        .png()
        .toBuffer();

    // Escape strings for SVG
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

    // Dynamiczny rozmiar czcionki tytułu
    const titleLen = safeTitle.length;
    const titleFontSize = titleLen > 40 ? 70 : titleLen > 30 ? 85 : titleLen > 20 ? 105 : 130;

    // Wieloliniowy tytuł jeśli za długi (dziel po spacji)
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
            font-family="'Arial Black', 'Impact', 'Helvetica Neue', sans-serif" 
            font-weight="900" 
            font-size="${titleFontSize}" 
            fill="white"
            letter-spacing="4"
        >${line}</text>`
    ).join("\n");

    // SVG nakładka – styl Bartka: czarny pasek na górze, elegancki podpis na dole
    const svgOverlay = Buffer.from(`
        <svg width="${COVER_WIDTH}" height="${COVER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
            <!-- Czarny pasek tytułowy na górze -->
            <rect x="80" y="${(TITLE_BANNER_HEIGHT - totalTitleHeight - 60) / 2}" 
                  width="${COVER_WIDTH - 160}" height="${totalTitleHeight + 60}" 
                  rx="8" fill="black"/>
            
            <!-- Tytuł - biały tekst na czarnym tle -->
            ${titleTexts}
            
            <!-- Cienka biała linia separatora między połówkami -->
            <line x1="${HALF_WIDTH}" y1="${TITLE_BANNER_HEIGHT}" x2="${HALF_WIDTH}" y2="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT}" 
                  stroke="white" stroke-width="4"/>
            
            <!-- Tło podpisu na dole -->
            <rect x="0" y="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT}" width="${COVER_WIDTH}" height="${BOTTOM_BANNER_HEIGHT}" fill="#f5f0eb"/>
            
            <!-- Podpis autora na dole -->
            <text 
                x="${COVER_WIDTH / 2}" 
                y="${TITLE_BANNER_HEIGHT + IMAGE_HEIGHT + BOTTOM_BANNER_HEIGHT / 2 + 12}" 
                text-anchor="middle" 
                dominant-baseline="middle"
                font-family="'Georgia', 'Times New Roman', serif" 
                font-weight="400" 
                font-style="italic"
                font-size="44" 
                fill="#444"
                letter-spacing="3"
            >${safeAuthor}</text>
        </svg>
    `);

    // Stwórz tło z lekką teksturą papierową (ciepły odcień)
    const background = await sharp({
        create: {
            width: COVER_WIDTH,
            height: COVER_HEIGHT,
            channels: 3,
            background: { r: 245, g: 240, b: 235 }, // Ciepły papierowy odcień
        },
    })
        .png()
        .toBuffer();

    // Złóż wszystko razem
    return await sharp(background)
        .composite([
            { input: leftHalf, left: 0, top: TITLE_BANNER_HEIGHT },
            { input: rightHalf, left: HALF_WIDTH, top: TITLE_BANNER_HEIGHT },
            { input: svgOverlay, left: 0, top: 0 },
        ])
        .png({ quality: 100 })
        .toBuffer();
}
