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
 * Rysuje tekst na przezroczystym tle za pomocą Sharp's wbudowanego renderera SVG.
 * Używa Pango (libpango) do renderowania – ten NIE wymaga plików fontów.
 * Na Vercel Linux `sans-serif` jest mapowany na wbudowane fonty Pango/Cairo.
 */
async function renderTextImage(
    text: string,
    width: number,
    height: number,
    fontSize: number,
    color: string,
    fontWeight: string = "bold"
): Promise<Buffer> {
    // Sharp pozwala tworzyć obraz z tekstu przy użyciu create + raw SVG
    // Ale problem jest z fontami. Zamiast tego użyjmy niskiego poziomu:
    // Tworzymy SVG z minimalnym formatowaniem, używając jedynie inline style.

    const safeText = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle"
    style="font-size:${fontSize}px;font-weight:${fontWeight};font-family:sans-serif;fill:${color};letter-spacing:4px"
  >${safeText}</text>
</svg>`;

    return await sharp(Buffer.from(svg))
        .png()
        .toBuffer();
}

/**
 * Tworzy profesjonalną okładkę kolorowanki.
 * Wymiar: 2550 x 3300 px (8.5" x 11" @ 300 DPI)
 * 
 * Podejście: zamiast nakładki SVG z tekstem, rysujemy tekst jako osobne
 * bufory PNG i composit'ujemy je na końcowy obraz. To omija problem
 * brakujących fontów na Vercel Linux.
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

    // --- Przygotuj czarny baner tytułowy ---
    const titleBanner = await sharp({
        create: {
            width: COVER_WIDTH,
            height: TITLE_BANNER_HEIGHT,
            channels: 4,
            background: { r: 0, g: 0, b: 0, alpha: 255 },
        },
    }).png().toBuffer();

    // --- Renderuj tytuł ---
    const safeTitle = removeDiacritics(title).toUpperCase();
    const titleFontSize = safeTitle.length > 35 ? 80 : safeTitle.length > 25 ? 100 : safeTitle.length > 15 ? 130 : 160;

    const titleTextImage = await renderTextImage(
        safeTitle,
        COVER_WIDTH,
        TITLE_BANNER_HEIGHT,
        titleFontSize,
        "white",
        "900"
    );

    // --- Przygotuj dolny baner ---
    const bottomBanner = await sharp({
        create: {
            width: COVER_WIDTH,
            height: BOTTOM_BANNER_HEIGHT,
            channels: 4,
            background: { r: 252, g: 250, b: 248, alpha: 255 },
        },
    }).png().toBuffer();

    // --- Renderuj podpis autora ---
    const safeAuthor = removeDiacritics(author);
    const authorTextImage = await renderTextImage(
        safeAuthor,
        COVER_WIDTH,
        BOTTOM_BANNER_HEIGHT,
        48,
        "#333333",
        "normal"
    );

    // --- Separator (biała linia pionowa) ---
    const separatorSvg = `<svg width="6" height="${IMAGE_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <rect width="6" height="${IMAGE_HEIGHT}" fill="white" opacity="0.85"/>
</svg>`;
    const separator = await sharp(Buffer.from(separatorSvg)).png().toBuffer();

    // --- Białe tło ---
    const background = await sharp({
        create: {
            width: COVER_WIDTH,
            height: COVER_HEIGHT,
            channels: 3,
            background: { r: 255, g: 255, b: 255 },
        },
    }).png().toBuffer();

    // --- Złóż wszystko ---
    return await sharp(background)
        .composite([
            // Czarny baner na górze
            { input: titleBanner, left: 0, top: 0 },
            // Tytuł na banerze
            { input: titleTextImage, left: 0, top: 0 },
            // Lewa połówka (lineart)
            { input: leftHalf, left: 0, top: TITLE_BANNER_HEIGHT },
            // Prawa połówka (kolorowa)
            { input: rightHalf, left: HALF_WIDTH, top: TITLE_BANNER_HEIGHT },
            // Separator
            { input: separator, left: HALF_WIDTH - 3, top: TITLE_BANNER_HEIGHT },
            // Dolny baner
            { input: bottomBanner, left: 0, top: TITLE_BANNER_HEIGHT + IMAGE_HEIGHT },
            // Podpis autora
            { input: authorTextImage, left: 0, top: TITLE_BANNER_HEIGHT + IMAGE_HEIGHT },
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
