# Medical Document Scanner

A desktop application built with Electron.js that scans medical documents and PDFs to extract personal information and export it to Excel files.

## Features

- **Document Processing**: Support for PDF files and image formats (PNG, JPG, JPEG, BMP, TIFF)
- **OCR Text Extraction**: Uses Tesseract.js for optical character recognition
- **Information Extraction**: Automatically extracts:
  - Full Name
  - Date of Birth
  - Age
  - Nationality
  - Contact Number
  - Email Address
  - Medical Record Number
  - Insurance ID
- **Excel Export**: Save extracted data to XLSX format
- **Drag & Drop Interface**: Easy file handling
- **Manual Editing**: Edit extracted information before export
- **Standalone**: No backend required - works entirely offline

## Installation

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```

## Development

To run the application in development mode:

```bash
npm run dev
```

To start the application normally:

```bash
npm start
```

## Building

To build the application for distribution:

```bash
npm run build
```

To create a package without installer:

```bash
npm run pack
```

To create distribution packages:

```bash
npm run dist
```

## Project Structure

```
medical-document-scanner/
├── src/
│   ├── main.js              # Electron main process
│   ├── preload.js           # Preload script for security
│   └── renderer/            # Renderer process (UI)
│       ├── index.html       # Main HTML file
│       ├── styles.css       # Application styles
│       ├── app.js           # Main application logic
│       ├── scanner.js       # Document scanning module
│       ├── extractor.js     # Information extraction module
│       └── exporter.js      # Excel export module
├── package.json             # Project configuration
└── README.md               # This file
```

## Usage

1. Launch the application
2. Drag and drop a PDF or image file, or use the "Browse Files" button
3. Wait for the document to be processed
4. Review and edit the extracted information
5. Click "Export to Excel" to save the results

## Technical Details

### Dependencies

- **Electron**: Desktop application framework
- **Tesseract.js**: OCR engine for text extraction
- **pdf-parse**: PDF text extraction
- **pdf2pic**: PDF to image conversion
- **xlsx**: Excel file generation
- **jimp**: Image processing
- **canvas**: HTML5 Canvas for image manipulation

### Security

The application follows Electron security best practices:
- Context isolation enabled
- Node integration disabled in renderer
- Remote module disabled
- Preload script for secure API exposure

### Data Processing

1. **File Input**: PDF or image files are accepted
2. **PDF Processing**: PDFs are converted to high-resolution images
3. **OCR**: Tesseract.js processes images to extract text
4. **Pattern Matching**: Regular expressions extract specific information
5. **Validation**: Basic validation and formatting of extracted data
6. **Export**: Data is saved to Excel with proper formatting

## Limitations

- OCR accuracy depends on document quality
- Currently supports English text recognition
- Large PDF files may take longer to process
- Manual review of extracted data is recommended

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions, please create an issue in the repository.

---

**Note**: This application processes documents locally and does not send any data to external servers, ensuring privacy and security of medical information.