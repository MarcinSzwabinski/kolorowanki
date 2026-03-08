import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: Request) {
    try {
        const { title, style, concepts, targetAudience } = await req.json();

        if (!title) {
            return NextResponse.json({ error: "Brak tytułu" }, { status: 400 });
        }

        const conceptList = (concepts || []).map((c: any) => c.concept).join(", ");

        const prompt = `You are an Etsy SEO specialist for digital coloring book downloads. Generate optimized listing content for this coloring book:

Title: "${title}"
Style: "${style || "Professional coloring book"}"
Target Audience: "${targetAudience || "Adults"}"
Page themes: ${conceptList}

GENERATE A JSON OBJECT with these exact fields:

1. "title" - Etsy listing title (max 140 characters). Keyword-stuffed, separated by | or commas. Example: "Horror Coloring Book for Adults | Creepy Cute Printable Pages | Digital Download PDF | Gothic Art Relaxation"
2. "category" - Exact Etsy category path for digital PDFs. Example: "Art & Collectibles > Drawing & Illustration > Digital"
3. "description" - Etsy listing description. MUST start with (in caps): "⚠️ THIS IS A DIGITAL DOWNLOAD. NO PHYSICAL ITEM WILL BE SHIPPED. ⚠️" followed by a blank line, then: product description, what's included, how to use, file specs (PDF, 300 DPI, 8.5x11), and a friendly closing.
4. "tags" - Array of exactly 13 strings, each max 20 characters. Etsy search tags. Mix of broad and specific: "coloring book", "adult coloring", "printable pdf", "digital download", etc.
5. "materials" - Array of 3-5 strings describing materials/format: "Digital PDF", "High Resolution 300 DPI", "Printable 8.5 x 11 inches", etc.

RESPOND ONLY WITH VALID JSON. No markdown, no code fences, no explanations.`;

        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error("AI nie zwróciło poprawnego JSON.");
        }

        const seoData = JSON.parse(jsonMatch[0]);

        return NextResponse.json({ success: true, seo: seoData });
    } catch (error: any) {
        console.error("[SEO Etsy] Błąd:", error.message);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
