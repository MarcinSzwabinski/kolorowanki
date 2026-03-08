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

        const prompt = `You are a social media marketing specialist for coloring books. Generate engaging English-language social media content for this coloring book:

Book Title: "${title}"
Style: "${style || "Professional coloring book"}"
Target Audience: "${targetAudience || "Adults"}"
Page themes: ${conceptList}
Author: Bartłomiej Żubkowski

IMPORTANT CONTEXT FOR ALL POSTS:
- The physical book is available on Amazon KDP
- A digital PDF version is available on Etsy
- Include promo code "SocialMedia50" for -50% off first purchase on Etsy
- Write from the perspective of the artist/creator
- All posts should be in English

GENERATE A JSON OBJECT with these exact fields:

1. "instagramCarousel" - Object with:
   - "caption": Engaging description from artist's perspective (2-3 paragraphs), ending with CTA to link in bio
   - "hashtags": Array of 20-25 relevant hashtags (without # symbol)

2. "instagramReels" - Object with:
   - "caption": Short, dynamic description for a flip-through video (1-2 short paragraphs), CTA to use code SocialMedia50
   - "hashtags": Array of 5-8 hashtags

3. "twitter" - Object with:
   - "text": Tweet text (max 280 characters) asking for opinion on the style, with links placeholder [AMAZON_LINK] and [ETSY_LINK]

4. "facebook" - Object with:
   - "text": Natural-sounding post (NOT spammy). Ask for feedback on new style, mention availability on Amazon, promo PDF on Etsy with code SocialMedia50. 2-3 paragraphs.

5. "pinterest" - Object with:
   - "pinTitle": Clickable pin title (max 100 characters)
   - "pinDescription": SEO-optimized pin description (max 500 characters) for vertical cover image

RESPOND ONLY WITH VALID JSON. No markdown, no code fences, no explanations.`;

        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error("AI nie zwróciło poprawnego JSON.");
        }

        const socialData = JSON.parse(jsonMatch[0]);

        return NextResponse.json({ success: true, social: socialData });
    } catch (error: any) {
        console.error("[Social] Błąd:", error.message);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
