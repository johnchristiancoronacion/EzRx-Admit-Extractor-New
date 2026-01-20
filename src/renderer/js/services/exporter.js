// Excel Exporter Module
// Handles exporting extracted data to Excel format

class ExcelExporter {
    constructor() {
        this.XLSX = null;
        this.initXLSX();
    }

    async initXLSX() {
        try {
            // XLSX will be loaded when needed
            this.xlsxReady = true;
        } catch (error) {
            console.error('Failed to load XLSX library:', error);
            this.xlsxReady = false;
        }
    }

    async exportToExcel(extractedData, originalText, filePath) {
        try {
            // Use the Node.js version for better Electron compatibility
            return await this.exportToExcelNode(extractedData, originalText, filePath);
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            throw new Error('Failed to export to Excel: ' + error.message);
        }
    }

    prepareWorksheetData(extractedData, originalText) {
        const timestamp = new Date().toLocaleString();

        const data = [
            // Header
            ['EzRx Admit Extractor - Extraction Results'],
            ['Generated on:', timestamp],
            [],

            // Extracted Information
            ['Field', 'Value'],
            ['Full Name', extractedData.fullName || 'Not found'],
            ['Date of Birth', extractedData.dateOfBirth || 'Not found'],
            ['Age', extractedData.age || 'Not found'],
            ['Nationality', extractedData.nationality || 'Not found'],
            ['Contact Number', extractedData.contactNumber || 'Not found'],
            ['Email Address', extractedData.emailAddress || 'Not found'],
            ['Medical Record Number', extractedData.medicalRecordNumber || 'Not found'],
            ['Insurance ID', extractedData.insuranceId || 'Not found'],
            [],

            // Confidence and Notes
            ['Analysis Notes'],
            ['Extraction Method:', 'OCR with Pattern Matching'],
            ['Processing Date:', timestamp],
            ['Validation Status:', 'Manual review recommended'],
            [],

            // Full extracted text (truncated for Excel)
            ['Full Extracted Text (First 1000 characters):'],
            [originalText ? originalText.substring(0, 1000) + (originalText.length > 1000 ? '...' : '') : 'No text extracted']
        ];

        return data;
    }

    styleWorksheet(worksheet) {
        // Set column widths
        const columnWidths = [
            { wch: 25 }, // Column A
            { wch: 40 }  // Column B
        ];
        worksheet['!cols'] = columnWidths;

        // Set row heights for better readability
        const rowHeights = [];
        for (let i = 0; i < 25; i++) {
            rowHeights.push({ hpt: 20 });
        }
        worksheet['!rows'] = rowHeights;

        return worksheet;
    }

    // Export method using IPC to main process
    async exportToExcelNode(extractedData, originalText, filePath) {
        try {
            const result = await window.electronAPI.exportToExcel({
                extractedData,
                originalText,
                filePath
            });

            if (!result.success) {
                throw new Error(result.error || 'Unknown error');
            }

            return true;
        } catch (error) {
            console.error('Error exporting to Excel (Node):', error);
            throw new Error('Failed to export to Excel: ' + error.message);
        }
    }

    // Export batch results to a single Excel file with all records
    async exportBatchToExcel(batchResults, filePath) {
        try {
            const result = await window.electronAPI.exportBatchToExcel({
                batchResults,
                filePath
            });

            if (!result.success) {
                throw new Error(result.error || 'Unknown error');
            }

            return true;
        } catch (error) {
            console.error('Error exporting batch to Excel:', error);
            throw new Error('Failed to export batch to Excel: ' + error.message);
        }
    }

    // Kept for reference - original batch export data preparation
    prepareBatchWorksheetData(batchResults) {
        const timestamp = new Date().toLocaleString();

        const headers = [
            'File Name',
            'Full Name',
            'Date of Birth',
            'Age',
            'Nationality',
            'Contact Number',
            'Email Address',
            'Medical Record Number',
            'Insurance ID'
        ];

        const dataRows = batchResults.map(result => {
            const data = result.data || {};
            return [
                result.fileName,
                data.name || '',
                data.dateOfBirth || '',
                data.age || '',
                data.nationality || '',
                data.contactNumber || '',
                data.emailAddress || '',
                data.medicalRecordNumber || '',
                data.insuranceId || ''
            ];
        });

        return [
            ['EzRx Admit Extractor - Batch Export'],
            [`Generated on: ${timestamp}`],
            [`Total Records: ${batchResults.length}`],
            [],
            headers,
            ...dataRows
        ];
    }

    // Export method for CSV as fallback
    exportToCSV(extractedData, originalText) {
        const timestamp = new Date().toLocaleString();

        const csvData = [
            'Field,Value',
            `Full Name,"${extractedData.fullName || 'Not found'}"`,
            `Date of Birth,"${extractedData.dateOfBirth || 'Not found'}"`,
            `Age,"${extractedData.age || 'Not found'}"`,
            `Nationality,"${extractedData.nationality || 'Not found'}"`,
            `Contact Number,"${extractedData.contactNumber || 'Not found'}"`,
            `Email Address,"${extractedData.emailAddress || 'Not found'}"`,
            `Medical Record Number,"${extractedData.medicalRecordNumber || 'Not found'}"`,
            `Insurance ID,"${extractedData.insuranceId || 'Not found'}"`,
            '',
            `Processing Date,"${timestamp}"`,
            `Extraction Method,"OCR with Pattern Matching"`,
            `Validation Status,"Manual review recommended"`
        ];

        return csvData.join('\n');
    }

    // Validate extracted data before export
    validateData(extractedData) {
        const validation = {
            isValid: true,
            warnings: [],
            suggestions: []
        };

        // Check for missing critical fields
        const criticalFields = ['name', 'dateOfBirth'];
        criticalFields.forEach(field => {
            if (!extractedData[field] && !extractedData['fullName']) { // Check both for compat
                validation.warnings.push(`Missing ${field.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
            }
        });

        // Validate email format
        if (extractedData.emailAddress) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(extractedData.emailAddress)) {
                validation.warnings.push('Email format may be invalid');
            }
        }

        // Validate age
        if (extractedData.age) {
            const age = parseInt(extractedData.age);
            if (age < 0 || age > 150) {
                validation.warnings.push('Age value seems unrealistic');
            }
        }

        // Check if we have any extracted data
        const hasData = Object.values(extractedData).some(value => value && value.trim());
        if (!hasData) {
            validation.isValid = false;
            validation.warnings.push('No information could be extracted from the document');
        }

        return validation;
    }
}

// Export for use in other modules
window.ExcelExporter = ExcelExporter;