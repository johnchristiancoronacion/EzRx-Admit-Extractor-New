// RxNorm Drug Validation Service
// FREE API from NIH - 99.995% drug coverage

const config = require('./config');

class RxNormService {
    constructor() {
        this.baseUrl = config.rxnorm.baseUrl;
    }

    /**
     * Get spelling suggestions for a drug name
     * Corrects OCR typos like "Lisnopril" → "Lisinopril"
     */
    async getSpellingSuggestions(drugName) {
        if (!drugName || drugName.length < 3) return null;

        try {
            const url = `${this.baseUrl}/spellingsuggestions.json?name=${encodeURIComponent(drugName)}`;
            const response = await fetch(url);

            if (!response.ok) return null;

            const data = await response.json();
            const suggestions = data.suggestionGroup?.suggestionList?.suggestion;

            return suggestions && suggestions.length > 0 ? suggestions[0] : null;
        } catch (error) {
            console.error('RxNorm spelling check failed:', error.message);
            return null;
        }
    }

    /**
     * Validate if a drug name exists in RxNorm database
     */
    async validateDrugName(drugName) {
        if (!drugName || drugName.length < 3) return { valid: false, rxcui: null };

        try {
            const url = `${this.baseUrl}/rxcui.json?name=${encodeURIComponent(drugName)}`;
            const response = await fetch(url);

            if (!response.ok) return { valid: false, rxcui: null };

            const data = await response.json();
            const rxcui = data.idGroup?.rxnormId?.[0];

            return {
                valid: !!rxcui,
                rxcui: rxcui || null
            };
        } catch (error) {
            console.error('RxNorm validation failed:', error.message);
            return { valid: false, rxcui: null };
        }
    }

    /**
     * Get drug information by RxCUI
     */
    async getDrugInfo(rxcui) {
        if (!rxcui) return null;

        try {
            const url = `${this.baseUrl}/rxcui/${rxcui}/properties.json`;
            const response = await fetch(url);

            if (!response.ok) return null;

            const data = await response.json();
            return data.properties || null;
        } catch (error) {
            console.error('RxNorm drug info failed:', error.message);
            return null;
        }
    }

    /**
     * Correct and validate a list of medications
     * Returns validated medications with confidence scores
     */
    async validateMedications(medications) {
        if (!medications || !Array.isArray(medications)) return [];

        const validated = await Promise.all(
            medications.map(async (med) => {
                const drugName = med.drug || med.name || '';
                if (!drugName) return { ...med, validated: false, confidence: 0 };

                // First try to validate the drug name as-is
                const validation = await this.validateDrugName(drugName);

                if (validation.valid) {
                    return {
                        ...med,
                        drug: drugName,
                        validated: true,
                        rxcui: validation.rxcui,
                        confidence: 95
                    };
                }

                // If not found, try spelling suggestion
                const suggestion = await this.getSpellingSuggestions(drugName);

                if (suggestion) {
                    const suggestionValidation = await this.validateDrugName(suggestion);
                    return {
                        ...med,
                        drug: suggestion,
                        originalOCR: drugName,
                        validated: suggestionValidation.valid,
                        rxcui: suggestionValidation.rxcui,
                        confidence: suggestionValidation.valid ? 85 : 50,
                        corrected: true
                    };
                }

                // Drug not found in database
                return {
                    ...med,
                    drug: drugName,
                    validated: false,
                    confidence: 40,
                    note: 'Drug not found in RxNorm database'
                };
            })
        );

        return validated;
    }
}

module.exports = RxNormService;
