// Enhanced OCR Preprocessing Pipeline
// Implements advanced image processing for better OCR accuracy

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const os = require('os');
const config = require('./config');

class OCREnhancer {
    constructor() {
        this.thresholdValues = config.ocr.thresholdValues;
    }

    /**
     * Enhanced preprocessing pipeline
     * Returns path to processed image
     */
    async preprocess(inputPath, options = {}) {
        const {
            targetWidth = 2200,
            addPadding = true,
            denoise = true,
            sharpen = true
        } = options;

        const outputPath = path.join(os.tmpdir(), `ocr-enhanced-${Date.now()}.png`);

        try {
            // Get image metadata
            const metadata = await sharp(inputPath).metadata();

            // Start pipeline
            let pipeline = sharp(inputPath);

            // 1. Upscale if needed (aim for 300 DPI equivalent)
            if (metadata.width < targetWidth) {
                const scale = targetWidth / metadata.width;
                pipeline = pipeline.resize({
                    width: Math.round(metadata.width * scale),
                    kernel: 'lanczos3' // High quality upscaling
                });
            }

            // 2. Add padding (helps OCR with edge text)
            if (addPadding) {
                pipeline = pipeline.extend({
                    top: 50,
                    bottom: 50,
                    left: 50,
                    right: 50,
                    background: { r: 255, g: 255, b: 255, alpha: 1 }
                });
            }

            // 3. Convert to grayscale
            pipeline = pipeline.grayscale();

            // 4. Normalize contrast
            pipeline = pipeline.normalize();

            // 5. Denoise (median filter effect via blur + sharpen)
            if (denoise) {
                pipeline = pipeline.median(3); // Remove speckle noise
            }

            // 6. Sharpen for clearer text edges
            if (sharpen) {
                pipeline = pipeline.sharpen({
                    sigma: 1.5,
                    m1: 1.5,
                    m2: 0.7
                });
            }

            await pipeline.toFile(outputPath);
            return outputPath;
        } catch (error) {
            console.error('Preprocessing failed:', error);
            return inputPath; // Return original if preprocessing fails
        }
    }

    /**
     * Create multiple threshold versions for ensemble OCR
     */
    async createThresholdVersions(inputPath) {
        const versions = [];

        for (const threshold of this.thresholdValues) {
            const outputPath = path.join(os.tmpdir(), `ocr-thresh-${threshold}-${Date.now()}.png`);

            try {
                await sharp(inputPath)
                    .threshold(threshold)
                    .toFile(outputPath);

                versions.push({
                    path: outputPath,
                    threshold: threshold
                });
            } catch (error) {
                console.error(`Threshold ${threshold} failed:`, error);
            }
        }

        return versions;
    }

    /**
     * Detect and fix rotation/skew (basic implementation)
     * For complex deskew, would need opencv4nodejs
     */
    async autoRotate(inputPath) {
        const outputPath = path.join(os.tmpdir(), `ocr-rotated-${Date.now()}.png`);

        try {
            // Sharp's rotate() with no angle uses EXIF orientation
            await sharp(inputPath)
                .rotate() // Auto-rotate based on EXIF
                .toFile(outputPath);

            return outputPath;
        } catch (error) {
            console.error('Auto-rotate failed:', error);
            return inputPath;
        }
    }

    /**
     * Cleanup temporary files
     */
    cleanup(filePaths) {
        for (const filePath of filePaths) {
            try {
                if (filePath && fs.existsSync(filePath) && filePath.includes(os.tmpdir())) {
                    fs.unlinkSync(filePath);
                }
            } catch (error) {
                // Ignore cleanup errors
            }
        }
    }
}

module.exports = OCREnhancer;
