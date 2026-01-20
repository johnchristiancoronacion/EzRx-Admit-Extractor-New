// Main Application Module
// Coordinates all components and handles UI interactions

class MedicalDocumentScannerApp {
    constructor() {
        this.scanner = new DocumentScanner();
        this.extractor = new InformationExtractor();
        this.exporter = new ExcelExporter();

        // Initialize NLP Processor for medical entity recognition
        this.nlpProcessor = new NLPProcessor();
        console.log('NLP Processor initialized for medical NER');

        this.currentExtractedData = null;
        this.currentExtractedText = null;

        // Batch processing state
        this.isBatchMode = false;
        this.batchFiles = [];
        this.batchResults = [];

        // Processing state for cancel functionality
        this.isProcessing = false;
        this.processingCancelled = false;

        // Recent files history
        this.recentFiles = [];
        this.maxRecentFiles = 50; // Increased limit for full history

        this.initializeUI();
        this.bindEvents();
        this.loadRecentFiles();
        this.startRealTimeClock();
    }

    initializeUI() {
        this.dropZone = document.getElementById('dropZone');
        this.dropZoneTitle = document.getElementById('dropZoneTitle');
        this.selectBtn = document.getElementById('selectBtn');
        this.processingSection = document.getElementById('processingSection');
        this.processingTitle = document.getElementById('processingTitle');
        this.processingStatus = document.getElementById('processingStatus');
        this.resultsSection = document.getElementById('resultsSection');
        this.uploadSection = document.getElementById('uploadSection');
        this.exportBtn = document.getElementById('exportBtn');

        // Mode toggle
        this.singleModeBtn = document.getElementById('singleModeBtn');
        this.batchModeBtn = document.getElementById('batchModeBtn');

        // Batch elements
        this.batchFileList = document.getElementById('batchFileList');
        this.fileCount = document.getElementById('fileCount');
        this.fileListItems = document.getElementById('fileListItems');
        this.addMoreFilesBtn = document.getElementById('addMoreFilesBtn');
        this.clearFilesBtn = document.getElementById('clearFilesBtn');
        this.processBatchBtn = document.getElementById('processBatchBtn');

        // Batch progress
        this.batchProgress = document.getElementById('batchProgress');
        this.progressFill = document.getElementById('progressFill');
        this.batchProgressText = document.getElementById('batchProgressText');

        // Batch results
        this.batchResultsSection = document.getElementById('batchResultsSection');
        this.batchResultCount = document.getElementById('batchResultCount');
        this.batchResultsBody = document.getElementById('batchResultsBody');
        this.exportBatchBtn = document.getElementById('exportBatchBtn');
        this.newBatchBtn = document.getElementById('newBatchBtn');

        // Nav Buttons
        this.navDashboardBtn = document.getElementById('navDashboardBtn');
        this.navResultsBtn = document.getElementById('navResultsBtn');
        this.navHistoryBtn = document.getElementById('navHistoryBtn');


        // History Page Elements
        this.historyPageSection = document.getElementById('historyPageSection');
        this.historyBackBtn = document.getElementById('historyBackBtn');
        this.fullHistoryBody = document.getElementById('fullHistoryBody');
        this.fullHistoryEmpty = document.getElementById('fullHistoryEmpty');
        this.clearFullHistoryBtn = document.getElementById('clearFullHistoryBtn');
        this.backToDashBtn = document.getElementById('backToDashBtn');
        this.batchBackBtn = document.getElementById('batchBackBtn');

        // Modal elements
        this.viewEditModal = document.getElementById('viewEditModal');
        this.modalTitle = document.getElementById('modalTitle');
        this.closeModalBtn = document.getElementById('closeModalBtn');
        this.saveModalBtn = document.getElementById('saveModalBtn');
        this.cancelModalBtn = document.getElementById('cancelModalBtn');
        this.currentEditIndex = null; // Track which batch result is being edited

        // Cancel button
        this.cancelProcessBtn = document.getElementById('cancelProcessBtn');

        // Recent files elements
        this.recentFilesSection = document.getElementById('recentFilesSection');
        this.recentFilesList = document.getElementById('recentFilesList');
        this.clearRecentBtn = document.getElementById('clearRecentBtn');
        this.recentEmptyState = document.getElementById('recentEmptyState');
        this.navHistoryBtn = document.getElementById('navHistoryBtn');

        // Dynamic Results Elements
        this.resultsSection = document.getElementById('resultsSection');
        this.resultsContainer = document.getElementById('resultsContainer');
        this.rawResultsArea = document.getElementById('rawResultsArea');
        this.dynamicResultsArea = document.getElementById('dynamicResultsArea'); // Legacy compatibility
        this.dynamicSectionsContainer = document.getElementById('dynamicSectionsContainer');

        // Result fields are now dynamic cards
        this.resultFields = {};
        this.modalFields = {};

        // Raw Text Modal Elements
        this.rawTextModal = document.getElementById('rawTextModal');
        this.rawtextContent = document.getElementById('rawtextContent');
        this.viewRawTextBtn = document.getElementById('viewRawTextBtn');
        this.closeRawTextBtn = document.getElementById('closeRawTextBtn');
        this.closeRawTextModalBtn = document.getElementById('closeRawTextModalBtn');
        this.copyRawTextBtn = document.getElementById('copyRawTextBtn');
        this.newScanBtn = document.getElementById('newScanBtn');

        // Feedback/Error Toast
        this.extractionFeedback = document.getElementById('extractionFeedback');
        this.feedbackContent = document.getElementById('feedbackContent');
    }

    bindEvents() {
        // File selection
        if (this.selectBtn) {
            this.selectBtn.addEventListener('click', () => this.selectFile());
        } else {
            console.error('selectBtn element not found!');
        }

        // Navigation Back Buttons (Ensure safety)
        // Navigation Back Buttons (Ensure safety)
        if (this.backToDashBtn) this.backToDashBtn.addEventListener('click', () => this.showDashboard());
        if (this.batchBackBtn) this.batchBackBtn.addEventListener('click', () => this.showDashboard());
        if (this.historyBackBtn) this.historyBackBtn.addEventListener('click', () => this.showDashboard());

        // Drag and drop
        this.dropZone.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.dropZone.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.dropZone.addEventListener('drop', (e) => this.handleDrop(e));

        // Allow editing of extracted fields (handled by dynamic onchange)
        // No longer need manual loop for hardcoded fields

        // Mode toggle
        this.singleModeBtn.addEventListener('click', () => this.setMode(false));
        this.batchModeBtn.addEventListener('click', () => this.setMode(true));

        // Batch controls
        this.addMoreFilesBtn.addEventListener('click', () => this.addMoreFiles());
        this.clearFilesBtn.addEventListener('click', () => this.clearBatchFiles());
        this.processBatchBtn.addEventListener('click', () => this.processBatch());
        this.exportBatchBtn.addEventListener('click', () => this.exportBatchResults());
        this.newBatchBtn.addEventListener('click', () => this.startNewBatch());

        // Modal controls
        this.closeModalBtn.addEventListener('click', () => this.closeModal());
        this.cancelModalBtn.addEventListener('click', () => this.closeModal());
        this.saveModalBtn.addEventListener('click', () => this.saveModalChanges());

        // Cancel button
        this.cancelProcessBtn.addEventListener('click', () => this.cancelProcessing());

        // Recent files controls
        this.clearRecentBtn.addEventListener('click', () => this.clearRecentFiles());

        // New Scan link
        if (this.newScanBtn) {
            this.newScanBtn.addEventListener('click', () => this.showDashboard());
        }

        if (this.navHistoryBtn) {
            this.navHistoryBtn.addEventListener('click', () => {
                this.showHistoryPage();
            });
        }

        // Dashboard Navigation
        if (this.navDashboardBtn) {
            this.navDashboardBtn.addEventListener('click', () => {
                this.showDashboard();
            });
        }

        // Results Navigation
        if (this.navResultsBtn) {
            this.navResultsBtn.addEventListener('click', () => {
                if (this.currentExtractedData || this.batchResults.length > 0) {
                    // Ensure the right section is visible
                    if (this.isBatchMode && this.batchResults.length > 0) {
                        this.batchResultsSection.style.display = 'block';
                        this.resultsSection.style.display = 'none';
                        this.batchResultsSection.scrollIntoView({ behavior: 'smooth' });
                    } else if (this.currentExtractedData) {
                        this.resultsSection.style.display = 'block';
                        this.batchResultsSection.style.display = 'none';
                        this.resultsSection.scrollIntoView({ behavior: 'smooth' });
                    }
                } else {
                    // If no data, maybe scroll to dropzone
                    this.dropZone.scrollIntoView({ behavior: 'smooth' });
                }
            });
        }

        // Navigation Back Buttons (Scroll to top)
        if (this.backToDashBtn) {
            this.backToDashBtn.addEventListener('click', () => this.showDashboard());
        }
        if (this.batchBackBtn) {
            this.batchBackBtn.addEventListener('click', () => this.showDashboard());
        }

        // Close modal when clicking outside
        this.viewEditModal.addEventListener('click', (e) => {
            if (e.target === this.viewEditModal) {
                this.closeModal();
            }
        });

        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (this.viewEditModal.style.display !== 'none') this.closeModal();
                if (this.rawTextModal.style.display !== 'none') this.closeRawTextModal();
            }
        });

        // Raw Text Modal Events
        if (this.viewRawTextBtn) {
            this.viewRawTextBtn.addEventListener('click', () => this.showRawTextModal());
        }
        if (this.closeRawTextBtn) {
            this.closeRawTextBtn.addEventListener('click', () => this.closeRawTextModal());
        }
        if (this.closeRawTextModalBtn) {
            this.closeRawTextModalBtn.addEventListener('click', () => this.closeRawTextModal());
        }
        if (this.copyRawTextBtn) {
            this.copyRawTextBtn.addEventListener('click', () => {
                const text = this.rawtextContent.textContent;
                navigator.clipboard.writeText(text).then(() => {
                    const originalText = this.copyRawTextBtn.textContent;
                    this.copyRawTextBtn.textContent = 'Copied!';
                    setTimeout(() => {
                        this.copyRawTextBtn.textContent = originalText;
                    }, 2000);
                });
            });
        }

        // Close Raw Text Modal when clicking outside
        this.rawTextModal.addEventListener('click', (e) => {
            if (e.target === this.rawTextModal) {
                this.closeRawTextModal();
            }
        });
    }

    showRawTextModal() {
        console.log('View Raw Text Clicked');
        console.log('Current Text Length:', this.currentExtractedText ? this.currentExtractedText.length : 'null');

        if (this.currentExtractedText) {
            this.rawtextContent.textContent = this.currentExtractedText;

            // Force Styles to Ensure Visibility
            Object.assign(this.rawTextModal.style, {
                display: 'flex',
                position: 'fixed',
                top: '0',
                left: '0',
                width: '100vw',
                height: '100vh',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                zIndex: '100000', // Ultra high
                justifyContent: 'center',
                alignItems: 'center'
            });

            document.body.style.overflow = 'hidden';
        } else {
            console.error('No raw text to show');
            this.showError('No raw text available. Please process a document first.');
        }
    }

    closeRawTextModal() {
        this.rawTextModal.style.display = 'none';
        document.body.style.overflow = '';
    }

    setMode(isBatch) {
        this.isBatchMode = isBatch;

        // Update button states
        this.singleModeBtn.classList.toggle('active', !isBatch);
        this.batchModeBtn.classList.toggle('active', isBatch);

        // Update drop zone text
        this.dropZoneTitle.textContent = isBatch ?
            'Drag & Drop Multiple Files Here' :
            'Drag & Drop Files Here';

        // Reset views
        this.resultsSection.style.display = 'none';
        this.batchResultsSection.style.display = 'none';

        if (!isBatch) {
            this.batchFileList.style.display = 'none';
            this.batchFiles = [];
        }
    }

    async selectFile() {
        try {
            // Check if electronAPI is available
            if (!window.electronAPI) {
                throw new Error('Electron API is not available. Please make sure the application is running in Electron.');
            }

            if (this.isBatchMode) {
                const filePaths = await window.electronAPI.selectFiles();
                if (filePaths && filePaths.length > 0) {
                    this.addFilesToBatch(filePaths);
                }
            } else {
                const filePath = await window.electronAPI.selectFile();
                if (filePath) {
                    await this.processFile(filePath);
                }
            }
        } catch (error) {
            console.error('File selection error:', error);
            this.showError('File selection failed: ' + error.message);
        }
    }

    async addMoreFiles() {
        try {
            if (!window.electronAPI) {
                throw new Error('Electron API is not available. Please make sure the application is running in Electron.');
            }
            const filePaths = await window.electronAPI.selectFiles();
            if (filePaths && filePaths.length > 0) {
                this.addFilesToBatch(filePaths);
            }
        } catch (error) {
            console.error('Add more files error:', error);
            this.showError('File selection failed: ' + error.message);
        }
    }

    addFilesToBatch(filePaths) {
        // Add new files, avoiding duplicates
        filePaths.forEach(path => {
            if (!this.batchFiles.includes(path)) {
                this.batchFiles.push(path);
            }
        });

        this.updateBatchFileList();
    }

    updateBatchFileList() {
        this.fileCount.textContent = this.batchFiles.length;
        this.fileListItems.innerHTML = '';

        this.batchFiles.forEach((filePath, index) => {
            const fileName = filePath.split(/[/\\]/).pop();
            const extension = fileName.split('.').pop().toLowerCase();
            const icon = extension === 'pdf' ? '📄' : '🖼️';

            const li = document.createElement('li');
            li.innerHTML = `
                <div class="file-name">
                    <span class="file-icon">${icon}</span>
                    <span title="${filePath}">${fileName}</span>
                </div>
                <button class="remove-file-btn" data-index="${index}" title="Remove file">✕</button>
            `;
            this.fileListItems.appendChild(li);
        });

        // Bind remove buttons
        this.fileListItems.querySelectorAll('.remove-file-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                this.batchFiles.splice(index, 1);
                this.updateBatchFileList();
            });
        });

        // Show/hide batch file list
        this.batchFileList.style.display = this.batchFiles.length > 0 ? 'block' : 'none';
        this.processBatchBtn.disabled = this.batchFiles.length === 0;
    }

    clearBatchFiles() {
        this.batchFiles = [];
        this.updateBatchFileList();
    }

    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        this.dropZone.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        this.dropZone.classList.remove('dragover');
    }

    async handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        this.dropZone.classList.remove('dragover');

        const files = Array.from(e.dataTransfer.files);

        if (this.isBatchMode) {
            const filePaths = files.map(f => f.path);
            this.addFilesToBatch(filePaths);
        } else {
            if (files.length > 0) {
                await this.processFile(files[0].path);
            }
        }
    }

    async processFile(filePath) {
        try {
            this.isProcessing = true;
            this.processingCancelled = false;
            this.showProcessingState();

            // Scan the document
            this.updateProcessingStatus('Initializing scanner...');

            // Check for cancellation during scanning
            const extractedText = await this.scanner.scanFile(filePath, (status) => {
                if (this.processingCancelled) {
                    throw new Error('Processing cancelled by user');
                }
                this.updateProcessingStatus(status);
            });

            if (this.processingCancelled) {
                throw new Error('Processing cancelled by user');
            }

            // STEP 1: Store raw OCR text unmodified (Raw Text → Memory)
            this.currentExtractedText = extractedText;
            console.log('=== RAW OCR TEXT STORED ===');
            console.log('Length:', extractedText.length);

            // STEP 2: Apply NLP post-processing (Memory → NLP Processing)
            this.updateProcessingStatus('Applying medical NER and entity separation...');
            const nlpResult = this.nlpProcessor.processText(extractedText);

            console.log('=== NLP PROCESSING COMPLETE ===');
            console.log('Overall Confidence:', nlpResult.metadata.confidence.overall + '%');
            console.log('Entities extracted:', nlpResult.entities);

            // STEP 3: Map NLP entities to extraction format
            this.updateProcessingStatus('Mapping entities to structured format...');
            const extractedData = this.mapNLPEntitiesToFormat(nlpResult);

            // Store for display
            this.currentExtractedData = extractedData;
            this.currentNLPResult = nlpResult; // Store full NLP result for reference

            // Add to recent files
            this.addToRecentFiles(filePath, extractedData, 'success');

            // Show results with feedback
            this.showResults(extractedData, extractedText);
            this.showExtractionFeedback(extractedData, filePath);

            this.isProcessing = false;

        } catch (error) {
            this.isProcessing = false;
            console.error('Processing error:', error);

            if (error.message === 'Processing cancelled by user') {
                this.showCancellationFeedback();
            } else {
                this.addToRecentFiles(filePath, null, 'error', error.message);
                this.showErrorFeedback(error.message, filePath);
            }

            this.hideProcessingState();
        }
    }

    // Cancel processing
    cancelProcessing() {
        if (this.isProcessing) {
            this.processingCancelled = true;
            this.updateProcessingStatus('Cancelling...');
        }
    }

    /**
     * Map NLP processor entities to format expected by UI
     * Converts NLP result structure to legacy extraction format with confidence
     */
    mapNLPEntitiesToFormat(nlpResult) {
        const { entities, rawText, metadata } = nlpResult;

        // Create extraction data object with confidence metadata
        const extractedData = {
            // Patient information
            name: entities.patient.name.value,
            dateOfBirth: entities.patient.dob.value,
            age: entities.patient.age.value,
            nationality: entities.patient.nationality.value,
            medicalRecordNumber: entities.patient.mrn.value,
            phone: entities.patient.phone?.value,
            address: entities.patient.address?.value,

            // Clinical Diagnosis & Allergies
            condition: entities.diagnosis?.value,
            allergies: entities.allergies?.value,

            // Healthcare provider info
            physician: entities.physician.value,

            // Insurance
            insuranceId: entities.insurance.value,

            // Medications - preserve structure for UI grid
            medications: {
                items: entities.medications.map(m => {
                    // Smart join for instructions
                    let fullInstructions = m.instructions?.value || '';
                    if (m.dosage?.value && !fullInstructions.includes(m.dosage.value)) {
                        fullInstructions = (m.dosage.value + ', ' + fullInstructions).trim();
                    }

                    return {
                        drug: m.drug.value,
                        instructions: fullInstructions,
                        purpose: m.purpose?.value || '',
                        // Use drug name confidence as the item's primary confidence score
                        confidence: m.drug.confidence || 0
                    };
                }),
                text: this.formatMedicationsWithConfidence(entities.medications) // Backward compat
            },

            // Pharmacy
            pharmacyInfo: entities.pharmacy.value ? {
                name: entities.pharmacy.value,
                confidence: entities.pharmacy.confidence
            } : null,

            // Metadata for tracking
            _nlpMetadata: {
                overallConfidence: metadata.confidence.overall,
                fieldConfidence: metadata.confidence.byField,
                processingDate: metadata.processingDate,
                rawTextLength: metadata.textLength
            },

            // Store confidence scores per field for UI display
            _confidence: {
                name: entities.patient.name.confidence,
                dateOfBirth: entities.patient.dob.confidence,
                age: entities.patient.age.confidence,
                nationality: entities.patient.nationality.confidence,
                medicalRecordNumber: entities.patient.mrn.confidence,
                phone: entities.patient.phone?.confidence,
                address: entities.patient.address?.confidence,
                condition: entities.diagnosis?.confidence,
                allergies: entities.allergies?.confidence,
                physician: entities.physician.confidence,
                insuranceId: entities.insurance.confidence,
                pharmacyInfo: entities.pharmacy.confidence
            }
        };

        console.log('=== MAPPED EXTRACTION DATA ===');
        console.log('Name:', extractedData.name, `(${extractedData._confidence.name}%)`);
        console.log('DOB:', extractedData.dateOfBirth, `(${extractedData._confidence.dateOfBirth}%)`);
        console.log('Age:', extractedData.age, `(${extractedData._confidence.age}%)`);
        console.log('Medications:', extractedData.medications);

        return extractedData;
    }

    /**
     * Format medications array with confidence scores
     */
    formatMedicationsWithConfidence(medications) {
        if (!medications || medications.length === 0) {
            return null;
        }

        const formatted = medications.map(med => {
            const parts = [];

            // Drug name
            if (med.drug.value) {
                parts.push(`${med.drug.value} [${med.drug.confidence}%]`);
            }

            // Dosage
            if (med.dosage.value) {
                parts.push(`${med.dosage.value} [${med.dosage.confidence}%]`);
            }

            // Instructions
            if (med.instructions.value) {
                parts.push(`${med.instructions.value} [${med.instructions.confidence}%]`);
            }

            // Purpose
            if (med.purpose.value) {
                parts.push(`for ${med.purpose.value} [${med.purpose.confidence}%]`);
            }

            return parts.join(' - ');
        });

        return formatted.join('\n');
    }

    // Show extraction feedback based on results
    showExtractionFeedback(extractedData, filePath) {
        const fileName = filePath.split(/[/\\]/).pop();
        const stats = extractedData._extractionStats || this.calculateStats(extractedData);

        let feedbackType = 'success';
        let icon = '✅';
        let title = 'Extraction Complete';
        let message = '';
        let details = [];

        // Determine feedback type based on extraction quality
        if (stats.fieldsFound === 0) {
            feedbackType = 'error';
            icon = '❌';
            title = 'Extraction Failed';
            message = 'No information could be extracted from this document. The document may be damaged, low quality, or in an unsupported format.';
        } else if (stats.confidence < 30) {
            feedbackType = 'warning';
            icon = '⚠️';
            title = 'Low Extraction Confidence';
            message = `Only ${stats.fieldsFound} field(s) found. Please review and manually enter missing information.`;
            details = stats.warnings || [];
        } else if (stats.confidence < 60) {
            feedbackType = 'info';
            icon = 'ℹ️';
            title = 'Partial Extraction';
            message = `${stats.fieldsFound} fields extracted. Some fields may need manual review.`;
            details = stats.warnings || [];
        } else {
            message = `Successfully extracted ${stats.fieldsFound} fields from "${fileName}".`;
        }

        this.displayFeedback(feedbackType, icon, title, message, details, stats.confidence);
    }

    // Show error feedback
    showErrorFeedback(errorMessage, filePath) {
        const fileName = filePath ? filePath.split(/[/\\]/).pop() : 'document';

        let title = 'Processing Failed';
        let message = errorMessage;
        let details = [];

        // Provide helpful suggestions based on error type
        if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
            details.push('Try processing a smaller or lower resolution image');
            details.push('The document may be too complex for OCR');
        } else if (errorMessage.includes('PDF') || errorMessage.includes('pdf')) {
            details.push('Ensure the PDF is not password protected');
            details.push('Try converting the PDF to images first');
        } else if (errorMessage.includes('format') || errorMessage.includes('unsupported')) {
            details.push('Supported formats: PDF, PNG, JPG, JPEG, BMP, TIFF, GIF, WEBP');
        } else {
            details.push('Try re-scanning the document');
            details.push('Ensure the document is clearly visible and not blurry');
        }

        this.displayFeedback('error', '❌', title, message, details);
    }

    // Show cancellation feedback
    showCancellationFeedback() {
        this.displayFeedback('info', '🛑', 'Processing Cancelled', 'The document processing was cancelled.', [
            'You can select a new file to process',
            'Recent files are saved in history'
        ]);
    }

    // Display feedback in UI
    displayFeedback(type, icon, title, message, details = [], confidence = null) {
        if (!this.extractionFeedback || !this.feedbackContent) {
            console.warn('Feedback elements missing, logging to console:', { type, title, message });
            return;
        }

        this.extractionFeedback.className = `extraction-feedback ${type}`;

        let html = `
            <div class="feedback-icon">${icon}</div>
            <div class="feedback-text">
                <h4>${title}</h4>
                <p>${message}</p>`;

        if (details && details.length > 0) {
            html += '<ul>';
            details.forEach(detail => {
                html += `<li>${detail}</li>`;
            });
            html += '</ul>';
        }

        if (confidence !== null && confidence !== undefined) {
            const confidenceClass = confidence >= 60 ? 'high' : (confidence >= 30 ? 'medium' : 'low');
            html += `
                <div class="confidence-bar">
                    <div class="confidence-fill ${confidenceClass}" style="width: ${confidence}%"></div>
                </div>
                <small style="color: #888; margin-top: 4px; display: block;">Extraction Confidence: ${confidence}%</small>`;
        }

        html += '</div>';

        this.feedbackContent.innerHTML = html;
        this.extractionFeedback.style.display = 'block';
    }

    // NEW PIPELINE STAGE: NLP Cleaning & Normalization
    processNLP(text) {
        console.log('=== NLP CLEANING STAGE ===');
        if (!text) return '';

        // 1. Basic OCR Junk Removal
        let cleaned = text
            .replace(/[|\\_~^]/g, ' ')             // Remove common OCR "line" noise
            .replace(/[•●▪▫◦]/g, ' ')              // Remove bullet artifacts
            .replace(/(?:\s\.\s)+/g, ' ')          // Remove random floating dots
            .replace(/[ \t]{2,}/g, ' ')            // Collapse multiple horizontal spaces (preserve newlines)
            .trim();

        // 2. Use Compromise for normalization if available
        if (typeof nlp !== 'undefined') {
            try {
                let doc = nlp(cleaned);

                // Normalization: 
                // - Normalize whitespace
                // - Normalize contractions (e.g., "don't" -> "do not" - helps with regex)
                // - DO NOT normalize case yet as medical names/drugs are case sensitive
                doc.contractions().expand();

                // Remove generic OCR artifacts that look like punctuation
                doc.match('#Punctuation').filter(p => /^[\.\,\:\;]$/.test(p.text()) === false).remove();

                cleaned = doc.text();

                console.log('NLP Normalization & Noise removal complete');
            } catch (e) {
                console.error('NLP processing error:', e);
            }
        }

        return cleaned;
    }

    // Hide feedback
    hideFeedback() {
        if (this.extractionFeedback) {
            this.extractionFeedback.style.display = 'none';
        }
    }

    // Calculate stats for extracted data
    calculateStats(extractedData) {
        const criticalFields = ['name', 'dateOfBirth', 'medications', 'diagnosis', 'allergies'];
        const allFields = Object.keys(extractedData).filter(k => !k.startsWith('_'));

        let fieldsFound = 0;
        let criticalFound = 0;
        const warnings = [];

        for (const field of allFields) {
            if (extractedData[field]) fieldsFound++;
        }

        for (const field of criticalFields) {
            if (extractedData[field]) {
                criticalFound++;
            } else {
                warnings.push(`Critical field "${field}" not found`);
            }
        }

        const criticalScore = (criticalFound / criticalFields.length) * 60;
        const totalScore = (fieldsFound / allFields.length) * 40;
        const confidence = Math.round(criticalScore + totalScore);

        return { fieldsFound, fieldsTotal: allFields.length, confidence, warnings };
    }

    // ==================== RECENT FILES METHODS ====================

    loadRecentFiles() {
        try {
            const saved = localStorage.getItem('recentFiles');
            if (saved) {
                this.recentFiles = JSON.parse(saved);
                this.updateRecentFilesUI();
            }
        } catch (error) {
            console.error('Error loading recent files:', error);
            this.recentFiles = [];
        }
    }

    saveRecentFiles() {
        try {
            localStorage.setItem('recentFiles', JSON.stringify(this.recentFiles));
        } catch (error) {
            console.error('Error saving recent files:', error);
        }
    }

    addToRecentFiles(filePath, data, status, errorMessage = null) {
        const fileName = filePath.split(/[/\\]/).pop();
        const timestamp = new Date().toISOString();

        // Remove if already exists
        this.recentFiles = this.recentFiles.filter(f => f.filePath !== filePath);

        // Add to beginning
        this.recentFiles.unshift({
            filePath,
            fileName,
            timestamp,
            status,
            errorMessage,
            extractedName: data?.name || null
        });

        // Keep only maxRecentFiles
        if (this.recentFiles.length > this.maxRecentFiles) {
            this.recentFiles = this.recentFiles.slice(0, this.maxRecentFiles);
        }

        this.saveRecentFiles();
        this.updateRecentFilesUI();
    }

    updateRecentFilesUI() {
        if (this.recentFiles.length === 0) {
            this.recentFilesSection.style.display = 'none';
            if (this.recentEmptyState) this.recentEmptyState.style.display = 'flex';
            return;
        }

        this.recentFilesSection.style.display = 'block';
        if (this.recentEmptyState) this.recentEmptyState.style.display = 'none';
        this.recentFilesList.innerHTML = '';

        this.recentFiles.forEach((file, index) => {
            const li = document.createElement('li');
            li.dataset.index = index;

            const extension = file.fileName.split('.').pop().toLowerCase();
            const icon = extension === 'pdf' ? '📄' : '🖼️';
            const date = new Date(file.timestamp);
            const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            const statusClass = file.status === 'success' ? '' : 'error';
            const statusText = file.status === 'success' ?
                (file.extractedName || 'Processed') :
                'Failed';

            li.innerHTML = `
                <div class="recent-file-info">
                    <span class="recent-file-icon">${icon}</span>
                    <div class="recent-file-details">
                        <div class="recent-file-name" title="${file.filePath}">${file.fileName}</div>
                        <div class="recent-file-date">${dateStr}</div>
                    </div>
                </div>
                <span class="recent-file-status ${statusClass}">${statusText}</span>
            `;

            li.addEventListener('click', () => this.processRecentFile(file.filePath));
            this.recentFilesList.appendChild(li);
        });
    }

    async processRecentFile(filePath) {
        // Check if file still exists
        if (!this.isBatchMode) {
            await this.processFile(filePath);
        }
    }

    clearRecentFiles() {
        this.recentFiles = [];
        this.saveRecentFiles();
        this.updateRecentFilesUI();
    }

    showProcessingState() {
        this.processingSection.style.display = 'block';
        this.resultsSection.style.display = 'none';
        this.hideFeedback();

        // Show cancel button for single file processing
        if (!this.isBatchMode) {
            this.cancelProcessBtn.style.display = 'inline-block';
        }
    }

    hideProcessingState() {
        this.processingSection.style.display = 'none';
        this.cancelProcessBtn.style.display = 'none';
    }

    updateProcessingStatus(status) {
        this.processingStatus.textContent = status;
    }

    // Navigation Helper
    showDashboard() {
        this.updateSidebarState('navDashboardBtn');
        // Scroll to top to show dashboard
        window.scrollTo({ top: 0, behavior: 'smooth' });

        const contentGrid = document.querySelector('.content-grid');
        if (contentGrid) contentGrid.style.display = 'grid';

        if (this.uploadSection) this.uploadSection.style.display = 'block';
        if (this.historyPageSection) this.historyPageSection.style.display = 'none';
        if (this.resultsSection) this.resultsSection.style.display = 'none';
        if (this.batchResultsSection) this.batchResultsSection.style.display = 'none';

        // Clear previous results from UI if necessary
        // (Decision: We keep this.currentExtractedData so "Results" tab still works 
        // until a new file is processed, but the dashboard shows the upload zone)
    }

    showHistoryPage() {
        this.updateSidebarState('navHistoryBtn');
        this.hideProcessingState();

        // Hide other views
        const contentGrid = document.querySelector('.content-grid');
        if (contentGrid) contentGrid.style.display = 'none';
        if (this.resultsSection) this.resultsSection.style.display = 'none';
        if (this.batchResultsSection) this.batchResultsSection.style.display = 'none';

        // Show History Page
        if (this.historyPageSection) {
            this.historyPageSection.style.display = 'block';
            this.renderFullHistory();
        }
    }

    updateSidebarState(activeId) {
        // IDs of all sidebar buttons
        const navIds = ['navDashboardBtn', 'navResultsBtn', 'navHistoryBtn'];

        navIds.forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                if (id === activeId) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            }
        });
    }

    renderFullHistory() {
        if (!this.fullHistoryBody) return;
        this.fullHistoryBody.innerHTML = '';

        if (this.recentFiles.length === 0) {
            this.fullHistoryEmpty.style.display = 'block';
            return;
        }
        this.fullHistoryEmpty.style.display = 'none';

        this.recentFiles.forEach((file, index) => {
            const tr = document.createElement('tr');

            const extension = file.fileName.split('.').pop().toLowerCase();
            const icon = extension === 'pdf' ? '📄 PDF' : '🖼️ Image';
            const date = new Date(file.timestamp);
            const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            const statusBadge = file.status === 'success'
                ? '<span class="badge success">Success</span>'
                : '<span class="badge error" style="background:#fee2e2; color:#dc2626;">Failed</span>';

            tr.innerHTML = `
                <td>${icon}</td>
                <td title="${file.filePath}">${file.fileName}</td>
                <td>${dateStr}</td>
                <td>${file.extractedName || '-'}</td>
                <td>${statusBadge}</td>
                <td>
                    <button class="btn-text small reprocess-btn" data-path="${file.filePath}">Reprocess</button>
                </td>
            `;
            this.fullHistoryBody.appendChild(tr);
        });

        // Bind reprocess buttons
        this.fullHistoryBody.querySelectorAll('.reprocess-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const filePath = e.target.dataset.path;
                this.processFile(filePath); // This will take user to results view
            });
        });

        // Bind clear button
        if (this.clearFullHistoryBtn) {
            // Clone node to remove old listeners
            const newBtn = this.clearFullHistoryBtn.cloneNode(true);
            this.clearFullHistoryBtn.parentNode.replaceChild(newBtn, this.clearFullHistoryBtn);
            this.clearFullHistoryBtn = newBtn;

            this.clearFullHistoryBtn.addEventListener('click', () => {
                if (confirm('Are you sure you want to clear all history?')) {
                    this.clearRecentFiles();
                    this.renderFullHistory();
                }
            });
        }
    }

    showResults(extractedData, extractedText) {
        this.updateSidebarState('navResultsBtn');
        this.hideProcessingState();

        // Ensure dashboard grid is visible
        const contentGrid = document.querySelector('.content-grid');
        if (contentGrid) contentGrid.style.display = 'grid';

        // Switch view to results
        if (this.uploadSection) this.uploadSection.style.display = 'none';
        if (this.resultsSection) this.resultsSection.style.display = 'block';
        if (this.resultsContainer) this.resultsContainer.style.display = 'flex';

        // Populate raw text
        this.rawResultsArea.textContent = extractedText;

        // Store current extraction state
        this.currentExtractedData = extractedData;
        this.currentExtractedText = extractedText;

        // Render universal dynamic UI
        this.renderUniversalDynamicUI(extractedData);

        this.exportBtn.disabled = false;
    }

    renderUniversalDynamicUI(data, containerId = 'dynamicSectionsContainer') {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = '';

        // 1. Patient Identification (Key-Value Cards)
        const patientFields = {
            'Full Name': data.name,
            'Date of Birth': data.dateOfBirth,
            'Age': data.age,
            'Medical Record #': data.medicalRecordNumber,
            'Insurance ID': data.insuranceId,
            'Phone': data.phone,
            'Address': data.address,
            'Nationality': data.nationality
        };
        this.addDynamicSection(container, 'Patient Identification', patientFields, 'kv-grid', 'user-circle', data);

        // 2. Clinical Findings (List Cards)
        if (data.condition) {
            this.addDynamicSection(container, 'Clinical Findings & Conditions', { 'Condition / Diagnosis': data.condition }, 'text-block', 'stethoscope', data);
        }
        if (data.allergies) {
            this.addDynamicSection(container, 'Allergies & Sensitivities', { 'Allergies': data.allergies }, 'text-block', 'exclamation-triangle', data);
        }
        if (data.vitalSigns) {
            this.addDynamicSection(container, 'Vital Signs & Measurements', { 'Vital Signs': data.vitalSigns }, 'text-block', 'heartbeat', data);
        }

        // 3. Medication Management (Table Cards)
        if (data.medications && data.medications.items) {
            this.addMedicationSection(container, data.medications.items);
        }

        // 4. Pharmacy & Facilities
        if (data.pharmacyInfo) {
            this.addDynamicSection(container, 'Pharmacy Information', {
                'Pharmacy Name': data.pharmacyInfo.name,
                'Address': data.pharmacyInfo.address,
                'Phone': data.pharmacyInfo.phone
            }, 'kv-grid', 'hospital', data);
        }

        // 5. Provider Info
        if (data.physician) {
            this.addDynamicSection(container, 'Assigned Physician', { 'Physician Name': data.physician }, 'kv-grid', 'user-md', data);
        }
    }

    addDynamicSection(container, title, fields, type, icon, sourceData = null) {
        const section = document.createElement('div');
        section.className = 'section-card adaptive-section';

        let fieldsHtml = '';
        if (type === 'kv-grid') {
            fieldsHtml = `<div class="dynamic-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 15px;">`;
            for (const [label, value] of Object.entries(fields)) {
                const fieldKey = this.getFieldKeyFromLabel(label);

                // Get confidence from NLP metadata if available
                let confidenceHtml = '';
                if (sourceData && sourceData._confidence && sourceData._confidence[fieldKey] !== undefined) {
                    const confidence = sourceData._confidence[fieldKey];
                    if (confidence !== null && confidence !== undefined && !isNaN(confidence)) {
                        const level = confidence >= 80 ? 'high' : confidence >= 50 ? 'mid' : 'low';
                        confidenceHtml = `<span class="confidence-badge confidence-${level}" title="NLP Confidence: ${confidence}%">${Math.round(confidence)}%</span>`;
                    }
                } else if (sourceData && this.extractor && typeof this.extractor.calculateConfidence === 'function') {
                    // Fallback to old confidence calculation
                    try {
                        const confidence = this.extractor.calculateConfidence(fieldKey, value, this.currentExtractedText);
                        if (confidence !== null && confidence !== undefined && !isNaN(confidence)) {
                            const level = confidence > 80 ? 'high' : confidence > 50 ? 'mid' : 'low';
                            confidenceHtml = `<span class="confidence-badge confidence-${level}" title="Confidence: ${confidence}%">${Math.round(confidence)}%</span>`;
                        }
                    } catch (error) {
                        console.warn('Confidence calculation error:', error);
                    }
                }

                fieldsHtml += `
                    <div class="entity-card">
                        ${confidenceHtml}
                        <div class="entity-label">${label}</div>
                        <input type="text" class="entity-value" 
                               value="${value || '—'}" 
                               onchange="app.updateFieldData('${fieldKey}', this.value)">
                    </div>`;
            }
            fieldsHtml += `</div>`;
        } else if (type === 'text-block') {
            const label = Object.keys(fields)[0];
            const value = fields[label];
            const fieldKey = this.getFieldKeyFromLabel(label);
            fieldsHtml += `
                <div class="entity-card">
                    <div class="entity-label">${label}</div>
                    <textarea class="entity-value" rows="4" 
                              style="min-height: 100px; resize: vertical;"
                              onchange="app.updateFieldData('${fieldKey}', this.value)">${value || ''}</textarea>
                </div>`;
        }

        section.innerHTML = `
            <div class="section-title" style="margin-bottom: 20px; font-weight: 700; color: #1e293b; border-bottom: 1px solid #eee; padding-bottom: 10px;">
                <span class="section-icon" style="margin-right: 10px;"><i class="fas fa-${icon || 'file-medical'}"></i></span>
                ${title}
            </div>
            ${fieldsHtml}
        `;
        container.appendChild(section);
    }

    addMedicationSection(container, items) {
        const section = document.createElement('div');
        section.className = 'section-card';
        section.innerHTML = `
            <div class="section-title">
                <span class="section-icon"><i class="fas fa-pills"></i></span>
                Medication Management
            </div>
            <div class="med-grid"></div>
        `;
        container.appendChild(section);

        const grid = section.querySelector('.med-grid');
        items.forEach((item, index) => {
            const card = this.createMedicationCard(item, index);
            grid.appendChild(card);
        });
    }

    updateFieldData(field, value) {
        // If we are editing in a modal, use the modal's target data
        let target = this.currentExtractedData;
        if (this.currentEditIndex !== null && this.batchResults[this.currentEditIndex]) {
            target = this.batchResults[this.currentEditIndex].data;
        }

        if (target) {
            if (field.startsWith('pharmacy_')) {
                const subField = field.replace('pharmacy_', '');
                if (target.pharmacyInfo) target.pharmacyInfo[subField] = value;
            } else {
                target[field] = value;
            }
            console.log(`Updated ${field} to: ${value}`);
        }
    }

    getFieldKeyFromLabel(label) {
        const mapping = {
            'Full Name': 'name', 'Date of Birth': 'dateOfBirth', 'Age': 'age',
            'Nationality': 'nationality', 'Medical Record #': 'medicalRecordNumber',
            'Insurance ID': 'insuranceId', 'Allergies': 'allergies',
            'Vital Signs': 'vitalSigns', 'Physician': 'physician',
            'Pharmacy Name': 'pharmacy_name', 'Address': 'pharmacy_address', 'Phone': 'pharmacy_phone'
        };
        return mapping[label] || label.toLowerCase().replace(/\s/g, '_');
    }

    switchView(view) {
        if (!this.dynamicResultsArea || !this.rawResultsArea) {
            this.dynamicResultsArea = document.getElementById('dynamicResultsArea');
            this.rawResultsArea = document.getElementById('rawResultsArea');
            this.viewRawBtn = document.getElementById('viewRawBtn');
            this.viewMedBtn = document.getElementById('viewMedBtn');
        }

        if (view === 'raw') {
            this.dynamicResultsArea.style.display = 'none';
            this.rawResultsArea.style.display = 'block';
            this.viewRawBtn.classList.add('active');
            this.viewMedBtn.classList.remove('active');
        } else {
            this.dynamicResultsArea.style.display = 'block';
            this.rawResultsArea.style.display = 'none';
            this.viewRawBtn.classList.remove('active');
            this.viewMedBtn.classList.add('active');
        }
    }

    createMedicationCard(item, index) {
        const card = document.createElement('div');
        card.className = 'entity-card medication-entry';
        card.dataset.index = index;
        card.style.marginBottom = '20px';

        const confidence = item.confidence || 50;
        const level = confidence > 80 ? 'high' : confidence > 50 ? 'mid' : 'low';

        card.innerHTML = `
            <span class="confidence-badge confidence-${level}">${confidence}%</span>
            <div class="med-row" style="display: grid; grid-template-columns: 1.5fr 2fr 1.5fr; gap: 20px;">
                <div>
                    <label class="entity-label">Drug / Medication</label>
                    <input type="text" class="entity-value" 
                           value="${item.drug || ''}" 
                           onchange="app.updateMedData(${index}, 'drug', this.value)">
                </div>
                <div>
                    <label class="entity-label">Instructions / Dosage</label>
                    <textarea class="entity-value" rows="2" style="min-height: 50px;"
                           onchange="app.updateMedData(${index}, 'instructions', this.value)">${item.instructions || ''}</textarea>
                </div>
                <div>
                    <label class="entity-label">Purpose / Condition</label>
                    <input type="text" class="entity-value" 
                           value="${item.purpose || ''}" 
                           onchange="app.updateMedData(${index}, 'purpose', this.value)">
                </div>
            </div>
        `;

        return card;
    }

    updateMedData(index, field, value) {
        let target = this.currentExtractedData;
        if (this.currentEditIndex !== null && this.batchResults[this.currentEditIndex]) {
            target = this.batchResults[this.currentEditIndex].data;
        }

        if (target && target.medications && target.medications.items) {
            target.medications.items[index][field] = value;
            console.log(`Updated med[${index}].${field} to: ${value}`);
        }
    }

    updateExtractedData() {
        console.log('Data synchronization active.');
    }

    openViewEditModal(index) {
        const result = this.batchResults[index];
        if (!result || result.status !== 'success' || !result.data) return;

        this.currentEditIndex = index;
        this.modalTitle.textContent = `Patient Details - ${result.fileName}`;

        // DYNAMICALY RENDER ALL SECTIONS INTO MODAL
        this.renderUniversalDynamicUI(result.data, 'modalDynamicContainer');

        // Show modal
        this.viewEditModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }

    saveModalChanges() {
        // Since updateFieldData and updateMedData now sync in real-time to the batch record,
        // we just need to refresh the table and close.
        this.showBatchResults();
        this.closeModal();
    }

    async exportResults() {
        try {
            if (!this.currentExtractedData) {
                throw new Error('No data to export');
            }

            // Validate data before export
            const validation = this.exporter.validateData(this.currentExtractedData);

            if (validation.warnings.length > 0) {
                const warningMsg = 'Data validation warnings:\n' +
                    validation.warnings.join('\n') +
                    '\n\nProceed with export?';

                const result = await window.electronAPI.showMessage({
                    type: 'warning',
                    title: 'Data Validation',
                    message: warningMsg,
                    buttons: ['Cancel', 'Export Anyway']
                });

                if (result.response === 0) { // Cancel
                    return;
                }
            }

            // Get save location
            const savePath = await window.electronAPI.saveExcel(this.currentExtractedData);

            if (savePath) {
                this.exportBtn.disabled = true;
                this.exportBtn.textContent = 'Exporting...';

                // Use Node.js XLSX for better compatibility in Electron
                await this.exporter.exportToExcelNode(
                    this.currentExtractedData,
                    this.currentExtractedText,
                    savePath
                );

                await window.electronAPI.showMessage({
                    type: 'info',
                    title: 'Export Successful',
                    message: `Data exported successfully to:\n${savePath}`,
                    buttons: ['OK']
                });

                this.exportBtn.disabled = false;
                this.exportBtn.textContent = 'Export to Excel';
            }

        } catch (error) {
            console.error('Export error:', error);
            this.showError('Export failed: ' + error.message);
            this.exportBtn.disabled = false;
            this.exportBtn.textContent = 'Export to Excel';
        }
    }

    async showError(message) {
        await window.electronAPI.showMessage({
            type: 'error',
            title: 'Error',
            message: message,
            buttons: ['OK']
        });
    }

    // ==================== BATCH PROCESSING METHODS ====================

    async processBatch() {
        if (this.batchFiles.length === 0) {
            this.showError('No files selected for batch processing');
            return;
        }

        this.batchResults = [];
        this.isProcessing = true;
        this.processingCancelled = false;
        const totalFiles = this.batchFiles.length;

        // Show processing state
        this.showBatchProcessingState();

        for (let i = 0; i < this.batchFiles.length; i++) {
            // Check for cancellation
            if (this.processingCancelled) {
                this.batchResults.push({
                    filePath: this.batchFiles[i],
                    fileName: this.batchFiles[i].split(/[/\\]/).pop(),
                    data: null,
                    text: null,
                    status: 'cancelled',
                    error: 'Processing cancelled by user'
                });
                continue;
            }

            const filePath = this.batchFiles[i];
            const fileName = filePath.split(/[/\\]/).pop();

            // Update progress
            this.updateBatchProgress(i, totalFiles, fileName);

            try {
                // Scan the document
                const extractedText = await this.scanner.scanFile(filePath, (status) => {
                    if (this.processingCancelled) {
                        throw new Error('Processing cancelled by user');
                    }
                    this.processingStatus.textContent = `${fileName}: ${status}`;
                });

                if (this.processingCancelled) {
                    throw new Error('Processing cancelled by user');
                }

                // NEW PIPELINE STAGE: NLP Cleaning
                const cleanedText = this.processNLP(extractedText);

                // Extract information
                const extractedData = this.extractor.extractInformation(cleanedText);

                // Add to recent files
                this.addToRecentFiles(filePath, extractedData, 'success');

                // Store result
                this.batchResults.push({
                    filePath,
                    fileName,
                    data: extractedData,
                    text: extractedText,
                    status: 'success',
                    error: null
                });

            } catch (error) {
                console.error(`Error processing ${fileName}:`, error);
                const isCancelled = error.message === 'Processing cancelled by user';

                this.addToRecentFiles(filePath, null, isCancelled ? 'cancelled' : 'error', error.message);

                this.batchResults.push({
                    filePath,
                    fileName,
                    data: null,
                    text: null,
                    status: isCancelled ? 'cancelled' : 'error',
                    error: error.message
                });
            }
        }

        this.isProcessing = false;

        // Show batch results
        this.showBatchResults();
    }

    showBatchProcessingState() {
        this.processingSection.style.display = 'block';
        this.resultsSection.style.display = 'none';
        this.batchResultsSection.style.display = 'none';
        this.batchFileList.style.display = 'none';
        this.hideFeedback();

        this.processingTitle.textContent = 'Processing Batch...';
        this.batchProgress.style.display = 'block';
        this.cancelProcessBtn.style.display = 'inline-block';
    }

    updateBatchProgress(current, total, fileName) {
        const progress = ((current) / total) * 100;
        this.progressFill.style.width = `${progress}%`;
        this.batchProgressText.textContent = `${current} of ${total} files processed`;
        this.processingStatus.textContent = `Processing: ${fileName}`;
    }

    showBatchResults() {
        this.processingSection.style.display = 'none';
        this.batchProgress.style.display = 'none';
        this.batchResultsSection.style.display = 'block';
        this.cancelProcessBtn.style.display = 'none';

        const successCount = this.batchResults.filter(r => r.status === 'success').length;
        const cancelledCount = this.batchResults.filter(r => r.status === 'cancelled').length;
        this.batchResultCount.textContent = `${successCount} of ${this.batchResults.length}`;

        // Show feedback if some were cancelled
        if (cancelledCount > 0) {
            this.displayFeedback('info', '🛑', 'Batch Processing Stopped',
                `${cancelledCount} file(s) were not processed due to cancellation.`,
                [`${successCount} file(s) processed successfully`]);
        }

        // Populate results table
        this.batchResultsBody.innerHTML = '';

        this.batchResults.forEach((result, index) => {
            const tr = document.createElement('tr');

            if (result.status === 'success' && result.data) {
                tr.innerHTML = `
                    <td title="${result.filePath}">${result.fileName}</td>
                    <td>${result.data.name || '-'}</td>
                    <td>${result.data.dateOfBirth || '-'}</td>
                    <td>${result.data.age || '-'}</td>
                    <td>${result.data.nationality || '-'}</td>
                    <td>${result.data.contactNumber || '-'}</td>
                    <td class="status-success">✓ Success</td>
                    <td>
                        <button class="view-btn" data-index="${index}" title="View & Edit Details">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                <circle cx="12" cy="12" r="3"></circle>
                            </svg>
                            View
                        </button>
                    </td>
                `;
            } else if (result.status === 'cancelled') {
                tr.innerHTML = `
                    <td title="${result.filePath}">${result.fileName}</td>
                    <td colspan="5" style="color: #888;">Processing cancelled</td>
                    <td class="status-cancelled" style="color: #ff9800;">⏹ Cancelled</td>
                    <td>-</td>
                `;
            } else {
                tr.innerHTML = `
                    <td title="${result.filePath}">${result.fileName}</td>
                    <td colspan="5" style="color: #999;">${result.error || 'Processing failed'}</td>
                    <td class="status-error">✕ Error</td>
                    <td>-</td>
                `;
            }

            this.batchResultsBody.appendChild(tr);
        });

        // Bind view buttons
        this.batchResultsBody.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);
                this.openViewEditModal(index);
            });
        });
    }

    openViewEditModal(index) {
        const result = this.batchResults[index];
        if (!result || result.status !== 'success' || !result.data) return;

        this.currentEditIndex = index;
        if (this.modalTitle) this.modalTitle.textContent = `Patient Details - ${result.fileName}`;

        // Render universal dynamic UI into the modal container
        this.renderUniversalDynamicUI(result.data, 'modalDynamicContainer');

        // Show modal
        if (this.viewEditModal) {
            this.viewEditModal.style.display = 'flex';
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        }
    }

    closeModal() {
        if (this.viewEditModal) this.viewEditModal.style.display = 'none';
        this.currentEditIndex = null;
        document.body.style.overflow = ''; // Restore scrolling

        // No auto-refresh here to avoid overwriting ongoing main view edits
        // But we could trigger updateBatchResultsUI if needed
    }



    async exportBatchResults() {
        try {
            const successResults = this.batchResults.filter(r => r.status === 'success');

            if (successResults.length === 0) {
                this.showError('No successful results to export');
                return;
            }

            // Get save location
            const savePath = await window.electronAPI.saveExcel({});

            if (savePath) {
                this.exportBatchBtn.disabled = true;
                this.exportBatchBtn.textContent = 'Exporting...';

                // Export all results to a single Excel file
                await this.exporter.exportBatchToExcel(successResults, savePath);

                await window.electronAPI.showMessage({
                    type: 'info',
                    title: 'Export Successful',
                    message: `Batch data exported successfully!\n\n${successResults.length} records saved to:\n${savePath}`,
                    buttons: ['OK']
                });

                this.exportBatchBtn.disabled = false;
                this.exportBatchBtn.textContent = 'Export All to Excel';
            }

        } catch (error) {
            console.error('Batch export error:', error);
            this.showError('Batch export failed: ' + error.message);
            this.exportBatchBtn.disabled = false;
            this.exportBatchBtn.textContent = 'Export All to Excel';
        }
    }

    startNewBatch() {
        this.batchFiles = [];
        this.batchResults = [];
        this.updateBatchFileList();
        this.batchResultsSection.style.display = 'none';
        this.batchFileList.style.display = 'none';
    }

    // Real-time Clock
    startRealTimeClock() {
        const updateTime = () => {
            const now = new Date();
            const options = {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            };
            const timeString = now.toLocaleDateString('en-US', options);

            const clockElement = document.getElementById('realTimeClock');
            if (clockElement) {
                clockElement.textContent = timeString;
            }
        };

        // Update immediately then every second
        updateTime();
        setInterval(updateTime, 1000);
    }

    // Cleanup method
    async cleanup() {
        if (this.scanner) {
            await this.scanner.cleanup();
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new MedicalDocumentScannerApp();
});

// Cleanup when window is closed
window.addEventListener('beforeunload', () => {
    if (window.app) {
        window.app.cleanup();
    }
});