import { NextResponse } from "next/server";

// Simple translation function using Google Translate's public endpoint
async function translateText(text: string, targetLang: string): Promise<string> {
  try {
    // Use Google Translate's free API endpoint
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    // Extract translated text from response
    if (data && data[0] && data[0][0] && data[0][0][0]) {
      return data[0].map((item: [string, string]) => item[0]).join('');
    }
    
    throw new Error("Translation failed");
  } catch (error) {
    console.error("Translation error:", error);
    throw error;
  }
}

export async function POST(request: Request) {
  try {
    const { text, targetLanguages, sourceLanguage = "en" } = await request.json();

    if (!text || !targetLanguages || !Array.isArray(targetLanguages)) {
      return NextResponse.json(
        { error: "Invalid request. Provide text and targetLanguages array." },
        { status: 400 }
      );
    }

    // Translate to all target languages
    const translations: Record<string, string> = {};
    
    for (const lang of targetLanguages) {
      if (lang === sourceLanguage) {
        translations[lang] = text; // Keep original for source language
        continue;
      }
      
      try {
        translations[lang] = await translateText(text, lang);
      } catch (error) {
        console.error(`Failed to translate to ${lang}:`, error);
        translations[lang] = text; // Fallback to original text
      }
    }

    return NextResponse.json({ data: translations });
  } catch (error) {
    console.error("Translation API error:", error);
    return NextResponse.json(
      { error: "Translation service error" },
      { status: 500 }
    );
  }
}
