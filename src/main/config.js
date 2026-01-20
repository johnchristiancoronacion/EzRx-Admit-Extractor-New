// Configuration for external services
module.exports = {
    // Gemini API Configuration
    gemini: {
        apiKey: 'AIzaSyCd_1lZkqCeAW_i4ANW3LewrxSNtcMh6rE',
        model: 'gemini-2.0-flash', // Fast and efficient
        maxTokens: 8192
    },

    // RxNorm API Configuration (FREE - no key needed)
    rxnorm: {
        baseUrl: 'https://rxnav.nlm.nih.gov/REST'
    },

    // OCR Configuration
    ocr: {
        // PSM modes to try for ensemble
        psmModes: [3, 4, 6],
        // Threshold values for multi-threshold retry
        thresholdValues: [128, 160, 200],
        // Minimum confidence to accept without retry
        minConfidence: 75
    }
};
