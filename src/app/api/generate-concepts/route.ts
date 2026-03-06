import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Lista modeli do wypróbowania w kolejności preferencji
const MODEL_FALLBACKS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-flash-latest",
];

async function tryGenerateWithFallback(prompt: string): Promise<string> {
  let lastError: any = null;

  for (const modelName of MODEL_FALLBACKS) {
    try {
      console.log(`[Concepts] Próbuję model: ${modelName}`);
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      console.log(`[Concepts] Sukces z modelem: ${modelName}`);
      return text;
    } catch (error: any) {
      console.warn(`[Concepts] Model ${modelName} nie zadziałał:`, error.message?.substring(0, 120));
      lastError = error;
      // Kontynuuj do następnego modelu
    }
  }

  throw lastError || new Error("Żaden model Gemini nie jest dostępny.");
}

export async function POST(req: Request) {
  try {
    const { title, style, pages = 10 } = await req.json();

    const styleHint = style ? `\nStyl i klimat: "${style}".` : "";

    const prompt = `Jesteś ekspertem od tworzenia profesjonalnych kolorowanek dla KDP Amazon i Etsy.
Użytkownik chce stworzyć kolorowankę o temacie: "${title}".${styleHint}
Wygeneruj listę ${pages} unikalnych, kreatywnych i szczegółowych opisów scen do kolorowania (konceptów) dla każdej strony.
Każdy opis powinien:
- Być zwięzły, ale precyzyjny i pobudzający wyobraźnię
- Opisywać jedną konkretną scenę (nie abstrakcję)
- Nadawać się do wygenerowania jako czarno-biały line-art (kolorowanka)

Każdy prompt_suggestion powinien być po angielsku i zawierać szczegóły kompozycji, perspektywy i elementów sceny.

WAŻNE: Zwróć wynik wyłącznie w formacie JSON (bez markdown, bez backticks) jako tablicę obiektów:
[
  { "id": 1, "concept": "Opis sceny po polsku...", "prompt_suggestion": "English prompt for image AI..." },
  ...
]`;

    const text = await tryGenerateWithFallback(prompt);
    console.log("[Concepts] Surowa odpowiedź (100 znaków):", text.substring(0, 100));

    // Wyciągnij JSON z odpowiedzi (Gemini czasem dodaje markdown formatting)
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error("[Concepts] Nie znaleziono JSON w odpowiedzi:", text.substring(0, 300));
      return NextResponse.json({
        success: false,
        error: "AI nie zwróciło poprawnego formatu danych. Spróbuj ponownie."
      }, { status: 500 });
    }

    const concepts = JSON.parse(jsonMatch[0]);

    return NextResponse.json({ success: true, concepts });
  } catch (error: any) {
    console.error("[Concepts] Błąd końcowy:", {
      message: error.message,
      status: error.status,
    });

    // Dopasuj komunikat błędu do typu problemu
    let userMessage = "Nie udało się wygenerować konceptów.";
    if (error.message?.includes("429") || error.message?.includes("RESOURCE_EXHAUSTED")) {
      userMessage = "Przekroczono limit zapytań API. Poczekaj 30 sekund i spróbuj ponownie.";
    } else if (error.message?.includes("404") || error.message?.includes("NOT_FOUND")) {
      userMessage = "Model AI jest niedostępny. Skontaktuj się z administratorem.";
    }

    return NextResponse.json({
      success: false,
      error: userMessage
    }, { status: 500 });
  }
}
