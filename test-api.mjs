// Quick test script to check API key and model availability
const API_KEY = "AIzaSyCmqXLgChC9E7AAGYnBvbTHpXKS-cGPR-Q";

async function listModels() {
    console.log("=== LISTING AVAILABLE MODELS (image-related) ===");
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`);
    const data = await res.json();
    
    if (data.error) {
        console.error("API Error:", JSON.stringify(data.error, null, 2));
        return;
    }
    
    const imageModels = (data.models || []).filter(m => 
        m.name.includes("image") || m.name.includes("imagen") || 
        m.name.includes("banana") || m.name.includes("flash")
    );
    
    console.log(`Found ${imageModels.length} relevant models:`);
    for (const m of imageModels) {
        console.log(`  - ${m.name} (methods: ${m.supportedGenerationMethods?.join(", ")})`);
    }
}

async function testModel(modelName) {
    console.log(`\n=== TESTING MODEL: ${modelName} ===`);
    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${API_KEY}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: "Generate a simple black and white line art drawing of a cat." }] }],
                    generationConfig: { responseModalities: ["IMAGE", "TEXT"] }
                })
            }
        );
        const data = await res.json();
        
        if (data.error) {
            console.log(`  ERROR (${res.status}): ${data.error.message?.substring(0, 200)}`);
            return false;
        }
        
        const parts = data.candidates?.[0]?.content?.parts || [];
        const hasImage = parts.some(p => p.inlineData);
        const hasText = parts.some(p => p.text);
        console.log(`  Status: ${res.status}`);
        console.log(`  Has image: ${hasImage}, Has text: ${hasText}`);
        if (hasImage) {
            console.log(`  Image size: ${parts.find(p => p.inlineData)?.inlineData?.data?.length} chars (base64)`);
        }
        return hasImage;
    } catch (e) {
        console.log(`  FETCH ERROR: ${e.message}`);
        return false;
    }
}

async function main() {
    await listModels();
    
    const modelsToTest = [
        "gemini-2.0-flash-exp",
        "gemini-2.5-flash-image", 
        "gemini-3.1-flash-image-preview",
        "nano-banana-pro-preview",
        "gemini-2.0-flash",
    ];
    
    for (const m of modelsToTest) {
        await testModel(m);
    }
}

main().catch(console.error);
