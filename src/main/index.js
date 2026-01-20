const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Import enhanced OCR services
const GeminiService = require('./geminiService');
const RxNormService = require('./rxnormService');
const OCREnhancer = require('./ocrEnhancer');
const config = require('./config');

// Initialize services
const geminiService = new GeminiService();
const rxnormService = new RxNormService();
const ocrEnhancer = new OCREnhancer();

let mainWindow;

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets', 'icon.png'), // Add your app icon
    show: false,
    autoHideMenuBar: true // Start with menu bar hidden
  });

  // Load the app
  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }
}

// This method will be called when Electron has finished initialization
if (app && typeof app.whenReady === 'function') {
  app.whenReady().then(createWindow);
} else {
  console.error('Electron `app` is undefined — ensure you run this with Electron (npm start or `electron .`), not `node`.');
  process.exit(1);
}

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Handle single file selection
ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'All Supported', extensions: ['pdf', 'png', 'jpg', 'jpeg', 'bmp', 'tiff', 'gif', 'webp'] },
      { name: 'PDF Files', extensions: ['pdf'] },
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'bmp', 'tiff', 'gif', 'webp'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// Handle multiple file selection for batch processing
ipcMain.handle('select-files', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'All Supported', extensions: ['pdf', 'png', 'jpg', 'jpeg', 'bmp', 'tiff', 'gif', 'webp'] },
      { name: 'PDF Files', extensions: ['pdf'] },
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'bmp', 'tiff', 'gif', 'webp'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths;
  }
  return [];
});

// Handle file save dialog for Excel export
ipcMain.handle('save-excel', async (event, data) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    filters: [
      { name: 'Excel Files', extensions: ['xlsx'] }
    ],
    defaultPath: `medical-scan-results-${new Date().toISOString().split('T')[0]}.xlsx`
  });

  if (!result.canceled && result.filePath) {
    return result.filePath;
  }
  return null;
});

// Handle showing message boxes
ipcMain.handle('show-message', async (event, options) => {
  return await dialog.showMessageBox(mainWindow, options);
});

// Handle PDF processing
ipcMain.handle('process-pdf', async (event, filePath) => {
  try {
    const fs = require('fs');
    const pdfParse = require('pdf-parse');

    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);

    return {
      success: true,
      text: data.text,
      pages: data.numpages
    };
  } catch (error) {
    console.error('PDF processing error:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle PDF with OCR (for image-based PDFs)
ipcMain.handle('process-pdf-with-ocr', async (event, filePath) => {
  try {
    const Tesseract = require('tesseract.js');
    const fs = require('fs');
    const path = require('path');
    const os = require('os');
    const sharp = require('sharp');
    const { createCanvas } = require('canvas');

    // Send progress
    const sendProgress = (progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('ocr-progress', progress);
      }
    };

    sendProgress({ status: 'Loading PDF...', progress: 0.1 });

    // Use pdf.js to render PDF pages to images
    const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

    // Read the PDF file
    const pdfData = new Uint8Array(fs.readFileSync(filePath));

    // Load the PDF document
    const loadingTask = pdfjsLib.getDocument({ data: pdfData });
    const pdfDoc = await loadingTask.promise;

    console.log('PDF loaded, total pages:', pdfDoc.numPages);
    sendProgress({ status: `PDF has ${pdfDoc.numPages} page(s), processing...`, progress: 0.15 });

    let allText = '';

    // Process ALL pages in the PDF
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      console.log(`Processing page ${pageNum} of ${pdfDoc.numPages}`);
      sendProgress({ status: `Rendering page ${pageNum} of ${pdfDoc.numPages}...`, progress: 0.15 + ((pageNum - 1) / pdfDoc.numPages * 0.35) });

      const page = await pdfDoc.getPage(pageNum);
      // Increased scale to 4.0 (~300 DPI) for much better OCR accuracy
      const scale = 4.0;
      const viewport = page.getViewport({ scale });

      // Create canvas for this page
      const canvas = createCanvas(viewport.width, viewport.height);
      const context = canvas.getContext('2d');

      // Render PDF page to canvas
      const renderContext = {
        canvasContext: context,
        viewport: viewport
      };

      await page.render(renderContext).promise;

      // Save canvas to temp image file (Raw)
      const rawPath = path.join(os.tmpdir(), `pdf-raw-${pageNum}-${Date.now()}.png`);
      const procPath = path.join(os.tmpdir(), `pdf-proc-${pageNum}-${Date.now()}.png`);

      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(rawPath, buffer);

      // Preprocess with Sharp for optimal OCR
      // Grayscale + Normalize helps with contrast
      // Sharpen helps with edge detection for text
      await sharp(rawPath)
        .extend({ top: 40, bottom: 40, left: 40, right: 40, background: { r: 255, g: 255, b: 255, alpha: 1 } })
        .grayscale()
        .normalize()
        .sharpen()
        .toFile(procPath);

      console.log(`Page ${pageNum} preprocessed, running OCR...`);
      sendProgress({ status: `Running OCR on page ${pageNum} of ${pdfDoc.numPages}...`, progress: 0.5 + ((pageNum - 1) / pdfDoc.numPages * 0.4) });

      // Run OCR on the processed page
      const result = await Tesseract.recognize(procPath, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            sendProgress({
              status: `Page ${pageNum}/${pdfDoc.numPages} OCR: ${Math.round(m.progress * 100)}%`,
              progress: 0.5 + ((pageNum - 1) / pdfDoc.numPages * 0.4) + (m.progress * 0.4 / pdfDoc.numPages)
            });
          }
        },
        // Auto page segmentation
        tessedit_pageseg_mode: '3'
      });

      console.log(`Page ${pageNum} OCR complete, text length: ${result.data.text.length}`);

      // Cleanup garbage text (keeps lines with at least 3 alphanumeric chars or specific symbols)
      const cleanLines = result.data.text.split('\n')
        .filter(line => line.trim().length > 0)
        .join('\n');

      allText += `\n--- Page ${pageNum} ---\n` + cleanLines + '\n';

      // Clean up temp files
      try {
        fs.unlinkSync(rawPath);
        fs.unlinkSync(procPath);
      } catch (e) { }
    }

    console.log('All pages processed, total text length:', allText.length);

    if (allText.trim().length > 20) {
      sendProgress({ status: 'OCR completed for all pages', progress: 1 });
      return {
        success: true,
        text: allText
      };
    }

    return {
      success: false,
      error: 'Could not extract text from PDF pages.'
    };

  } catch (error) {
    console.error('PDF OCR error:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// ============================================
// ENHANCED OCR PIPELINE WITH MULTI-PSM ENSEMBLE + GEMINI TAG-TEAM
// ============================================

/**
 * Run OCR with a specific PSM mode using a shared worker
 */
async function runOCRWithWorker(worker, imagePath, psmMode) {
  try {
    await worker.setParameters({
      tessedit_pageseg_mode: String(psmMode)
    });
    const result = await worker.recognize(imagePath);
    return {
      text: result.data.text,
      confidence: result.data.confidence,
      psm: psmMode
    };
  } catch (error) {
    console.error(`OCR PSM ${psmMode} failed:`, error.message);
    return null;
  }
}

/**
 * Multi-PSM Ensemble OCR
 * Runs multiple PSM modes and collects results for Gemini tag-team
 */
async function multiPSMEnsemble(worker, imagePath, sendProgress, baseProgress, progressRange) {
  const psmModes = config.ocr.psmModes; // [3, 4, 6]
  const results = [];

  for (let i = 0; i < psmModes.length; i++) {
    const psm = psmModes[i];
    const subProgress = baseProgress + (i / psmModes.length * progressRange);

    sendProgress({
      status: `Running OCR config ${i + 1}/${psmModes.length} (PSM ${psm})...`,
      progress: subProgress
    });

    const result = await runOCRWithWorker(worker, imagePath, psm);
    if (result && result.text.trim().length > 10) {
      results.push(result);

      // OPTIMIZATION: If first pass (PSM 3) is already very good (>85% confidence),
      // we don't need to run other passes. This saves time and Gemini API calls.
      if (psm === 3 && result.confidence > 85 && result.text.trim().length > 100) {
        console.log(`[OCR] PSM 3 high confidence (${result.confidence}%), skipping others.`);
        break;
      }
    }
  }

  return results;
}

// Handle Enhanced PDF OCR with Multi-PSM + Gemini Tag-Team
ipcMain.handle('process-pdf-enhanced', async (event, filePath) => {
  let worker = null;
  const tempFiles = [];

  try {
    const Tesseract = require('tesseract.js');
    const sharp = require('sharp');
    const os = require('os');
    const { createCanvas } = require('canvas');

    const sendProgress = (progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('ocr-progress', progress);
      }
    };

    sendProgress({ status: 'Loading PDF with enhanced pipeline...', progress: 0.05 });

    // Use pdf.js to render PDF pages to images
    const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
    const pdfData = new Uint8Array(fs.readFileSync(filePath));
    const loadingTask = pdfjsLib.getDocument({ data: pdfData });
    const pdfDoc = await loadingTask.promise;

    console.log('[Enhanced OCR] PDF loaded, pages:', pdfDoc.numPages);
    sendProgress({ status: `PDF has ${pdfDoc.numPages} page(s), initializing AI engine...`, progress: 0.1 });

    // STEP 1: Initialize Tesseract Worker ONCE
    worker = await Tesseract.createWorker('eng', 1);

    let allPageResults = [];

    // Process each page
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const pageBaseProgress = 0.1 + ((pageNum - 1) / pdfDoc.numPages * 0.7);

      sendProgress({
        status: `Processing page ${pageNum}/${pdfDoc.numPages}...`,
        progress: pageBaseProgress
      });

      const page = await pdfDoc.getPage(pageNum);

      // Adaptive scaling: Aim for ~2400px width
      const baseViewport = page.getViewport({ scale: 1.0 });
      const targetWidth = 2400;
      const scale = Math.max(2.0, Math.min(5.0, targetWidth / baseViewport.width));
      const viewport = page.getViewport({ scale });

      // Render to canvas
      const canvas = createCanvas(viewport.width, viewport.height);
      const context = canvas.getContext('2d');
      await page.render({ canvasContext: context, viewport }).promise;

      // Save to temp file
      const rawPath = path.join(os.tmpdir(), `enhanced-raw-${pageNum}-${Date.now()}.png`);
      tempFiles.push(rawPath);
      fs.writeFileSync(rawPath, canvas.toBuffer('image/png'));

      // Enhanced preprocessing
      const enhancedPath = await ocrEnhancer.preprocess(rawPath);
      tempFiles.push(enhancedPath);

      // Run Multi-PSM Ensemble
      const results = await multiPSMEnsemble(
        worker,
        enhancedPath,
        sendProgress,
        pageBaseProgress + 0.1,
        (0.7 / pdfDoc.numPages) * 0.8
      );

      if (results.length > 0) {
        allPageResults.push({
          page: pageNum,
          results: results
        });
      }

      // Memory cleanup for canvas
      context.clearRect(0, 0, canvas.width, canvas.height);
    }

    // Combine all page results
    let combinedText = '';
    let avgConfidence = 0;
    let resultCount = 0;

    for (const pageData of allPageResults) {
      // If multiple OCR results per page, use Gemini to merge
      if (pageData.results.length > 1) {
        sendProgress({
          status: `Merging OCR results for page ${pageData.page} with AI...`,
          progress: 0.85
        });

        try {
          const merged = await geminiService.mergeOCRResults(pageData.results);
          combinedText += `\n--- Page ${pageData.page} ---\n${merged.text}\n`;
          avgConfidence += merged.confidence;
        } catch (error) {
          // Fallback to best single result
          const best = pageData.results.reduce((a, b) =>
            (a.confidence || 0) > (b.confidence || 0) ? a : b
          );
          combinedText += `\n--- Page ${pageData.page} ---\n${best.text}\n`;
          avgConfidence += best.confidence;
        }
      } else if (pageData.results.length === 1) {
        combinedText += `\n--- Page ${pageData.page} ---\n${pageData.results[0].text}\n`;
        avgConfidence += pageData.results[0].confidence;
      }
      resultCount++;
    }

    if (resultCount > 0) {
      avgConfidence = avgConfidence / resultCount;
    }

    // Final Gemini cleanup pass
    sendProgress({ status: 'Applying AI text correction...', progress: 0.92 });

    let finalText = combinedText;
    try {
      finalText = await geminiService.correctOCRText(combinedText);
    } catch (error) {
      console.log('Gemini correction skipped:', error.message);
    }

    sendProgress({ status: 'Enhanced OCR complete!', progress: 1 });

    // Cleanup worker and files
    if (worker) await worker.terminate();
    ocrEnhancer.cleanup(tempFiles);

    return {
      success: true,
      text: finalText,
      confidence: avgConfidence,
      enhanced: true
    };

  } catch (error) {
    console.error('Enhanced PDF OCR error:', error);
    if (worker) await worker.terminate();
    ocrEnhancer.cleanup(tempFiles);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle Gemini-based medical entity extraction
ipcMain.handle('extract-with-gemini', async (event, text) => {
  try {
    const entities = await geminiService.extractMedicalEntities(text);
    return { success: true, entities };
  } catch (error) {
    console.error('Gemini extraction error:', error);
    return { success: false, error: error.message };
  }
});

// Handle RxNorm drug validation
ipcMain.handle('validate-medications', async (event, medications) => {
  try {
    const validated = await rxnormService.validateMedications(medications);
    return { success: true, medications: validated };
  } catch (error) {
    console.error('RxNorm validation error:', error);
    return { success: false, error: error.message };
  }
});

// Handle single file Excel export
ipcMain.handle('export-to-excel', async (event, { extractedData, originalText, filePath }) => {
  try {
    const XLSX = require('xlsx');
    const timestamp = new Date().toLocaleString();

    // RAW TEXT EXPORT (Raw Text In = Raw Text Out)
    const worksheetData = [
      ['Medical Document Scanner - Raw Extraction Results'],
      ['Generated on:', timestamp],
      [],
      ['RAW EXTRACTED TEXT'],
      []
    ];

    if (originalText) {
      const lines = originalText.split(/\r?\n/);
      lines.forEach(line => {
        worksheetData.push([line.trim()]);
      });
    } else {
      worksheetData.push(['No text extracted from document.']);
    }

    const workbook = XLSX.utils.book_new();

    // SHEET 1: RAW TEXT
    const worksheet1 = XLSX.utils.aoa_to_sheet(worksheetData);
    worksheet1['!cols'] = [{ wch: 100 }];
    XLSX.utils.book_append_sheet(workbook, worksheet1, 'Raw Text');

    // SHEET 2: STRUCTURED DATA
    // Helper to format medications list
    let medsString = 'Not found';
    if (extractedData.medications) {
      if (typeof extractedData.medications === 'string') {
        medsString = extractedData.medications;
      } else if (extractedData.medications.items && Array.isArray(extractedData.medications.items)) {
        medsString = extractedData.medications.items
          .map(m => `[${m.confidence || 50}%] ${m.drug} - ${m.instructions} (${m.purpose || 'N/A'})`)
          .join('\n');
      }
    }

    // Helper to format pharmacy info
    let pharmacyString = 'Not found';
    if (extractedData.pharmacyInfo) {
      const p = extractedData.pharmacyInfo;
      pharmacyString = `${p.name || ''}\n${p.address || ''}\n${p.phone || ''}`.trim() || 'Not found';
    }

    const structuredData = [
      ['FIELD', 'VALUE'],
      ['Full Name', extractedData.name || 'Not found'],
      ['Date of Birth', extractedData.dateOfBirth || 'Not found'],
      ['Age', extractedData.age || 'Not found'],
      ['Nationality', extractedData.nationality || 'Not found'],
      ['Medical Record #', extractedData.medicalRecordNumber || 'Not found'],
      ['Insurance ID', extractedData.insuranceId || 'Not found'],
      ['Physician', extractedData.physician || 'Not found'],
      ['Medications', medsString],
      ['Allergies', extractedData.allergies || 'Not found'],
      ['Vital Signs', extractedData.vitalSigns || 'Not found'],
      ['Pharmacy Info', pharmacyString]
    ];
    const worksheet2 = XLSX.utils.book_new(); // Dummy call to avoid local scope issues if needed, but we just need the AOA
    const worksheet2_obj = XLSX.utils.aoa_to_sheet(structuredData);
    worksheet2_obj['!cols'] = [{ wch: 25 }, { wch: 80 }];
    XLSX.utils.book_append_sheet(workbook, worksheet2_obj, 'Structured Analysis');

    try {
      XLSX.writeFile(workbook, filePath);
    } catch (writeError) {
      if (writeError.code === 'EBUSY') {
        return {
          success: false,
          error: 'The Excel file is currently open in another program (like Excel). Please close it and try again.'
        };
      }
      throw writeError;
    }

    return { success: true };
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    return { success: false, error: error.message };
  }
});

// Handle batch Excel export
ipcMain.handle('export-batch-to-excel', async (event, { batchResults, filePath }) => {
  try {
    const XLSX = require('xlsx');
    const timestamp = new Date().toLocaleString();

    const headers = [
      'File Name',
      'Patient Name',
      'DOB',
      'Medications',
      'Allergies',
      'Vital Signs',
      'Physician',
      'Nationality',
      'Medical Record #',
      'Raw Extracted Text'
    ];

    const dataRows = batchResults.map(result => {
      const data = result.data || {};

      // Helper to format medications list for batch
      let medsString = 'Not found';
      if (data.medications) {
        if (typeof data.medications === 'string') {
          medsString = data.medications;
        } else if (data.medications.items && Array.isArray(data.medications.items)) {
          medsString = data.medications.items
            .map(m => `[${m.confidence || 50}%] ${m.drug} - ${m.instructions}`)
            .join('; '); // Use semicolon for batch single line
        }
      }

      return [
        result.fileName,
        data.name || 'Not found',
        data.dateOfBirth || 'Not found',
        medsString,
        data.allergies || 'Not found',
        data.vitalSigns || 'Not found',
        data.physician || 'Not found',
        data.nationality || 'Not found',
        data.medicalRecordNumber || 'Not found',
        result.text || 'No text extracted'
      ];
    });

    const worksheetData = [
      ['EzRx Admit Extractor - Batch Export'],
      [`Generated on: ${timestamp}`],
      [`Total Records: ${batchResults.length}`],
      [],
      headers,
      ...dataRows
    ];

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    worksheet['!cols'] = [
      { wch: 30 }, // File Name
      { wch: 20 }, // Patient Name
      { wch: 15 }, // DOB
      { wch: 50 }, // Medications
      { wch: 30 }, // Allergies
      { wch: 30 }, // Vital Signs
      { wch: 25 }, // Physician
      { wch: 15 }, // Nationality
      { wch: 20 }, // Medical Record #
      { wch: 100 } // Raw Extracted Text
    ];

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Patient Records');

    try {
      XLSX.writeFile(workbook, filePath);
    } catch (writeError) {
      if (writeError.code === 'EBUSY') {
        return {
          success: false,
          error: 'The Excel file is currently open in another program. Please close it and try again.'
        };
      }
      throw writeError;
    }

    return { success: true };
  } catch (error) {
    console.error('Error exporting batch to Excel:', error);
    return { success: false, error: error.message };
  }
});

// Handle image processing with Tesseract.js OCR
ipcMain.handle('process-image', async (event, filePath) => {
  try {
    const Tesseract = require('tesseract.js');
    const sharp = require('sharp');
    const fs = require('fs');
    const os = require('os');
    const path = require('path');

    // Send progress updates to renderer
    const sendProgress = (progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('ocr-progress', progress);
      }
    };

    sendProgress({ status: 'Initializing OCR...', progress: 0 });

    // Get image metadata
    const metadata = await sharp(filePath).metadata();
    console.log('Image size:', metadata.width, 'x', metadata.height);

    // --- STRATEGY: 2-PASS SMART OCR ---
    // Pass 1: High-Res Standard (Resize + Gray + Sharpen)
    // Pass 2: Fallback Binarization (Thresholding) if Pass 1 is low confidence

    const tempPath1 = path.join(os.tmpdir(), `ocr-pass1-${Date.now()}.png`);

    // Check if upscale is needed (aims for at least 2000px width for documents)
    const targetWidth = 2200;
    const scale = metadata.width < targetWidth ? targetWidth / metadata.width : 1;

    // Pass 1: Standard Preprocessing
    let pipeline1 = sharp(filePath);
    if (scale > 1) {
      pipeline1 = pipeline1.resize({ width: Math.round(metadata.width * scale) });
    }
    // Add padding to the pipeline
    pipeline1 = pipeline1.extend({ top: 40, bottom: 40, left: 40, right: 40, background: { r: 255, g: 255, b: 255, alpha: 1 } });

    await pipeline1
      .grayscale()
      .normalize()
      .sharpen()
      .toFile(tempPath1);

    sendProgress({ status: 'Running Primary Scan...', progress: 0.2 });

    const result1 = await Tesseract.recognize(tempPath1, 'eng', {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          sendProgress({ status: `Scanning: ${Math.round(m.progress * 100)}%`, progress: 0.2 + (m.progress * 0.5) });
        }
      },
      tessedit_pageseg_mode: '3', // Auto segmentation
    });

    console.log('Pass 1 Accuracy:', result1.data.confidence, 'Length:', result1.data.text.length);

    // If result is good (confidence > 75 and substantial text), return it
    if (result1.data.confidence > 75 && result1.data.text.trim().length > 50) {
      console.log('Pass 1 sufficient, returning result.');
      try { fs.unlinkSync(tempPath1); } catch (e) { }

      return {
        success: true,
        text: result1.data.text,
        confidence: result1.data.confidence
      };
    }

    // Pass 2: Fallback with heavy thresholding (Good for faint text or bad lighting)
    console.log('Pass 1 low confidence. Running Pass 2 (High Contrast)...');
    sendProgress({ status: 'Refining scan (Pass 2)...', progress: 0.7 });

    const tempPath2 = path.join(os.tmpdir(), `ocr-pass2-${Date.now()}.png`);

    await sharp(filePath)
      .resize({ width: Math.round(metadata.width * (scale > 1 ? scale : 1.5)) }) // Bit more upscale
      .extend({ top: 40, bottom: 40, left: 40, right: 40, background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .grayscale()
      .normalize()
      .threshold(160) // Binarize
      .toFile(tempPath2);

    const result2 = await Tesseract.recognize(tempPath2, 'eng', {
      tessedit_pageseg_mode: '6', // Block mode (assume uniform text block)
    });

    console.log('Pass 2 Accuracy:', result2.data.confidence, 'Length:', result2.data.text.length);

    // Cleanup
    try {
      fs.unlinkSync(tempPath1);
      fs.unlinkSync(tempPath2);
    } catch (e) { }

    // Return the one with more text or better confidence
    const useResult2 = result2.data.text.length > result1.data.text.length * 0.8 && result2.data.confidence > result1.data.confidence;
    const bestResult = useResult2 ? result2 : result1;

    return {
      success: true,
      text: bestResult.data.text,
      confidence: bestResult.data.confidence
    };

  } catch (error) {
    console.error('Image OCR error:', error);
    return {
      success: false,
      error: error.message
    };
  }
});