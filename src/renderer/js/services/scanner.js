// Document Scanner Module
// Handles PDF and image processing with OCR

class DocumentScanner {
    constructor() {
        this.progressCallback = null;
    }

    async scanFile(filePath, progressCallback) {
        try {
            this.progressCallback = progressCallback;
            const extension = filePath.split('.').pop().toLowerCase();

            if (extension === 'pdf') {
                return await this.scanPDF(filePath, progressCallback);
            } else if (['png', 'jpg', 'jpeg', 'bmp', 'tiff', 'gif', 'webp'].includes(extension)) {
                return await this.scanImage(filePath, progressCallback);
            } else {
                throw new Error('Unsupported file format. Please use PDF, PNG, JPG, JPEG, BMP, TIFF, GIF, or WEBP files.');
            }
        } catch (error) {
            console.error('Error scanning file:', error);
            throw error;
        }
    }

    async scanPDF(filePath, progressCallback) {
        try {
            progressCallback('Reading PDF file...');

            // Use IPC to process PDF in main process
            const result = await window.electronAPI.processPDF(filePath);

            if (!result.success) {
                throw new Error(result.error);
            }

            progressCallback('Extracting text from PDF...');

            // If PDF has text, return it
            if (result.text && result.text.trim().length >= 50) {
                progressCallback('PDF processing completed');
                return result.text;
            }

            // PDF has no extractable text - try ENHANCED OCR first
            progressCallback('PDF appears to be image-based, starting enhanced OCR with AI...');

            // Try enhanced OCR with multi-PSM ensemble + Gemini tag-team
            try {
                const enhancedResult = await window.electronAPI.processPDFEnhanced(filePath);

                if (enhancedResult.success && enhancedResult.text && enhancedResult.text.trim().length > 20) {
                    const confidence = Math.round(enhancedResult.confidence || 0);
                    progressCallback(`Enhanced OCR completed (Confidence: ${confidence}%, AI-Enhanced)`);
                    console.log('[Enhanced OCR] Success! Confidence:', confidence);
                    return enhancedResult.text;
                }
            } catch (enhancedError) {
                console.warn('[Enhanced OCR] Failed, falling back to legacy:', enhancedError.message);
            }

            // Fallback to legacy OCR if enhanced fails
            progressCallback('Falling back to standard OCR...');
            const ocrResult = await window.electronAPI.processPDFWithOCR(filePath);

            if (ocrResult.success && ocrResult.text && ocrResult.text.trim().length > 20) {
                progressCallback('PDF OCR completed');
                return ocrResult.text;
            }

            throw new Error('Could not extract text from this PDF. The document may be empty or protected.');

        } catch (error) {
            console.error('Error scanning PDF:', error);
            throw new Error(error.message);
        }
    }

    async scanImage(filePath, progressCallback) {
        try {
            progressCallback('Initializing OCR engine...');

            // Set up progress listener for OCR updates
            window.electronAPI.onOcrProgress((progress) => {
                if (this.progressCallback) {
                    this.progressCallback(progress.status);
                }
            });

            // Use IPC to process image with Tesseract.js in main process
            const result = await window.electronAPI.processImage(filePath);

            // Clean up the listener
            window.electronAPI.removeOcrProgressListener();

            if (!result.success) {
                throw new Error(result.error);
            }

            if (!result.text || result.text.trim().length === 0) {
                throw new Error('No text could be extracted from the image. Please ensure the image contains readable text.');
            }

            progressCallback(`OCR completed (Confidence: ${Math.round(result.confidence)}%)`);
            console.log('OCR Result:', result.text);
            console.log('OCR Confidence:', result.confidence);

            return result.text;

        } catch (error) {
            console.error('Error scanning image:', error);
            window.electronAPI.removeOcrProgressListener();
            throw new Error('Failed to process image: ' + error.message);
        }
    }

    async cleanup() {
        window.electronAPI.removeOcrProgressListener();
        console.log('Scanner cleanup completed');
    }
}

// Export for use in other modules
window.DocumentScanner = DocumentScanner;