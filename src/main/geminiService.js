// Gemini LLM Service
// Handles OCR tag-team merging and format-agnostic extraction

const config = require('./config');

class GeminiService {
    constructor() {
        this.apiKey = config.gemini.apiKey;
        this.model = config.gemini.model;
        this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
    }

    /**
     * Call Gemini API
     */
    /**
     * Call Gemini API with Retry Logic
     */
    async callGemini(prompt, retryCount = 0) {
        const url = `${this.baseUrl}/models/${this.model}:generateContent?key=${this.apiKey}`;

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }],
                    generationConfig: {
                        temperature: 0.1, // Low for accuracy
                        maxOutputTokens: config.gemini.maxTokens
                    }
                })
            });

            // Handle Rate Limiting (429)
            if (response.status === 429) {
                if (retryCount < 3) {
                    const waitTime = Math.pow(2, retryCount) * 1000 + 5000;
                    console.log(`[Gemini] Rate Limit hit. Retrying in ${Math.round(waitTime / 1000)}s...`);
                    await new Promise(r => setTimeout(r, waitTime));
                    return this.callGemini(prompt, retryCount + 1);
                }
                throw new Error('Gemini API rate limit exceeded after retries.');
            }

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Gemini API error: ${error}`);
            }

            const data = await response.json();
            return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        } catch (error) {
            console.error('[Gemini] Call failed:', error.message);
            if ((error.message.includes('429') || error.message.includes('RESOURCES')) && retryCount < 3) {
                await new Promise(r => setTimeout(r, 5000));
                return this.callGemini(prompt, retryCount + 1);
            }
            throw error;
        }
    }

    /**
     * Tag-Team OCR Merging
     * Takes multiple OCR results and intelligently merges them
     */
    async mergeOCRResults(ocrResults) {
        if (!ocrResults || ocrResults.length === 0) {
            return { text: '', confidence: 0 };
        }

        if (ocrResults.length === 1) {
            return ocrResults[0];
        }

        const prompt = `You are an OCR text merger. You have ${ocrResults.length} OCR results from the same document.
Each was processed with different settings. Your job is to merge them into ONE perfect result.

Rules:
1. Compare the texts and pick the most accurate version of each word/phrase
2. Fix obvious OCR errors (l vs 1, O vs 0, etc.)
3. Preserve the original document structure
4. If texts disagree, pick the one that makes more sense contextually
5. Return ONLY the merged text, nothing else

${ocrResults.map((r, i) => `--- OCR Result ${i + 1} (Confidence: ${r.confidence}%) ---
${r.text}
`).join('\n')}

Return the merged, corrected text:`;

        try {
            const mergedText = await this.callGemini(prompt);
            // Estimate confidence based on successful merge
            const avgConfidence = ocrResults.reduce((sum, r) => sum + (r.confidence || 70), 0) / ocrResults.length;
            return {
                text: mergedText.trim(),
                confidence: Math.min(98, avgConfidence + 10) // Boost confidence after merge
            };
        } catch (error) {
            console.error('Gemini merge failed, using best single result:', error.message);
            // Fallback to highest confidence result
            return ocrResults.reduce((best, curr) =>
                (curr.confidence || 0) > (best.confidence || 0) ? curr : best
            );
        }
    }

    /**
     * Format-Agnostic Medical Entity Extraction
     * Works on ANY document format
     */
    async extractMedicalEntities(text) {
        const prompt = `You are a medical document data extractor. Extract information from this document.
The format may vary - focus on CONTENT, not layout.

Return ONLY valid JSON (no markdown, no explanation):
{
  "patient": {
    "name": "extracted name or null",
    "dateOfBirth": "MM/DD/YYYY or null",
    "age": "number or null",
    "gender": "M/F or null",
    "mrn": "medical record number or null",
    "phone": "phone number or null",
    "address": "address or null"
  },
  "medications": [
    {
      "drug": "medication name",
      "dosage": "amount and unit",
      "frequency": "how often",
      "instructions": "how to take",
      "purpose": "what it's for"
    }
  ],
  "diagnosis": ["list of diagnoses"],
  "allergies": ["list of allergies"],
  "physician": "doctor name or null",
  "vitalSigns": {
    "bloodPressure": "value or null",
    "heartRate": "value or null",
    "temperature": "value or null",
    "weight": "value or null"
  },
  "confidence": 0-100
}

Document text:
${text}

JSON output:`;

        try {
            const response = await this.callGemini(prompt);
            // Clean response - remove markdown code blocks if present
            let cleanJson = response.trim();
            if (cleanJson.startsWith('```json')) {
                cleanJson = cleanJson.slice(7);
            }
            if (cleanJson.startsWith('```')) {
                cleanJson = cleanJson.slice(3);
            }
            if (cleanJson.endsWith('```')) {
                cleanJson = cleanJson.slice(0, -3);
            }

            return JSON.parse(cleanJson.trim());
        } catch (error) {
            console.error('Gemini extraction failed:', error.message);
            return null;
        }
    }

    /**
     * Correct OCR text with medical context awareness
     */
    async correctOCRText(text) {
        const prompt = `You are a medical document OCR corrector. Fix errors in this text:

1. Correct drug name spellings (e.g., "Lisnopril" → "Lisinopril")
2. Fix number/letter confusion in dosages (O→0, l→1, S→5)
3. Fix common OCR artifacts (|→l, rn→m)
4. Normalize dosage formats (e.g., "100mg" → "100 mg")
5. Keep the original structure - only fix errors

Raw OCR text:
${text}

Return ONLY the corrected text, preserve original formatting:`;

        try {
            const corrected = await this.callGemini(prompt);
            return corrected.trim();
        } catch (error) {
            console.error('Gemini correction failed:', error.message);
            return text; // Return original if correction fails
        }
    }
}

module.exports = GeminiService;
