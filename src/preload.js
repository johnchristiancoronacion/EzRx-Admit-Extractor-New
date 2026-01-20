const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  selectFile: () => ipcRenderer.invoke('select-file'),
  selectFiles: () => ipcRenderer.invoke('select-files'),
  saveExcel: (data) => ipcRenderer.invoke('save-excel', data),
  showMessage: (options) => ipcRenderer.invoke('show-message', options),
  processPDF: (filePath) => ipcRenderer.invoke('process-pdf', filePath),
  processPDFWithOCR: (filePath) => ipcRenderer.invoke('process-pdf-with-ocr', filePath),
  processImage: (filePath) => ipcRenderer.invoke('process-image', filePath),
  exportToExcel: (data) => ipcRenderer.invoke('export-to-excel', data),
  exportBatchToExcel: (data) => ipcRenderer.invoke('export-batch-to-excel', data),

  // OCR progress listener
  onOcrProgress: (callback) => {
    ipcRenderer.on('ocr-progress', (event, progress) => callback(progress));
  },
  removeOcrProgressListener: () => {
    ipcRenderer.removeAllListeners('ocr-progress');
  }
});