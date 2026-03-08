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

        const prompt = `You are an Amazon KDP SEO specialist for coloring books. Generate optimized listing content for this coloring book:

Title: "${title}"
Style: "${style || "Professional coloring book"}"
Target Audience: "${targetAudience || "Adults"}"
Page themes: ${conceptList}

GENERATE A JSON OBJECT with these exact fields:

1. "title" - The exact book title (must match the cover): "${title}"
2. "subtitle" - A keyword-rich subtitle (max 200 characters). Include relevant search terms like "coloring book", audience type, style keywords. Example format: "A [Style] Coloring Book for [Audience] | [Themes] | Stress Relief & Relaxation"
3. "description" - HTML-formatted description (1500-2000 characters). Must include:
   - Opening hook in <b> tags
   - <ul><li> bullet points with benefits (5-7 bullets)
   - Call to action paragraph
   - Use <b>, <ul>, <li>, <br> tags only
4. "keywords" - Array of exactly 7 strings, each max 50 characters. Long-tail keyword phrases. Do NOT repeat words from the title. Focus on buyer intent: "coloring book for adults relaxation", "stress relief activity book", etc.
5. "categories" - Array of exactly 3 strings with full KDP category paths. Example: "Books > Arts & Photography > Graphic Design > Coloring Books for Adults"

RESPOND ONLY WITH VALID JSON. No markdown, no code fences, no explanations.`;

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Parse JSON (obsługa potencjalnych bloków kodu)
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error("AI nie zwróciło poprawnego JSON.");
        }

        const seoData = JSON.parse(jsonMatch[0]);

        return NextResponse.json({ success: true, seo: seoData });
    } catch (error: any) {
        console.error("[SEO KDP] Błąd:", error.message);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
