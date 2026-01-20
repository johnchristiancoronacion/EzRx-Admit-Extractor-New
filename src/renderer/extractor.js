// Information Extractor Module
// Extracts personal information from OCR text using regex patterns

class InformationExtractor {
    constructor() {
        this.patterns = this.initPatterns();
        this.medicalKeywords = this.initMedicalKeywords();
    }

    initMedicalKeywords() {
        return {
            units: ['mg', 'mcg', 'ml', 'g', 'units', 'iu', '%', 'percentage', 'tablet', 'tabs', 'tebs', 'caps', 'capsule', 'softgel', 'puff', 'dose', 'patch'],
            frequencies: ['daily', 'weekly', 'monthly', 'bid', 'tid', 'qid', 'qhs', 'prn', 'as needed', 'every', 'once', 'twice', 'three times', 'four times', 'hours', 'day', 'night', 'morning', 'evening', 'bedtime'],
            routes: ['oral', 'subcutaneous', 'intramuscular', 'intravenous', 'iv', 'im', 'topical', 'inhalation', 'rectal', 'vaginal', 'ophthalmic', 'otic', 'sublingual', 'the skin', 'beneath the skin'],
            purposes: ['for', 'to treat', 'prevent', 'manage', 'help with', 'headache', 'pain', 'infection', 'blood pressure', 'cholesterol', 'diabetes', 'acid reflux', 'sleep', 'anxiety', 'cough', 'allergy'],
            indicators: ['take', 'use', 'apply', 'inject', 'swallow', 'dissolve', 'inhale']
        };
    }

    initPatterns() {
        return {
            // Name patterns - refined for flexibility
            name: [
                // Specific concatenated PDF format
                /LastName:([A-Za-z\s]+)First:/i,
                /FirstName:([A-Za-z\s]+)(?:M\.?I\.?|Middle|Age|Sex|DOB)/i,

                // Standard formats with flexible spacing
                /(?:Patient\s*Name|Full\s*Name|Name)\s*[:\.]\s*([^\n\r]{2,50})/i,
                /Last\s*Name\s*[:\.]\s*([^\n\r]{2,30})/i,
                /First\s*Name\s*[:\.]\s*([^\n\r]{2,30})/i,
                /Patient\s*[:\.]\s*([^\n\r]{2,50})/i,

                // Fallback: Look for capitalized names near top
                /^\s*(?:Patient|Name|Pal\s*Nave)?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\s*$/m,
                /(?:Patient\s*Name|Full\s*Name|Name|Pal\s*Nave)\s*[:\.]\s*([^\n\r]{2,50})/i
            ],

            // Date of Birth patterns - handle concatenated format
            dateOfBirth: [
                // STRICT patterns - ONLY match actual date formats with numbers and slashes/dashes
                // Never match arbitrary text that could be names or other fields

                // Look for birthdate with various separators and formats
                /Birthdate:[\s\n\r]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,
                /Birth\s*date[:\s]+(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,

                // Look specifically for patterns like "09/16/04" or "09/16/2004"
                /(\d{2}\/\d{2}\/\d{2,4})(?=Street|Phone|Social|\s|$|[A-Z])/i,

                // Handle various birthdate labels - ONLY capture dates with digits
                /(?:birth|born|dob)[\s\n\r]*(?:date)?[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,
                /date\s+of\s+birth[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,
                /dob[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,
                /born[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,
                /birthday[:\s]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,

                // General date patterns
                /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/g,
                /(\d{2}[\/\-\.]\d{2}[\/\-\.]\d{2})/g, // Short year format like 09/16/04
                /(\d{2}-\d{2}-\d{4})/g,
                /(\d{4}-\d{2}-\d{2})/g, // ISO format

                // Month name formats
                /(\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i,
                /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})/i
            ],

            // Age patterns - more comprehensive
            age: [
                /age[:\s]*(\d{1,3})/i,
                /(\d{1,3})\s+(?:years?\s+old|yrs?|y\.?o\.?)/i,
                /(?:aged|age)\s+(\d{1,3})/i,
                /(?:age|yrs)[:\s]*(\d{1,3})/i,
                /\b(\d{1,3})\s*y\.?o\.?\b/i, // Years old abbreviation
                /\b(\d{1,3})\s*years\b/i
            ],

            // Nationality patterns - more specific to avoid false matches
            nationality: [
                /nationality[:\s]*([a-z\s]{2,30})/i,
                /citizen(?:ship)?[:\s]*([a-z\s]{2,30})/i,
                /country\s+of\s+birth[:\s]*([a-z\s]{2,30})/i,
                /country\s+of\s+origin[:\s]*([a-z\s]{2,30})/i,
                /ethnicity[:\s]*([a-z\s]{2,30})/i
            ],

            // Contact number patterns - more comprehensive
            contactNumber: [
                /(?:phone|tel|contact|mobile|cell|number)[:\s]*([+]?[\d\s\-\.\(\)]{7,20})/i,
                /(?:ph|mob|tel)[:\s#]*([+]?[\d\s\-\.\(\)]{7,20})/i,
                /([+]?\d{1,4}[\s\-\.]?\d{3,4}[\s\-\.]?\d{3,4}[\s\-\.]?\d{3,4})/g,
                /(\(\d{3}\)\s*\d{3}-\d{4})/g, // US format (xxx) xxx-xxxx
                /([+]\d{1,4}[\s\-]?\d{3,4}[\s\-]?\d{3,4}[\s\-]?\d{3,4})/g, // International
                /(\d{4}[\s\-]?\d{3}[\s\-]?\d{4})/g, // Philippines format
                /(0\d{3}[\s\-]?\d{3}[\s\-]?\d{4})/g // Local format starting with 0
            ],

            // Email patterns - enhanced for concatenated format
            emailAddress: [
                /E-mailAddress:([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i,
                /emailAddress:([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i,
                /(?:e-?mail\s+address|email)[:\s]*([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i,
                /([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/gi
            ],

            // Medical Record Number patterns
            medicalRecordNumber: [
                /(?:medical\s+record|mrn|record\s+number|patient\s+id|chart\s*#?|chart\s+number)[:\s#]*([a-z0-9\-]+)/i,
                /(?:id|number|fn|fnti)[:\s#]*([a-z0-9\-]{5,})/i,
                /FNT?I?([A-Z0-9\-]+)/, // Merged case: FNTI123... or FN123...
                /(?:MRN|FN)[:\s#]*([a-z0-9\-]+)/i
            ],

            // Insurance ID patterns
            insuranceId: [
                /(?:insurance|policy|member)[:\s#]*(?:id|number|no\.?)[:\s#]*([a-z0-9\-]+)/i,
                /(?:policy|member)\s*[#:]?\s*([a-z0-9\-]{5,})/i,
                /(?:health\s*plan|hmo|ppo)[:\s#]*([a-z0-9\-]+)/i,
                /insurance[:\s]*([a-z0-9\-]+)/i
            ],

            // Diagnosis/Chief Complaint patterns
            diagnosis: [
                /(?:diagnosis|dx|chief\s*complaint|cc|impression|assessment)[:\s]*([^\n\r]{5,200})/i,
                /(?:admitting\s*diagnosis|primary\s*diagnosis|final\s*diagnosis)[:\s]*([^\n\r]{5,200})/i,
                /(?:condition|presenting\s*problem)[:\s]*([^\n\r]{5,200})/i,
                /(?:reason\s*for\s*(?:visit|admission))[:\s]*([^\n\r]{5,200})/i,
                /ICD[\-\s]*(?:10|9)?[:\s]*([A-Z0-9\.]+(?:\s*[\-\,]\s*[^\n\r]{5,100})?)/i
            ],

            // Medications patterns - robust multi-line capture
            medications: [
                // Capture everything until the next likely section header
                /(?:Current\s*Medications?|Medications?(:?\s*List)?|Rx|Prescriptions?)\s*[:\.]\s*([\s\S]*?)(?=\n\s*(?:Allergies|Diagnosis|Vitals?|Blood|Emergency|Physician|Notes|Page|\Z))/i,
                // Fallback for single line
                /(?:Medications?|Meds)\s*[:\.]\s*([^\n\r]{5,200})/i
            ],

            // Allergies patterns
            allergies: [
                // Capture everything until the next likely section header
                /(?:Allergies|Allergic\s*To|Known\s*Allergies)\s*[:\.]\s*([\s\S]*?)(?=\n\s*(?:Medications?|Diagnosis|Vitals?|Blood|Emergency|Physician|Notes|Page|\Z))/i,
                // Common "None" patterns
                /(?:NKDA|NKA|No\s*Known\s*Allergies)/i
            ],

            // Blood Type patterns
            bloodType: [
                /(?:blood\s*(?:type|group)|abo)[:\s]*([ABO]{1,2}[\+\-]?(?:\s*(?:positive|negative|pos|neg))?)/i,
                /(?:blood)[:\s]*([ABO]{1,2}[\s]*(?:Rh)?[\s]*[\+\-]?)/i,
                /([ABO]{1,2}[\s]*(?:Rh)?[\s]*(?:positive|negative|\+|\-))/i
            ],

            // Vital Signs patterns - improved to capture multi-line content
            vitalSigns: [
                // Multi-line capture
                /(?:vital\s*signs?|vitals)[:\s]*([\s\S]*?)(?=(?:allergies|allergy|medications?|diagnosis|blood\s*type|emergency|physician|---\s*Page|$))/i,
                // Standard patterns
                /(?:vital\s*signs?|vitals)[:\s]*([^\n\r]{10,300})/i,
                /(?:bp|blood\s*pressure)[:\s]*(\d{2,3}\s*\/\s*\d{2,3}(?:\s*mmHg)?)/i,
                /(?:temp(?:erature)?)[:\s]*(\d{2,3}(?:\.\d)?(?:\s*[°]?\s*[FCfc])?)/i,
                /(?:hr|heart\s*rate|pulse)[:\s]*(\d{2,3}(?:\s*bpm)?)/i,
                /(?:rr|respiratory\s*rate|resp)[:\s]*(\d{1,2}(?:\s*\/min)?)/i,
                /(?:spo2|oxygen\s*sat(?:uration)?|o2\s*sat)[:\s]*(\d{2,3}\s*%?)/i
            ],

            // Physician/Doctor patterns
            physician: [
                // Specific prefix-based patterns
                /(?:physician|doctor|attending|provider|clinician|seen\s*by|treated\s*by|examined\s*by)[:\s]*(?:name)?[:\s\.]*dr\.?\s*([a-z\s\.\,]{2,50})/i,
                /(?:physician|doctor|attending|provider|clinician|seen\s*by|treated\s*by|examined\s*by)[:\s]*(?:name)?[:\s\.]*([a-z\s\.\,]{2,50})(?<!List|Medication|Table|Record)/i,
                // Standalone "Dr." names at beginning of lines
                /^\s*dr\.?\s*([a-z\s\.\,]{2,50})/im,
                // fallback
                /dr\.? \s*([a-z\s\.\,]{2,50})/i
            ],
            // Admission Date patterns
            admissionDate: [
                /(?:admission\s*date|date\s*(?:of\s*)?admit(?:ted)?|admit\s*date|admitted\s*on)[:\s]*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/i,
                /(?:date\s*of\s*admission)[:\s]*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/i,
                /(?:admission)[:\s]*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/i
            ],

            // Discharge Date patterns
            dischargeDate: [
                /(?:discharge\s*date|date\s*(?:of\s*)?discharge|discharged\s*on)[:\s]*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/i,
                /(?:date\s*of\s*discharge)[:\s]*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/i,
                /(?:discharge)[:\s]*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/i
            ],

            // Room/Bed Number patterns
            roomNumber: [
                /(?:room\s*(?:#|no\.?|number)?|bed\s*(?:#|no\.?|number)?|ward)[:\s]*([a-z0-9\-]+)/i,
                /(?:location|unit)[:\s]*([a-z0-9\-\s]+)/i
            ],

            // Height patterns
            height: [
                /(?:height|ht)[:\s]*(\d{1,3}(?:\.\d{1,2})?\s*(?:cm|m|ft|in|feet|inches|'|")?(?:\s*\d{1,2}\s*(?:in|inches|"))?)/i,
                /(\d{1}'\s*\d{1,2}")/i
            ],

            // Weight patterns
            weight: [
                /(?:weight|wt)[:\s]*(\d{1,3}(?:\.\d{1,2})?\s*(?:kg|lbs?|pounds?|kilos?)?)/i
            ],

            // Emergency Contact patterns
            emergencyContact: [
                /(?:emergency\s*contact|next\s*of\s*kin|nok|contact\s*person)[:\s]*([^\n\r]{5,100})/i,
                /(?:in\s*case\s*of\s*emergency)[:\s]*([^\n\r]{5,100})/i
            ],

            // Address patterns
            address: [
                /(?:address|street\s*address|home\s*address|residence)[:\s]*([^\n\r]{10,200})/i,
                /(?:street)[:\s]*([^\n\r]{10,150})/i
            ],

            // Gender/Sex patterns
            gender: [
                /(?:gender|sex)[:\s]*(male|female|m|f|other)/i,
                // Lax pattern: just look for the words alone if they are standalone
                /^(male|female|sex\s*:\s*male|sex\s*:\s*female)$/im,
                /\b(Male|Female)\b(?!\s*Patient)/
            ]
        };
    }

    extractInformation(text) {
        const results = {};

        // First, extract content from ALL pages and combine for medical fields
        console.log('=== MULTI-PAGE EXTRACTION ===');
        console.log('Total text length:', text.length);

        // Look for specific medication content across all pages
        const medicationContent = this.parseMedicationTable(text);
        const allergyContent = this.extractMedicalSectionFromAllPages(text, 'allergies');
        const vitalSignsContent = this.extractMedicalSectionFromAllPages(text, 'vital signs');

        console.log('Found medications content:', medicationContent);
        console.log('Found allergies content:', allergyContent);
        console.log('Found vital signs content:', vitalSignsContent);

        // Store these for later use
        if (medicationContent) results.medications = medicationContent;
        if (allergyContent) results.allergies = allergyContent;
        if (vitalSignsContent) results.vitalSigns = vitalSignsContent;

        // Extract Pharmacy Info
        results.pharmacyInfo = this.extractPharmacyInfo(text);

        // NAME EXTRACTION - handle both PDF (concatenated) and OCR (spaced) formats
        console.log('=== NAME EXTRACTION ===');
        console.log('Raw text snippet:', text.substring(0, 500));

        let firstName = '';
        let lastName = '';

        // Check if this is PDF format (concatenated without spaces) or OCR format (with spaces)
        const isPdfFormat = /LastName:[A-Za-z]+FirstName:/i.test(text);
        console.log('Detected format:', isPdfFormat ? 'PDF (concatenated)' : 'OCR (spaced)');

        // STRATEGY: Footer First (Common in medical reports)
        // Look for "Full Name" or "Patient" in the last 20% of the text
        const footerText = text.substring(Math.max(0, text.length - 1500));

        // 1. Try explicit label "Full Name" (fuzzy match for typos like "Pal Nave")
        // Matches "Pal Nave SOUSA, MICHAEL" or "Full Name SOUSA, MICHAEL"
        const footerNameMatch = footerText.match(/(?:Full\s*Name|Pal\s*Nave|Patient|Name)\s*[:\.]?\s*([A-Z]+,\s*[A-Z]+)/i);

        // 2. Fallback: Just look for the CAPITALIZED NAME pattern at the very bottom
        // "SOUSA, MICHAEL" at the start of a line in the footer
        const strictFooterPattern = /\n\s*([A-Z]+,\s*[A-Z]+)(?=\s|\n|$)/;
        const fallbackMatch = footerText.match(strictFooterPattern);

        if (footerNameMatch && this.isValidName(footerNameMatch[1])) {
            console.log('✓ Found Name in FOOTER (Label Match):', footerNameMatch[1]);
            results.name = footerNameMatch[1].trim();
        } else if (fallbackMatch && this.isValidName(fallbackMatch[1])) {
            console.log('✓ Found Name in FOOTER (Structure Match):', fallbackMatch[1]);
            results.name = fallbackMatch[1].trim();
        } else if (isPdfFormat) {
            // PDF concatenated format - "LastName:TobiasFirstName:InigoAntonioM.I.:"
            const pdfLastMatch = text.match(/LastName:([A-Za-z]+)First:/i);
            const pdfFirstMatch = text.match(/FirstName:([A-Za-z]+)M\.?I\.?/i);

            console.log('PDF Last Name regex result:', pdfLastMatch);
            console.log('PDF First Name regex result:', pdfFirstMatch);

            if (pdfLastMatch && this.isValidName(pdfLastMatch[1])) lastName = pdfLastMatch[1];
            if (pdfFirstMatch && this.isValidName(pdfFirstMatch[1])) {
                firstName = pdfFirstMatch[1];
                // Add space between camelCase (InigoAntonio -> Inigo Antonio)
                firstName = firstName.replace(/([a-z])([A-Z])/g, '$1 $2');
            }
            console.log('Using PDF format extraction');
        } else {
            // OCR format with spaces - "Last Name : Tobias First Name: Inigo Antonio"
            const ocrLastMatch = text.match(/Last\s*Name\s*[:\s]+([A-Za-z]+)/i);
            // More flexible first name - capture multiple words until we hit ML/MI/Middle/Street/Phone/etc
            const ocrFirstMatch = text.match(/First\s*Name\s*[:\s]+([A-Za-z]+(?:\s+[A-Za-z]+)*?)(?=\s*(?:ML|M\.?L\.?|M\.?I\.?|Middle|Street|Phone|Email|Apartment|Address|$|\n))/i);

            console.log('OCR Last Name regex result:', ocrLastMatch);
            console.log('OCR First Name regex result:', ocrFirstMatch);

            if (ocrLastMatch) lastName = ocrLastMatch[1].trim();
            if (ocrFirstMatch) {
                firstName = ocrFirstMatch[1].trim();
                // Remove any trailing garbage like "he" or single letters
                firstName = firstName.replace(/\s+(he|a|the|ML|MI)$/i, '').trim();
            }
            console.log('Using OCR format extraction');
        }

        console.log('✓ Last Name:', lastName);
        console.log('✓ First Name:', firstName);

        // Build full name: FirstName LastName
        if (firstName || lastName) {
            const potentialName = [firstName, lastName].filter(n => n).join(' ').trim();
            // Validate name (must not contain numbers, must not be a known header)
            if (this.isValidName(potentialName)) {
                results.name = potentialName;
                console.log('✓ FULL NAME:', results.name);
            } else {
                console.log('❌ Rejected Name (Invalid):', potentialName);
            }
        }

        // If still no name, try pattern matching with validation
        if (!results.name) {
            console.log('❌ Name not found with primary methods, trying patterns...');
            for (const pattern of this.patterns.name) {
                const match = text.match(pattern);
                if (match && this.isValidName(match[1])) {
                    results.name = match[1].trim();
                    console.log('✓ Found Name via fallback pattern:', results.name);
                    break;
                }
            }
        }

        // DATE OF BIRTH EXTRACTION - handle OCR format
        console.log('\n=== DATE OF BIRTH EXTRACTION ===');
        console.log('Text to search for DOB:', text);

        // First, find ALL dates in the text (more flexible patterns)
        const allDates = text.match(/\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4}/g);
        console.log('All dates found in text:', allDates);

        // OCR often produces messy text - be very flexible with patterns
        const dobPatterns = [
            // EXACT format from your image: "Birth Date : 09/16/04"
            /Birth\s*Date\s*:\s*(\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4})/i,
            /Birth\s+Date\s*:\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,

            // Standard formats with possible spaces
            /Date\s*of\s*Birth\s*[:\-]?\s*(\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4})/i,
            /Birthdate\s*[:\-]?\s*(\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4})/i,
            /DOB\s*[:\-]?\s*(\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4})/i,
            /D\.?O\.?B\.?\s*[:\-]?\s*(\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4})/i,
            /Born\s*[:\-]?\s*(\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4})/i,

            // PDF concatenated format
            /Birthdate:(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,

            // OCR variations - look for "birth" followed eventually by a date
            /[Bb]irth[^\d]*(\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4})/i,
            /[Dd]ate[^\d]*[Bb]irth[^\d]*(\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4})/i,
        ];

        for (const pattern of dobPatterns) {
            console.log('Testing DOB pattern:', pattern.toString());
            const match = text.match(pattern);
            if (match) {
                // Clean up the date (remove extra spaces)
                results.dateOfBirth = match[1].replace(/\s+/g, '');
                console.log('✓ Found DOB with pattern:', pattern.toString());
                console.log('✓ DOB value:', results.dateOfBirth);
                break;
            } else {
                console.log('  - No match');
            }
        }

        // Fallback: if no DOB found but we have dates, use the first date that looks like a birthdate
        if (!results.dateOfBirth && allDates && allDates.length > 0) {
            console.log('Trying fallback with all dates:', allDates);

            for (const dateStr of allDates) {
                const cleanDate = dateStr.replace(/\s+/g, '');
                const age = this.calculateAgeFromDate(cleanDate);
                console.log('Testing date:', cleanDate, '-> age would be:', age);
                if (age && parseInt(age) >= 1 && parseInt(age) <= 120) {
                    results.dateOfBirth = cleanDate;
                    console.log('✓ Using date as DOB:', cleanDate, '(age:', age, ')');
                    break;
                }
            }
        }

        if (!results.dateOfBirth) {
            console.log('❌ DOB not found - OCR may have missed the birthdate field in the image');
        }

        // AGE EXTRACTION - handle OCR format
        console.log('\n=== AGE EXTRACTION ===');

        // OCR format: "Age : 21" or "Age: 21" or variations
        const agePatterns = [
            /Age\s*[:\-]?\s*(\d{1,3})(?=\s|$|[A-Za-z])/i,
            /Age\s+(\d{1,3})(?=\s|$|[A-Za-z])/i,
            /(\d{1,3})\s*(?:years?\s*old|yrs?\.?\s*old|y\.?o\.?)/i,
            /(?:aged?|age)\s*[:\-]?\s*(\d{1,3})/i
        ];

        for (const pattern of agePatterns) {
            const match = text.match(pattern);
            console.log('Testing Age pattern:', pattern, '- Result:', match);
            if (match) {
                const ageVal = parseInt(match[1]);
                if (ageVal > 0 && ageVal < 150) {
                    results.age = match[1];
                    console.log('✓ Found Age:', results.age);
                    break;
                }
            }
        }

        if (!results.age) {
            console.log('❌ Age not found with any pattern');
        }

        const cleanText = this.cleanText(text);

        // Extract each type of information
        for (const [field, patterns] of Object.entries(this.patterns)) {
            console.log(`\n--- Testing ${field} patterns ---`);

            // Skip fields we already found directly
            if (field === 'name' && results.name) {
                console.log('⚠️ Skipping name patterns - already found:', results.name);
                continue;
            }
            if (field === 'dateOfBirth' && results.dateOfBirth) {
                console.log('⚠️ Skipping dateOfBirth patterns - already found:', results.dateOfBirth);
                continue;
            }
            if (field === 'age' && results.age) {
                console.log('⚠️ Skipping age patterns - already found:', results.age);
                continue;
            }
            // Skip medical fields that were already extracted from multi-page search
            if (field === 'medications') {
                // Use the new Smart Table Parser for medications
                const smartMedications = this.parseMedicationTable(text);
                if (smartMedications) {
                    results.medications = smartMedications;
                    console.log('✓ Found Medications via Smart Table Parser:', results.medications);
                } else if (results.medications) {
                    console.log('⚠️ Using multi-page fallback for medications');
                }
                continue;
            }
            if (field === 'allergies' && results.allergies) {
                console.log('⚠️ Skipping allergies patterns - already found from multi-page:', results.allergies.substring(0, 50));
                continue;
            }
            if (field === 'allergies' && results.allergies) {
                console.log('⚠️ Skipping allergies patterns - already found from multi-page:', results.allergies.substring(0, 50));
                continue;
            }
            if (field === 'vitalSigns' && results.vitalSigns) {
                console.log('⚠️ Skipping vitalSigns patterns - already found from multi-page:', results.vitalSigns.substring(0, 50));
                continue;
            }

            const extracted = this.extractFieldWithDebug(cleanText, patterns, field);

            // Apply field-specific validation
            let isValid = true;
            if (extracted) {
                // Check name and physician with strict validation
                if ((field === 'name' || field === 'physician') && !this.isValidName(extracted)) {
                    console.log(`❌ Rejected ${field} (Invalid):`, extracted);
                    isValid = false;
                }

                if (field === 'roomNumber' && (extracted.length < 2 || /^(the|and|or|in|at|during)$/i.test(extracted))) {
                    console.log(`❌ Rejected Room (Invalid):`, extracted);
                    isValid = false;
                }
            }

            if (isValid && extracted) {
                results[field] = extracted;
                console.log(`✓ Found ${field}:`, extracted);
            } else {
                results[field] = null; // Explicitly clear if invalid
                console.log(`✗ No valid match for ${field}`);
            }
        }

        // Post-process results
        console.log('\n=== POST-PROCESSING ===');
        console.log('Before post-processing - dateOfBirth:', results.dateOfBirth);
        console.log('Before post-processing - name:', results.name);

        if (results.dateOfBirth) {
            console.log('Calling formatDate with:', results.dateOfBirth);
            results.dateOfBirth = this.formatDate(results.dateOfBirth);
            console.log('After formatDate:', results.dateOfBirth);
        }

        results.contactNumber = this.formatPhone(results.contactNumber);
        results.nationality = this.formatNationality(results.nationality);

        // Clean up multi-line extracted fields (remove page markers, etc.)
        results.medications = this.cleanExtractedField(results.medications);
        results.allergies = this.cleanExtractedField(results.allergies);
        results.vitalSigns = this.cleanExtractedField(results.vitalSigns);
        results.diagnosis = this.cleanExtractedField(results.diagnosis);

        console.log('After all formatting - name:', results.name);

        // ALWAYS calculate age from date of birth if DOB is available
        // This overrides any age found in the document to ensure accuracy
        if (results.dateOfBirth) {
            console.log('Calculating age from DOB:', results.dateOfBirth);
            const calculatedAge = this.calculateAgeFromDate(results.dateOfBirth);
            console.log('Calculated age result:', calculatedAge);
            if (calculatedAge) {
                results.age = calculatedAge;
                console.log('✓ Auto-calculated age from birthdate:', results.age);
            }
        } else if (results.age) {
            // Only validate age if we couldn't calculate it
            results.age = this.validateAge(results.age);
        }

        console.log('\n=== FINAL RESULTS ===');
        console.log('Final name:', results.name);
        console.log('Final dateOfBirth:', results.dateOfBirth);
        console.log('Final age:', results.age);
        console.log('All results:', results);

        return results;
    }

    extractUniversalName(text, nameType) {
        console.log(`\n--- Extracting ${nameType} name ---`);

        let patterns = [];

        if (nameType === 'first') {
            patterns = [
                // Various first name patterns
                /First\s*Name[:\-\s]*([A-Za-z\s]+?)(?=\n|Last|Middle|M\.I\.|Street|Phone|Email|$)/i,
                /FirstName[:\-\s]*([A-Za-z\s]+?)(?=\n|LastName|Middle|M\.I\.|Street|Phone|Email|$)/i,
                /First[:\-\s]*([A-Za-z\s]+?)(?=\n|Last|Middle|M\.I\.|Street|Phone|Email|$)/i,
                /Given\s*Name[:\-\s]*([A-Za-z\s]+?)(?=\n|Last|Surname|Street|Phone|Email|$)/i,
                /Forename[:\-\s]*([A-Za-z\s]+?)(?=\n|Last|Surname|Street|Phone|Email|$)/i
            ];
        } else if (nameType === 'last') {
            patterns = [
                // Various last name patterns  
                /Last\s*Name[:\-\s]*([A-Za-z\s]+?)(?=\n|First|Middle|M\.I\.|Street|Phone|Email|$)/i,
                /LastName[:\-\s]*([A-Za-z\s]+?)(?=\n|First|Middle|M\.I\.|Street|Phone|Email|$)/i,
                /Last[:\-\s]*([A-Za-z\s]+?)(?=\n|First|Middle|M\.I\.|Street|Phone|Email|$)/i,
                /Surname[:\-\s]*([A-Za-z\s]+?)(?=\n|First|Given|Street|Phone|Email|$)/i,
                /Family\s*Name[:\-\s]*([A-Za-z\s]+?)(?=\n|First|Given|Street|Phone|Email|$)/i
            ];
        }

        for (let i = 0; i < patterns.length; i++) {
            const pattern = patterns[i];
            console.log(`  Testing pattern ${i + 1}: ${pattern}`);

            const match = text.match(pattern);
            if (match && match[1]) {
                const name = match[1].trim();
                if (this.isValidName(name)) {
                    console.log(`  ✓ Found ${nameType} name:`, name);
                    return name;
                } else {
                    console.log(`  ❌ Rejected invalid ${nameType} name:`, name);
                }
            }
        }

        console.log(`  ❌ No ${nameType} name found`);
        return null;
    }

    extractConcatenatedName(text) {
        console.log('=== CONCATENATED NAME EXTRACTION ===');
        console.log('Full text length:', text.length);
        console.log('Raw text to search:', text);

        // Look for ANY pattern containing "LastName" and "First"
        console.log('Searching for LastName patterns...');
        const allLastMatches = text.match(/LastName[:\s]*([^:\s]+)/gi);
        console.log('All LastName matches:', allLastMatches);

        console.log('Searching for First patterns...');
        const allFirstMatches = text.match(/First[:\s]*([^:\s]+)/gi);
        console.log('All First matches:', allFirstMatches);

        // Try the most basic patterns possible
        let lastName = null;
        let firstName = null;

        // Extract LastName
        const lastMatch = text.match(/LastName:?([A-Za-z]+)/i);
        if (lastMatch) {
            lastName = lastMatch[1];
            console.log('✓ Found LastName:', lastName);
        }

        // Extract First name
        const firstMatch = text.match(/First:?([A-Za-z]+)/i);
        if (firstMatch) {
            firstName = firstMatch[1];
            console.log('✓ Found FirstName:', firstName);
        }

        // If either is found, combine them
        if (firstName || lastName) {
            const fullName = [firstName, lastName].filter(n => n).join(' ');
            if (this.isValidName(fullName)) {
                console.log('✓ Combined name:', fullName);
                return fullName;
            }
            console.log('❌ Combined name invalid:', fullName);
        }

        console.log('❌ No name patterns found at all');
        return null;
    }

    cleanText(text) {
        // Preserve line meaning and regex context - don't destroy boundaries
        return text
            .replace(/\t+/g, ' ')     // Convert tabs to spaces
            .replace(/\r+/g, '\n')    // Normalize line endings
            .replace(/\n{2,}/g, '\n')  // Remove excessive newlines
            .trim();
    }

    // Clean up extracted field content - remove page markers and excessive whitespace
    cleanExtractedField(value) {
        if (!value || typeof value !== 'string') return value;

        return value
            .replace(/---\s*Page\s*\d+\s*---/gi, '') // Remove page markers
            .replace(/\n{2,}/g, '\n')  // Remove excessive newlines
            .replace(/^\s+|\s+$/gm, '') // Trim each line
            .replace(/\n+/g, ', ')     // Convert newlines to commas for readability
            .replace(/,\s*,/g, ',')    // Remove double commas
            .replace(/^,\s*|,\s*$/g, '') // Remove leading/trailing commas
            .replace(/\s{2,}/g, ' ')   // Remove excessive spaces
            .trim();
    }

    // Extract specific medical section content from ALL pages of a document
    extractMedicalSectionFromAllPages(text, sectionType) {
        console.log(`\n=== Extracting ${sectionType} from all pages ===`);
        console.log('Full text to search:', text);

        let results = [];

        // Split text by page markers and filter out empty strings
        const pages = text.split(/---\s*Page\s*\d+\s*---/i).filter(s => s.trim().length > 0);
        console.log(`Found ${pages.length} valid page sections`);

        for (let i = 0; i < pages.length; i++) {
            const pageText = pages[i];
            console.log(`Searching page ${i + 1}, length: ${pageText.length}`);
            console.log(`Page ${i + 1} content preview:`, pageText.substring(0, 100).replace(/\n/g, ' '));

            let patterns = [];
            let stopPatterns = [];

            switch (sectionType.toLowerCase()) {
                case 'medications':
                    // Look for medication table content - common drug names
                    const medicationDrugs = this.extractMedicationTable(pageText);
                    if (medicationDrugs) {
                        results.push(medicationDrugs);
                        continue;
                    }

                    patterns = [
                        // Current Medications header followed by content
                        /Current\s*Medications?[:\s]*([\s\S]*?)(?=(?:Allergies|Allergy|Vital|Diagnosis|Blood\s*Type|Emergency|Physician|Chronic|Surgeries|$))/i,
                        /(?:current\s*medications?|medications?\s*(?:list)?|meds|rx|prescriptions?)[:\s]*([^\n\r]+(?:\n[^\n\r]+)*)/i,
                        /(?:medication)[:\s]*([^\n\r]+)/i
                    ];
                    stopPatterns = ['allergies', 'allergy', 'vital', 'diagnosis', 'blood type', 'physician', 'chronic', 'surgeries'];
                    break;
                case 'allergies':
                    patterns = [
                        // Match just the allergies line, not everything after
                        /(?:Allergies|Drug\s*Allergies)[:\s]*([^\n\r]+)/i,
                        /(?:allergies|allergy|allergic\s*to|drug\s*allergies|known\s*allergies)[:\s]*([^\n\r]+)/i
                    ];
                    stopPatterns = ['chronic', 'conditions', 'surgeries', 'medications', 'vital', 'diagnosis'];
                    break;
                case 'vital signs':
                    patterns = [
                        // Aggressive multi-line capture for vitals
                        /(?:vital\s*signs?|vitals)[:\s]*([\s\S]*?)(?=(?:allergies|medications|diagnosis|blood\s*type|physician|---\s*Page|$))/i,
                        /(?:vital\s*signs?|vitals)[:\s]*([^\n\r]+(?:\n[^\n\r]+)*)/i
                    ];
                    stopPatterns = ['allergies', 'medications', 'diagnosis', 'blood type', 'physician'];
                    break;
            }

            for (const pattern of patterns) {
                const match = pageText.match(pattern);
                if (match && match[1]) {
                    let content = match[1].trim();

                    // Check for stop patterns and truncate if found
                    for (const stop of stopPatterns) {
                        const stopIndex = content.toLowerCase().indexOf(stop.toLowerCase());
                        if (stopIndex > 0) {
                            content = content.substring(0, stopIndex).trim();
                        }
                    }

                    // Only add if we have meaningful content
                    if (content.length > 2 && !/^[\-\s]*$/.test(content)) {
                        console.log(`Found ${sectionType} on page ${i + 1}: "${content.substring(0, 100)}..."`);
                        results.push(content);
                    }
                }
            }
        }

        // Combine all found content
        if (results.length > 0) {
            // Join with newlines to preserve multi-line raw structure
            const combined = results.join('\n').trim();
            console.log(`Combined ${sectionType}: "${combined.substring(0, 200)}..."`);
            return this.cleanExtractedField(combined);
        }

        return null;
    }

    // Extract medications from table format (Medication | Dosage | Frequency)
    extractMedicationTable(text) {
        console.log('=== Attempting medication table extraction ===');

        // Comprehensive list of common medications for intelligent detection
        const commonMeds = [
            // Blood Pressure / Cardiovascular
            'lisinopril', 'amlodipine', 'losartan', 'metoprolol', 'atenolol', 'carvedilol',
            'hydrochlorothiazide', 'hctz', 'furosemide', 'lasix', 'spironolactone',
            'valsartan', 'olmesartan', 'irbesartan', 'diltiazem', 'verapamil', 'nifedipine',
            'clonidine', 'hydralazine', 'prazosin', 'doxazosin', 'propranolol',
            // Cholesterol
            'atorvastatin', 'lipitor', 'simvastatin', 'zocor', 'rosuvastatin', 'crestor',
            'pravastatin', 'lovastatin', 'ezetimibe', 'zetia', 'fenofibrate',
            // Diabetes
            'metformin', 'glucophage', 'glipizide', 'glyburide', 'glimepiride',
            'sitagliptin', 'januvia', 'empagliflozin', 'jardiance', 'dapagliflozin',
            'canagliflozin', 'invokana', 'liraglutide', 'victoza', 'semaglutide', 'ozempic',
            'insulin', 'lantus', 'humalog', 'novolog', 'levemir', 'tresiba',
            // Pain / Anti-inflammatory
            'ibuprofen', 'advil', 'motrin', 'naproxen', 'aleve', 'meloxicam', 'mobic',
            'celecoxib', 'celebrex', 'diclofenac', 'indomethacin', 'ketorolac',
            'acetaminophen', 'tylenol', 'aspirin', 'tramadol', 'ultram',
            'hydrocodone', 'vicodin', 'norco', 'oxycodone', 'percocet',
            'morphine', 'fentanyl', 'codeine', 'gabapentin', 'neurontin', 'pregabalin', 'lyrica',
            // Antibiotics
            'amoxicillin', 'augmentin', 'azithromycin', 'zithromax', 'zpack',
            'ciprofloxacin', 'cipro', 'levofloxacin', 'levaquin', 'moxifloxacin',
            'doxycycline', 'tetracycline', 'minocycline',
            'cephalexin', 'keflex', 'cefdinir', 'ceftriaxone', 'cefuroxime',
            'metronidazole', 'flagyl', 'clindamycin', 'vancomycin',
            'sulfamethoxazole', 'trimethoprim', 'bactrim', 'nitrofurantoin', 'macrobid',
            'penicillin', 'ampicillin', 'erythromycin', 'clarithromycin',
            // GI / Acid Reflux
            'omeprazole', 'prilosec', 'pantoprazole', 'protonix', 'esomeprazole', 'nexium',
            'lansoprazole', 'prevacid', 'rabeprazole',
            'famotidine', 'pepcid', 'ranitidine', 'zantac', 'cimetidine',
            'ondansetron', 'zofran', 'promethazine', 'phenergan', 'metoclopramide', 'reglan',
            'sucralfate', 'dicyclomine', 'bentyl', 'hyoscyamine',
            // Mental Health
            'sertraline', 'zoloft', 'escitalopram', 'lexapro', 'fluoxetine', 'prozac',
            'paroxetine', 'paxil', 'citalopram', 'celexa', 'venlafaxine', 'effexor',
            'duloxetine', 'cymbalta', 'bupropion', 'wellbutrin', 'trazodone',
            'mirtazapine', 'remeron', 'amitriptyline', 'nortriptyline',
            'alprazolam', 'xanax', 'lorazepam', 'ativan', 'clonazepam', 'klonopin',
            'diazepam', 'valium', 'buspirone', 'buspar',
            'quetiapine', 'seroquel', 'risperidone', 'risperdal', 'olanzapine', 'zyprexa',
            'aripiprazole', 'abilify', 'lithium', 'lamotrigine', 'lamictal',
            'zolpidem', 'ambien', 'eszopiclone', 'lunesta', 'temazepam',
            // Respiratory
            'albuterol', 'proventil', 'ventolin', 'levalbuterol', 'xopenex', 'proair',
            'fluticasone', 'flovent', 'flonase', 'budesonide', 'pulmicort',
            'montelukast', 'singulair', 'tiotropium', 'spiriva', 'ipratropium', 'atrovent',
            'advair', 'symbicort', 'breo', 'dulera', 'benzonatate', 'tessalon',
            'guaifenesin', 'mucinex', 'dextromethorphan', 'pseudoephedrine', 'sudafed',
            'cetirizine', 'zyrtec', 'loratadine', 'claritin', 'fexofenadine', 'allegra',
            'diphenhydramine', 'benadryl', 'hydroxyzine', 'vistaril',
            // Thyroid
            'levothyroxine', 'synthroid', 'levoxyl', 'liothyronine', 'cytomel',
            'methimazole', 'propylthiouracil',
            // Blood Thinners
            'warfarin', 'coumadin', 'heparin', 'enoxaparin', 'lovenox',
            'apixaban', 'eliquis', 'rivaroxaban', 'xarelto', 'dabigatran', 'pradaxa',
            'clopidogrel', 'plavix', 'ticagrelor', 'brilinta', 'prasugrel',
            // Steroids
            'prednisone', 'prednisolone', 'methylprednisolone', 'medrol', 'dexamethasone',
            'hydrocortisone', 'triamcinolone', 'betamethasone',
            // Other Common
            'alendronate', 'fosamax', 'vitamin', 'calcium', 'ferrous', 'iron',
            'potassium', 'magnesium', 'b12', 'folic', 'multivitamin',
            'tamsulosin', 'flomax', 'finasteride', 'dutasteride', 'alfuzosin', 'silodosin',
            'oxybutynin', 'tolterodine', 'solifenacin', 'mirabegron',
            'sildenafil', 'viagra', 'tadalafil', 'cialis',
            'cyclobenzaprine', 'flexeril', 'methocarbamol', 'robaxin', 'baclofen', 'tizanidine',
            'colchicine', 'allopurinol', 'febuxostat',
            // Newer medications (GLP-1, weight loss, etc.)
            'tirzepatide', 'mounjaro', 'zepbound', 'wegovy', 'rybelsus', 'trulicity', 'dulaglutide',
            'saxenda', 'contrave', 'qsymia', 'phentermine'
        ];

        let medications = [];

        // Helper to check if a word is a header word (not a medication)
        const isHeaderWord = (word) => {
            const headers = ['medication', 'medications', 'drug', 'drugs', 'dosage', 'dose',
                'frequency', 'schedule', 'name', 'instructions', 'route', 'current',
                'strength', 'take', 'purpose', 'comments', 'special', 'home', 'list',
                'oral', 'tablet', 'capsule', 'how', 'new', 'directions'];
            return headers.includes(word.toLowerCase().trim());
        };

        // Method 1: Look for "Current Medications" section with table format
        const currentMedsMatch = text.match(/Current\s*Medications?([\s\S]*?)(?=Allergies|Allergy|Chronic|Surgeries|Emergency|Diagnosis|Vital|---\s*Page|$)/i);

        if (currentMedsMatch) {
            const medsSection = currentMedsMatch[1];
            console.log('Found Current Medications section:', medsSection);

            // Split into lines and process each
            const lines = medsSection.split('\n');

            for (const line of lines) {
                const trimmedLine = line.trim();
                if (!trimmedLine || trimmedLine.length < 3) continue;

                // Skip header lines
                if (/^(Medication|Drug|Dosage|Frequency|Name|Instructions)/i.test(trimmedLine)) continue;

                // Pattern 1: DrugName followed by dosage (e.g., "Lisinopril 10mg once daily")
                const fullPattern = /^([A-Za-z]+)\s+(\d+(?:\.\d+)?\s*(?:mg|mcg|ml|g|units?|IU))\s*(.*)/i;
                const fullMatch = trimmedLine.match(fullPattern);

                if (fullMatch && !isHeaderWord(fullMatch[1])) {
                    const medEntry = `${fullMatch[1]} ${fullMatch[2]}${fullMatch[3] ? ' ' + fullMatch[3].trim() : ''}`.trim();
                    if (!medications.some(m => m.toLowerCase().startsWith(fullMatch[1].toLowerCase()))) {
                        medications.push(medEntry);
                        console.log(`Found medication (full pattern): ${medEntry}`);
                    }
                    continue;
                }

                // Pattern 2: Check if line contains any known medication name
                for (const med of commonMeds) {
                    if (trimmedLine.toLowerCase().includes(med.toLowerCase())) {
                        // Extract the full medication entry from the line
                        const medPattern = new RegExp(`(${med})\\s*(\\d+(?:\\.\\d+)?\\s*(?:mg|mcg|ml|g|units?|IU)?)?\\s*(.*)`, 'i');
                        const medMatch = trimmedLine.match(medPattern);

                        if (medMatch && !medications.some(m => m.toLowerCase().includes(med.toLowerCase()))) {
                            const medEntry = [medMatch[1], medMatch[2], medMatch[3]]
                                .filter(p => p && p.trim())
                                .join(' ')
                                .trim();
                            medications.push(medEntry);
                            console.log(`Found medication (by name): ${medEntry}`);
                        }
                        break; // Found a medication in this line, move to next line
                    }
                }
            }
        }

        // Method 2: Search entire text for known medications if section search failed
        if (medications.length === 0) {
            console.log('Section search failed, scanning entire text for medications...');

            for (const med of commonMeds) {
                // Pattern to capture medication with optional dosage and frequency
                const medPattern = new RegExp(
                    `\\b(${med})\\b\\s*(\\d+(?:\\.\\d+)?\\s*(?:mg|mcg|ml|g|units?|IU)?)?\\s*((?:once|twice|three|daily|weekly|monthly|as\\s*needed|prn|bid|tid|qid|qd|qod|hs|q\\d+h?|every)[^\\n]{0,30})?`,
                    'gi'
                );

                const matches = text.matchAll(medPattern);
                for (const match of matches) {
                    if (!medications.some(m => m.toLowerCase().includes(med.toLowerCase()))) {
                        const medEntry = [match[1], match[2], match[3]]
                            .filter(p => p && p.trim())
                            .join(' ')
                            .trim();
                        if (medEntry.length > 2) {
                            medications.push(medEntry);
                            console.log(`Found medication in full text: ${medEntry}`);
                        }
                    }
                }
            }
        }

        // Method 3: Look for any word followed by dosage pattern (last resort)
        if (medications.length === 0) {
            console.log('Trying last resort dosage pattern search...');
            const dosagePattern = /([A-Za-z]{3,})\s+(\d+(?:\.\d+)?\s*(?:mg|mcg|ml|g|units?|IU))\s*((?:once|twice|daily|weekly|prn)?[^\n]{0,20})/gi;

            let match;
            while ((match = dosagePattern.exec(text)) !== null) {
                if (!isHeaderWord(match[1]) && match[1].length > 2) {
                    const medEntry = `${match[1]} ${match[2]}${match[3] ? ' ' + match[3].trim() : ''}`.trim();
                    if (!medications.some(m => m.toLowerCase().startsWith(match[1].toLowerCase()))) {
                        medications.push(medEntry);
                        console.log(`Found medication (dosage pattern): ${medEntry}`);
                    }
                }
            }
        }

        // Method 4: Parenthetical format - "drugname (details with dosage)"
        // Handles formats like: "acetaminophen (acetaminophen 325 mg oral tablet)"
        if (medications.length < 3) {
            console.log('Trying parenthetical format search...');
            const parenPattern = /([a-zA-Z]{3,20})\s*\(([^)]*\d+\s*(?:mg|mcg|ml|mL|g|units)[^)]*)\)/gi;

            let match;
            while ((match = parenPattern.exec(text)) !== null) {
                const drugName = match[1].trim();
                const details = match[2].trim();

                if (!isHeaderWord(drugName) && drugName.length > 2) {
                    const dosageMatch = details.match(/(\d+(?:\.\d+)?\s*(?:mg|mcg|ml|mL|g|units))/i);
                    const dosage = dosageMatch ? dosageMatch[1] : '';
                    const medEntry = `${drugName} ${dosage}`.trim();

                    if (!medications.some(m => m.toLowerCase().includes(drugName.toLowerCase()))) {
                        medications.push(medEntry);
                        console.log(`Found medication (parenthetical): ${medEntry}`);
                    }
                }
            }
        }

        if (medications.length > 0) {
            const result = medications.join('; ');
            console.log('Final medications extracted:', result);
            return result;
        }

        return null;
    }

    extractFieldWithDebug(text, patterns, fieldName) {
        console.log(`Testing ${patterns.length} patterns for ${fieldName}:`);

        // Special handling for name field - check for combined pattern first
        if (fieldName === 'name') {
            console.log('=== SPECIAL NAME HANDLING ===');
            const combinedMatch = text.match(/LastName:([A-Za-z]+)First:([A-Za-z]+)/i);
            if (combinedMatch) {
                const fullName = `${combinedMatch[2]} ${combinedMatch[1]}`; // First Last
                console.log('✓ Found combined name pattern:', fullName);
                return fullName;
            }
            console.log('No combined pattern found, trying individual patterns...');
        }

        // Special handling for dateOfBirth - show all potential dates first
        if (fieldName === 'dateOfBirth') {
            console.log('=== ALL DATES IN TEXT ===');
            const allDateMatches = text.match(/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/g);
            if (allDateMatches) {
                console.log('All date patterns found:', allDateMatches);
            } else {
                console.log('No date patterns found in text');
            }
            console.log('========================');
        }

        for (let i = 0; i < patterns.length; i++) {
            const pattern = patterns[i];
            console.log(`  Pattern ${i + 1}: ${pattern}`);

            const matches = text.match(pattern);
            if (matches && matches.length > 1) {
                const extracted = matches[1].trim();
                if (extracted && extracted.length > 1) {
                    console.log(`  ✓ Match found: "${extracted}"`);

                    // For dates, show the context around the match
                    if (fieldName === 'dateOfBirth') {
                        const matchIndex = text.indexOf(matches[0]);
                        const contextStart = Math.max(0, matchIndex - 50);
                        const contextEnd = Math.min(text.length, matchIndex + matches[0].length + 50);
                        const context = text.substring(contextStart, contextEnd);
                        console.log(`  Context: "...${context}..."`);
                    }

                    return extracted;
                } else {
                    console.log(`  - Match found but too short: "${extracted}"`);
                }
            } else {
                console.log(`  - No match`);
            }
        }
        return null;
    }

    extractField(text, patterns) {
        for (const pattern of patterns) {
            const matches = text.match(pattern);
            if (matches && matches.length > 1) {
                const extracted = matches[1].trim();
                if (extracted && extracted.length > 1) {
                    return extracted;
                }
            }
        }
        return null;
    }

    formatName(name) {
        if (!name) {
            console.log('formatName: name is null/undefined');
            return null;
        }

        console.log('formatName input:', name);

        // Clean and format name
        const formatted = name.replace(/[^a-z\s,\.]/gi, '')
            .split(' ')
            .filter(word => word.length > 1)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');

        console.log('formatName output:', formatted);
        return formatted || name; // Return original if formatting fails
    }

    formatDate(dateStr) {
        if (!dateStr) return null;

        try {
            console.log('Formatting date:', dateStr);

            // VALIDATION: Make sure it looks like a date (contains digits and separators)
            // Reject anything that doesn't have digits and slashes/dashes/dots
            if (!/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/.test(dateStr)) {
                console.log('Rejecting invalid date format:', dateStr);
                return null;
            }

            // Handle 2-digit year format like 05/16/04
            if (/^\d{2}\/\d{2}\/\d{2}$/.test(dateStr)) {
                const parts = dateStr.split('/');
                const year = parseInt(parts[2]);
                // Assume years 00-30 are 2000s, 31-99 are 1900s
                const fullYear = year <= 30 ? 2000 + year : 1900 + year;
                const fullDate = `${parts[0]}/${parts[1]}/${fullYear}`;
                console.log('Converted 2-digit year to:', fullDate);
                return fullDate;
            }

            // Try to parse different date formats
            const date = new Date(dateStr);
            if (!isNaN(date.getTime())) {
                const formatted = date.toLocaleDateString('en-US');
                console.log('Formatted date to:', formatted);
                return formatted;
            }
        } catch (error) {
            console.warn('Date parsing error:', error);
        }

        console.log('Returning original date:', dateStr);
        return dateStr; // Return original if can't format
    }

    formatPhone(phone) {
        if (!phone) return null;

        // Clean phone number
        const cleaned = phone.replace(/[^\d+]/g, '');

        // Format based on length
        if (cleaned.length === 10) {
            return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
        } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
            return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
        }

        return phone; // Return original if can't format
    }

    validateAge(age) {
        if (!age) return null;

        const ageNum = parseInt(age);
        if (ageNum > 0 && ageNum < 150) {
            return ageNum.toString();
        }

        return null;
    }

    formatNationality(nationality) {
        if (!nationality) return null;

        // Add spaces before capital letters (for concatenated text like "oftheUnitedStates")
        const formatted = nationality
            .replace(/([a-z])([A-Z])/g, '$1 $2')
            .replace(/^of\s*the\s*/i, '') // Remove "of the" prefix
            .trim();

        return formatted || nationality;
    }

    // Calculate confidence score for extracted field
    calculateConfidence(field, value, context) {
        if (!value) return 0;

        let score = 50; // Base score for a regex match

        const lowerValue = value.toLowerCase();
        const lowerContext = context ? context.toLowerCase() : '';

        // 1. Proximity to likely labels (+10 to +20)
        const labels = {
            name: ['name', 'patient', 'full'],
            dateOfBirth: ['birth', 'dob', 'born'],
            medicalRecordNumber: ['mrn', 'id', 'record'],
            medications: ['medication', 'rx', 'drug', 'prescription']
        };

        if (labels[field]) {
            for (const label of labels[field]) {
                if (lowerContext.includes(label)) {
                    score += 15;
                    break;
                }
            }
        }

        // 2. Medical keyword alignment (+10 to +30)
        if (field === 'medications') {
            const hasUnit = this.medicalKeywords.units.some(u => lowerValue.includes(u));
            const hasFreq = this.medicalKeywords.frequencies.some(f => lowerValue.includes(f));
            const hasRoute = this.medicalKeywords.routes.some(r => lowerValue.includes(r));

            if (hasUnit) score += 10;
            if (hasFreq) score += 10;
            if (hasRoute) score += 10;
        }

        // 3. Negative signals (-20 to -40)
        if (value.length < 2) score -= 30;
        if (/\d/.test(value) && (field === 'name' || field === 'physician')) score -= 40;
        if (lowerValue.includes('page') || lowerValue.includes('date')) score -= 20;

        // Cap score
        return Math.max(0, Math.min(100, score));
    }

    calculateAgeFromDate(dateStr) {
        try {
            if (!dateStr) return null;

            console.log('Calculating age from:', dateStr);

            let birthDate;

            // Try parsing different date formats
            // Format: MM/DD/YY or MM/DD/YYYY
            const mmddyyMatch = dateStr.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);

            if (mmddyyMatch) {
                let month = parseInt(mmddyyMatch[1]) - 1; // JS months are 0-indexed
                let day = parseInt(mmddyyMatch[2]);
                let year = parseInt(mmddyyMatch[3]);

                // Handle 2-digit years
                if (year < 100) {
                    // If year is less than 30, assume 2000s, otherwise 1900s
                    year = year < 30 ? 2000 + year : 1900 + year;
                }

                birthDate = new Date(year, month, day);
                console.log('Parsed birthdate:', birthDate);
            } else {
                // Fallback to standard parsing
                birthDate = new Date(dateStr);
            }

            if (isNaN(birthDate.getTime())) {
                console.log('Invalid date');
                return null;
            }

            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();

            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }

            console.log('Calculated age:', age);
            return age > 0 && age < 150 ? age.toString() : null;
        } catch (error) {
            console.warn('Age calculation error:', error);
            return null;
        }
    }

    parseMedicationTable(text) {
        console.log('Smart Parser: Starting medication extraction');

        // 1. Isolate the medication section
        const headerRegex = /(?:Home\s*Medication\s*List|Current\s*Medications?|Medications?(:?\s*List)?|Rx|Prescriptions?)/i;
        const footerRegex = /(?:\n\s*(?:Allergies|Diagnosis|Vitals?|Blood|Emergency|Physician|Notes|Page|$))/i;

        const match = text.match(new RegExp(headerRegex.source + '\\s*[:\\.]?\\s*([\\s\\S]*?)' + footerRegex.source, 'i'));
        let rawSection = '';
        if (!match) {
            console.log('Smart Parser: Could not isolate medication section.');
            // Fallback: search for specific indicators if standard sectioning fails
            if (text.toLowerCase().includes('medication')) {
                console.log('Smart Parser: Using whole text fallback for medications');
                rawSection = text;
            } else {
                return null;
            }
        } else {
            rawSection = match[1].trim();
        }

        console.log('Smart Parser: Section Identified');

        // 2. Structured Parsing Logic
        const lines = rawSection.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
        const structuredItems = [];
        let currentItem = null;

        for (const line of lines) {
            // Skip header artifacts
            if (/Medication|Strength|How\s*to\s*Take|Purpose|Prescription|Location|Comments|Changes/i.test(line)) continue;

            // NEW: Detection without pipes
            // A drug name often has mg, mcg, mL, tablet, caps, etc.
            const hasMedIndicators = /\d+\s*(?:mg|mcg|mL|ml|tablet|tabs|caps|units|iu|%)/i.test(line);
            const hasPipe = line.includes('|');
            const parts = hasPipe ? line.split('|').map(p => p.trim()) : [line];

            // If the line has strong medication indicators OR looks like a new row header
            const isNewRow = (hasPipe && parts[0].length > 3) ||
                (hasMedIndicators && line.length > 5 && !line.includes(':'));

            if (isNewRow) {
                if (currentItem) structuredItems.push(currentItem);

                // If no pipe, try to separate drug and instructions heuristically
                let drug = parts[0] || '';
                let instructions = parts[1] || '';
                let purpose = parts[2] || '';

                // SMART CLEANING: Remove redundant generics in drug name
                // Example: "acetaminophen (acetaminophen 325 mg oral tablet)" -> "acetaminophen"
                if (drug.includes('(')) {
                    const firstWord = drug.split(/[^a-zA-Z]/)[0].toLowerCase();
                    const parenMatch = drug.match(/\(([^)]+)\)/);
                    if (parenMatch && firstWord.length > 3) {
                        const generic = parenMatch[1].toLowerCase();
                        if (generic.startsWith(firstWord)) {
                            // It's a repetition, keep only the brand/generic part and dosage info outside
                            drug = drug.replace(/\([^)]+\)/, '').trim();
                        }
                    }
                }

                if (hasPipe) {
                    // CROSS-COLUMN SEMANTIC FIX: Check if Purpose contains frequency info (common OCR layout error)
                    const hasFreqInPurpose = this.medicalKeywords.frequencies.some(f => purpose.toLowerCase().includes(f));
                    if (hasFreqInPurpose && !instructions.toLowerCase().includes('every') && !instructions.toLowerCase().includes('daily')) {
                        instructions = (instructions + ' ' + purpose).trim();
                        purpose = '';
                    }
                } else if (!hasPipe && hasMedIndicators) {
                    // ... (rest of the non-piped logic remains same or improved)
                    const unitPattern = new RegExp(`(\\d+\\s*(?:${this.medicalKeywords.units.join('|')}))`, 'i');
                    const unitMatch = line.match(unitPattern);

                    if (unitMatch) {
                        const unitIndex = line.indexOf(unitMatch[1]);
                        drug = line.substring(0, unitIndex).trim();
                        instructions = line.substring(unitIndex).trim();

                        // Look for purpose keywords
                        for (const p of this.medicalKeywords.purposes) {
                            const pIndex = instructions.toLowerCase().indexOf(` ${p} `);
                            if (pIndex !== -1) {
                                purpose = instructions.substring(pIndex).trim();
                                instructions = instructions.substring(0, pIndex).trim();
                                break;
                            }
                        }
                    } else {
                        // Fallback to parentheses split
                        const splitMatch = line.match(/^([^\(]+(?:\([^\)]+\))*)\s*(\d+.*)$/);
                        if (splitMatch) {
                            drug = splitMatch[1].trim();
                            instructions = splitMatch[2].trim();
                        }
                    }
                }

                currentItem = {
                    drug: drug,
                    instructions: instructions,
                    purpose: purpose,
                    raw: line,
                    confidence: this.calculateConfidence('medications', line, rawSection)
                };
            } else if (currentItem) {
                // Continuation line
                if (hasPipe) {
                    currentItem.drug += (parts[0] ? ' ' + parts[0] : '');

                    // Check if continuation in Purpose column is actually an instruction
                    const looksLikeInstruction = this.medicalKeywords.frequencies.some(f => (parts[2] || '').toLowerCase().includes(f));
                    if (looksLikeInstruction) {
                        currentItem.instructions += (parts[1] ? ' ' + parts[1] : '') + (parts[2] ? ' ' + parts[2] : '');
                    } else {
                        currentItem.instructions += (parts[1] ? ' ' + parts[1] : '');
                        currentItem.purpose += (parts[2] ? ' ' + parts[2] : '');
                    }
                    currentItem.raw += '\n' + line;
                    currentItem.confidence = Math.max(currentItem.confidence, this.calculateConfidence('medications', line, rawSection));
                } else {
                    // Check if this un-piped text is actually a purpose or instruction
                    const looksLikeInstruction = this.medicalKeywords.frequencies.some(f => line.toLowerCase().includes(f)) ||
                        this.medicalKeywords.indicators.some(i => line.toLowerCase().includes(i));

                    if (looksLikeInstruction) {
                        currentItem.instructions += ' ' + line;
                    } else {
                        currentItem.drug += ' ' + line;
                    }
                    currentItem.raw += '\n' + line;
                }
            }
        }

        if (currentItem) structuredItems.push(currentItem);

        // Return both for the dual-mode UI
        return {
            raw: rawSection,
            items: structuredItems.map(item => ({
                drug: this.cleanExtractedField(item.drug),
                instructions: this.cleanExtractedField(item.instructions),
                purpose: this.cleanExtractedField(item.purpose),
                confidence: item.confidence
            }))
        };
    }

    // Extract Pharmacy Header Info
    extractPharmacyInfo(text) {
        // Look for the "Patient Pharmacy" section at the top
        const pharmacySection = text.match(/Patient\s*Pharmacy\s*[:\n]([\s\S]*?)(?=Note:|Home\s*Medication|Full\s*Name)/i);
        if (pharmacySection) {
            let lines = pharmacySection[1].split('\n').map(l => l.trim()).filter(l => l.length > 5);
            // Clean out headers like "Patient Pharmacy:" if they got captured
            lines = lines.map(line => line.replace(/^Patient\s*Pharmacy:\s*/i, '').trim()).filter(l => l.length > 0);

            return {
                name: lines[0] || 'Unknown Pharmacy',
                address: lines[1] || '',
                phone: (lines.find(l => /\(\d{3}\)/.test(l)) || '').replace(/[^\d\(\)\-\.\s]/g, '')
            };
        }
        return null;
    }

    // Specialized validator for drugs (allows numbers like "CoQ10", "Omega-3")
    isValidDrug(drugStr) {
        if (!drugStr || drugStr.length < 3) return false;
        // Drugs CAN have numbers, unlike people names
        // Reject only if it looks like pure garbage or headers
        if (/^(Medication|Strength|Purpose|Date|Page)$/i.test(drugStr)) return false;
        return true;
    }

    // Helper to validate if a string looks like a real name
    isValidName(nameStr) {
        if (!nameStr || nameStr.length < 3) return false;

        // Debug logging for name validation
        // console.log(`Validating name: "${nameStr}"`);

        // Reject if contains digits
        if (/\d/.test(nameStr)) {
            console.log(`❌ Rejecting name "${nameStr}" (Numeric)`);
            return false;
        }

        // Explicit rejection for known bad pattern
        if (nameStr.toLowerCase().startsWith('special')) {
            console.log(`❌ Rejecting name "${nameStr}" (Starts with Special)`);
            return false;
        }

        // Reject known headers/garbage
        const stopWords = [
            'prescription', 'instruction', 'medication', 'page', 'date', 'time',
            'home', 'list', 'history', 'diagnosis', 'allergies', 'vitals',
            'admit', 'result', 'report', 'scan', 'ezrx', 'extractor',
            'special', 'instructic', 'sheet', 'table', 'form', 'dob', 'sex',
            'patient', 'information', 'details', 'value', 'prescription',
            'location', 'comments', 'changes', 'strength'
        ];

        const lowerName = nameStr.toLowerCase();
        for (const word of stopWords) {
            if (lowerName.includes(word)) {
                console.log(`❌ Rejecting name "${nameStr}" (Contains stop word: "${word}")`);
                return false;
            }
        }

        return true;
    }

    // Additional method to extract all potential matches for review
    extractAllMatches(text) {
        const allMatches = {};
        const cleanText = this.cleanText(text);

        for (const [field, patterns] of Object.entries(this.patterns)) {
            allMatches[field] = [];

            for (const pattern of patterns) {
                let match;
                const globalPattern = new RegExp(pattern.source, pattern.flags + (pattern.flags.includes('g') ? '' : 'g'));

                while ((match = globalPattern.exec(cleanText)) !== null) {
                    if (match.length > 1 && match[1].trim()) {
                        allMatches[field].push(match[1].trim());
                    }
                }
            }

            // Remove duplicates
            allMatches[field] = [...new Set(allMatches[field])];
        }

        return allMatches;
    }
}

// Export for use in other modules
window.InformationExtractor = InformationExtractor;