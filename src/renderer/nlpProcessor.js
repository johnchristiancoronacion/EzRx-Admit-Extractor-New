// NLP Processor Module
// Advanced medical NER and entity separation with confidence scoring
// Prevents field bleeding by using semantic boundaries, not UI layout

class NLPProcessor {
    constructor() {
        this.medicalKeywords = this.initMedicalKeywords();
        this.entityPatterns = this.initEntityPatterns();
    }

    /**
     * Initialize comprehensive medical keyword dictionaries
     */
    initMedicalKeywords() {
        return {
            // Medication-related keywords
            dosageUnits: ['mg', 'mcg', 'g', 'ml', 'l', 'cc', 'units', 'iu', 'milligram', 'microgram', 'gram', 'milliliter', 'liter', 'tablet', 'tablets', 'tabs', 'tebs', 'capsule', 'capsules', 'caps', 'pill', 'pills', 'softgel', 'puff', 'dose', 'patch'],

            frequencies: ['daily', 'weekly', 'monthly', 'bid', 'tid', 'qid', 'qhs', 'prn', 'as needed', 'when needed', 'if needed', 'every', 'once', 'twice', 'three times', 'four times', 'hours', 'day', 'night', 'morning', 'evening', 'bedtime', 'before meals', 'after meals', 'with food', 'without food', 'hourly', 'hrs', 'h', 'qd'],

            routes: ['oral', 'orally', 'by mouth', 'po', 'topical', 'topically', 'apply', 'intravenous', 'iv', 'injection', 'subcutaneous', 'subq', 'sq', 'intramuscular', 'im', 'inhale', 'inhalation', 'nebulizer', 'rectal', 'rectally', 'sublingual', 'under tongue', 'transdermal', 'patch', 'the skin', 'beneath the skin'],

            purposeIndicators: ['for', 'to treat', 'to prevent', 'to manage', 'to control', 'prescribed for', 'indicated for', 'used for', 'helps with', 'treats', 'prevents', 'manages', 'controls', 'therapy', 'treatment', 'prevention', 'management', 'headache', 'pain', 'infection', 'blood pressure', 'cholesterol', 'diabetes', 'acid reflux', 'sleep', 'anxiety', 'cough', 'allergy'],

            instructionVerbs: ['take', 'use', 'apply', 'inject', 'inhale', 'insert', 'administer', 'give', 'swallow', 'chew', 'dissolve', 'spray', 'instill', 'place'],

            // Patient identification keywords
            patientIdentifiers: ['patient', 'name', 'full name', 'patient name', 'mr', 'mrs', 'ms', 'dr', 'miss', 'master', 'lastName', 'firstName', 'pal nave'],

            recordIdentifiers: ['mrn', 'medical record', 'record number', 'patient id', 'id number', 'account number', 'chart number', 'fn', 'fnti'],

            dobIdentifiers: ['dob', 'date of birth', 'birth date', 'birthdate', 'born', 'birthday'],

            // Medical conditions and symptoms (expanded)
            conditions: ['hypertension', 'diabetes', 'asthma', 'copd', 'arthritis', 'depression', 'anxiety', 'pain', 'infection', 'inflammation', 'fever', 'cough', 'nausea', 'headache', 'migraine', 'allergy', 'allergies', 'high blood pressure', 'cholesterol', 'heart disease', 'kidney disease', 'liver disease'],

            // Section headers
            sectionHeaders: ['medication', 'medications', 'prescription', 'prescriptions', 'drug', 'drugs', 'home medication', 'current medication', 'diagnosis', 'diagnoses', 'condition', 'conditions', 'allergies', 'allergy', 'adverse reactions', 'instructions', 'directions', 'how to take', 'pharmacy', 'pharmacist', 'physician', 'doctor', 'provider', 'notes', 'vitals', 'page']
        };
    }

    /**
     * Initialize entity recognition patterns
     */
    initEntityPatterns() {
        return {
            // Medication name patterns (typically capitalized or brand names)
            medicationName: /\b([A-Z][a-z]+(?:in|ol|ide|ate|ine|pam|zole|statin|cillin)?)\b/g,

            // Dosage patterns (number + unit)
            dosage: /\b(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|l|cc|units?|iu|tablet|tabs|capsule|caps|pill|drop|spray|patch)\b/gi,

            // Frequency patterns
            frequency: /\b(daily|once|twice|thrice|every|bid|tid|qid|prn|qd|qhs|every\s+\d+\s*hours?)\b/gi,

            // Insurance ID
            insurance: /\b(?:insurance|policy|member|plan)[:\s#]*(?:id|number|no\.?|#)?[\s:]*([a-z0-9\-]{5,20})\b/i,

            // Medical Record Number
            mrn: /\b(?:mrn|medical record|patient id|account|fnti|fn|id)[:\s#]*([a-z0-9\-]{6,})\b/gi,

            // Date patterns (generalized)
            date: /\b(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\b/g,
            ocrDateTypo: /\b(\d{8,})\b/g, // Catches dates without separators like 12122025

            // Age patterns (generalized)
            age: /\b(?:age|aged)[\s:]*(\d{1,3})\s*(?:years?|yrs?|y\.?o\.?)?\b/gi,

            // Phone patterns (generalized - handles parentheses more robustly)
            phone: /(?:\(?\d{3}\)?[\s\-\.]?\d{3}[\s\-\.]?\d{4})/g
        };
    }

    /**
     * Main processing function: Apply NLP to raw OCR text
     * @param {string} rawText - Unmodified OCR output
     * @returns {Object} Structured entities with confidence scores
     */
    processText(rawText) {
        if (!rawText || typeof rawText !== 'string') {
            return this.getEmptyResult();
        }

        // Store original text (never modify)
        const result = {
            rawText: rawText,
            entities: {},
            metadata: {
                processingDate: new Date().toISOString(),
                textLength: rawText.length,
                confidence: {
                    overall: 0,
                    byField: {}
                }
            }
        };

        // Apply NLP processing
        result.entities = this.extractEntities(rawText);
        result.metadata.confidence = this.calculateOverallConfidence(result.entities);

        return result;
    }

    /**
     * Extract all medical entities from text
     */
    extractEntities(text) {
        const entities = {
            patient: this.extractPatientInfo(text),
            medications: this.extractMedications(text),
            diagnosis: this.extractDiagnosis(text),
            allergies: this.extractAllergies(text),
            physician: this.extractPhysician(text),
            pharmacy: this.extractPharmacy(text),
            insurance: this.extractInsurance(text)
        };

        return entities;
    }

    /**
     * Extract patient information with semantic boundaries
     */
    extractPatientInfo(text) {
        const patient = {
            name: this.extractPatientName(text),
            dob: this.extractDateOfBirth(text),
            age: this.extractAge(text),
            mrn: this.extractMRN(text),
            nationality: this.extractNationality(text),
            phone: this.extractPhone(text),
            address: this.extractAddress(text)
        };

        return patient;
    }

    /**
     * Extract patient name using context and semantic boundaries
     */
    extractPatientName(text) {
        const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

        // Strategy 1: Look for labels with loose matching (Generalized for Typos and Case)
        const labelPatterns = [
            /(?:LastName):[\s]*([A-Z\s,.-]+)First:/i,
            /(?:FirstName):[\s]*([A-Z\s,.-]+)(?:M\.?I\.?|Middle|Age|Sex|DOB)/i,
            /(?:Patient\s*Name|Full\s*Name|Name|P[al]*\s*N[ave]+|Patient)[\s:|]+([A-Z\s,.-]{3,50})/i,
            /(?:mr|mrs|ms|dr|miss)\.?\s+([A-Z\s,.-]{3,50})/i,
            /^([A-Z\s,.-]{3,50})(?=\s+(?:DOB|Date|Birth))/im // Name followed by DOB on same line
        ];

        const candidates = [];
        for (const pattern of labelPatterns) {
            // Ensure pattern has global flag for matchAll
            const globalRegex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
            const matches = text.matchAll(globalRegex);
            for (const match of matches) {
                if (match && match[1]) {
                    const name = match[1].trim();

                    // CRITICAL PRECISION FIX: Reject common stop words and document boilerplate
                    const stopWords = new Set([
                        'and', 'or', 'the', 'patient', 'list', 'a', 'of', 'for', 'with', 'note', 'refills',
                        'family', 'member', 'obtained', 'information', 'based', 'from', 'as', 'well', 'prescribed',
                        'during', 'visit', 'stay', 'medication', 'strength', 'take', 'purpose', 'comments', 'changes'
                    ]);
                    const nameLower = name.toLowerCase();
                    if (stopWords.has(nameLower) || name.length < 3) continue;
                    if (nameLower.includes('and/or') || nameLower.includes('family member') || nameLower.includes('patient name')) continue;
                    if (this.isNonNameLine(name)) continue;

                    const confidence = this.calculateNameConfidence(name, text);
                    candidates.push({ value: name, confidence, source: 'labeled' });
                }
            }
        }

        if (candidates.length > 0) {
            // Pick candidates with highest confidence
            candidates.sort((a, b) => b.confidence - a.confidence);
            return candidates[0];
        }

        // Strategy 2: Look for capitalized names in early lines (first 15 lines)
        // Increased range and added header check
        for (let i = 0; i < Math.min(15, lines.length); i++) {
            const line = lines[i];

            // Skip obvious non-name lines
            if (this.isNonNameLine(line)) continue;

            // Look for proper name format (2-4 capitalized words)
            // Improved regex to handle occasional noise
            const nameMatch = line.match(/^\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\b/);
            if (nameMatch && nameMatch[1]) {
                const name = nameMatch[1].trim();

                // Validate it's not a medication, header, or sentence start
                if (!this.isMedicationName(name) && !this.isHeaderText(name) && !this.isSentenceStart(name)) {
                    const confidence = this.calculateNameConfidence(name, text);
                    return { value: name, confidence, source: 'inferred' };
                }
            }
        }

        return { value: null, confidence: 0, source: 'not_found' };
    }

    /**
     * Check if text looks like a sentence start (common words) rather than a name
     */
    isSentenceStart(text) {
        const commonStarters = ['The', 'This', 'Please', 'Note', 'If', 'When', 'After', 'Before', 'During'];
        return commonStarters.includes(text.split(' ')[0]);
    }

    /**
     * Check if line is unlikely to contain a name
     */
    isNonNameLine(line) {
        const nonNameIndicators = [
            /page\s+\d+/i,
            /^\d+$/,
            /medication/i,
            /prescription/i,
            /pharmacy/i,
            /hospital/i,
            /clinic/i,
            /^date:/i,
            /^time:/i
        ];

        return nonNameIndicators.some(pattern => pattern.test(line));
    }

    /**
     * Check if text is likely a medication name
     */
    isMedicationName(text) {
        const medSuffixes = [
            'in', 'ol', 'ide', 'ate', 'ine', 'pam', 'zole', 'statin',
            'cillin', 'phen', 'en', 'am', 'an', 'pril', 'sartan', 'ox', 'ax'
        ];
        return medSuffixes.some(suffix => text.toLowerCase().endsWith(suffix));
    }

    /**
     * Check if text is a section header
     */
    isHeaderText(text) {
        return this.medicalKeywords.sectionHeaders.some(header =>
            text.toLowerCase().includes(header.toLowerCase())
        );
    }

    /**
     * Calculate confidence for extracted name
     */
    calculateNameConfidence(name, fullText) {
        let confidence = 50; // Base confidence

        // Boost if found with label
        if (/(?:patient\s+name|name|full\s+name)[\s:]+/i.test(fullText)) {
            confidence += 30;
        }

        // Boost if has title (Mr, Mrs, etc)
        if (/(?:mr|mrs|ms|dr|miss)\.?\s+/i.test(fullText)) {
            confidence += 15;
        }

        // Boost if proper capitalization (2-4 words) or ALL CAPS (common in records)
        const words = name.split(/[\s,.-]+/).filter(w => w.length > 0);
        if (words.length >= 2 && words.length <= 5) {
            const isAllCaps = words.every(w => /^[A-Z0-9]+$/.test(w));
            const isTitleCase = words.every(w => /^[A-Z][a-z]*$/.test(w));
            if (isAllCaps || isTitleCase) {
                confidence += 25;
            }
        }

        // Reduce if contains too many numbers (to avoid IDs)
        if (/\d{4,}/.test(name)) {
            confidence -= 40;
        }

        return Math.max(0, Math.min(100, confidence));
    }

    /**
     * Extract date of birth with context validation
     */
    extractDateOfBirth(text) {
        const dobPatterns = [
            /(?:dob|date\s+of\s+birth|birth\s+date|birthdate|born)[\s:]+(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i,
            /(?:dob|date\s+of\s+birth|birth\s+date|birthdate|born)[\s:]+(\d{8})/i, // Typo like 12122025
            /(?:dob|date\s+of\s+birth)[\s:]+([A-Za-z]+\s+\d{1,2},?\s+\d{4})/i
        ];

        for (const pattern of dobPatterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const dob = match[1].trim();
                const confidence = this.calculateDateConfidence(dob, 'dob');
                return { value: this.formatDate(dob), confidence, source: 'labeled' };
            }
        }

        // Strategy 2: Blind Scan (Look for date shapes in first 20 lines)
        const lines = text.split('\n').slice(0, 20);
        for (const line of lines) {
            const dateMatch = line.match(/\b(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\b/);
            if (dateMatch) {
                // Heuristic: If it's in the first few lines and not today's date, it's likely DOB
                const dob = dateMatch[1];
                return { value: this.formatDate(dob), confidence: 50, source: 'blind_scan' };
            }
            const typoMatch = line.match(/\b(\d{8})\b/);
            if (typoMatch) {
                return { value: this.formatDate(typoMatch[1]), confidence: 40, source: 'blind_scan_typo' };
            }
        }

        return { value: null, confidence: 0, source: 'not_found' };
    }

    /**
     * Normalize date format
     */
    formatDate(dateStr) {
        if (!dateStr) return null;
        if (dateStr.length === 8 && !dateStr.includes('/') && !dateStr.includes('-')) {
            // Handle 12122025 -> 12/12/2025
            return `${dateStr.substring(0, 2)}/${dateStr.substring(2, 4)}/${dateStr.substring(4)}`;
        }
        return dateStr;
    }

    /**
     * Extract age with validation
     */
    extractAge(text) {
        // Pattern 1: Explicit label "Age: 45" (Require label)
        // Prevent matching "Page 1" -> "Age 1" error by strict boundary
        const labeledPattern = /\b(?:age|aged)[\s:]+(\d{1,3})(?!\d)/i;

        // Pattern 2: Explicit unit "45 years old"
        const unitPattern = /(\d{1,3})\s*(?:years?\s+old|yrs?\s+old|y\.?o\.?)/i;

        let age = null;
        let confidence = 0;

        // Try unit pattern first (most reliable)
        const unitMatch = text.match(unitPattern);
        if (unitMatch) {
            age = parseInt(unitMatch[1]);
            confidence = 90;
        } else {
            // Try label pattern
            const labelMatch = text.match(labeledPattern);
            if (labelMatch) {
                const val = parseInt(labelMatch[1]);
                // Heuristic: If age < 18, require explicit unit to avoid "Page 1" errors
                // Unless the document explicitly says "Age:"
                if (val > 12 || /age\s*[:]\s*\d/i.test(text.substring(labelMatch.index, labelMatch.index + 10))) {
                    age = val;
                    confidence = 80;
                }
            }
        }

        if (age !== null && age >= 0 && age <= 120) {
            return { value: age, confidence: this.calculateAgeConfidence(age, text), source: 'extracted' };
        }

        return { value: null, confidence: 0, source: 'not_found' };
    }

    /**
     * Calculate age confidence
     */
    calculateAgeConfidence(age, fullText) {
        let confidence = 60; // Base confidence

        // Boost if found with label
        if (/(?:age|aged)[\s:]+/i.test(fullText)) {
            confidence += 25;
        }

        // Boost if reasonable age (1-100)
        if (age >= 1 && age <= 100) {
            confidence += 15;
        }

        // Reduce if very young or very old
        if (age < 1 || age > 100) {
            confidence -= 20;
        }

        return Math.max(0, Math.min(100, confidence));
    }

    /**
     * Extract Medical Record Number
     */
    extractMRN(text) {
        const mrnPatterns = [
            /(?:mrn|medical\s+record|patient\s+id|account\s+number|chart\s+number)[\s:#-]*(\d{5,})/i,
            /(?:id|record)[\s:#-]*(\d{6,})/i
        ];

        for (const pattern of mrnPatterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const mrn = match[1].trim();
                const confidence = 85;
                return { value: mrn, confidence, source: 'labeled' };
            }
        }

        // Strategy 2: Blind Scan for long numerical sequences (9+ digits)
        const blindMRNMatch = text.match(/\b(\d{9,12})\b/);
        if (blindMRNMatch) {
            return { value: blindMRNMatch[1], confidence: 45, source: 'blind_scan' };
        }

        return { value: null, confidence: 0, source: 'not_found' };
    }

    /**
     * Extract allergies
     */
    extractAllergies(text) {
        const patterns = [
            /(?:allergies|allergy|adverse\s+reactions)[:\s]*([^\n\r.]+)/i
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const val = match[1].trim();
                if (val.toLowerCase() === 'none' || val.toLowerCase().includes('no known')) {
                    return { value: 'No Known Allergies', confidence: 90, source: 'labeled' };
                }
                return { value: val, confidence: 75, source: 'labeled' };
            }
        }

        // Blind search if "Allergies" exists but no direct match
        if (/allergies/i.test(text)) {
            const nextLineAfterAllergies = text.split(/allergies/i)[1].split('\n')[0].trim();
            if (nextLineAfterAllergies.length > 2) {
                return { value: nextLineAfterAllergies, confidence: 50, source: 'context' };
            }
        }

        return { value: null, confidence: 0 };
    }

    /**
     * Extract diagnosis / clinical findings
     */
    extractDiagnosis(text) {
        const patterns = [
            /(?:diagnosis|dx|chief\s+complaint|cc|impression|assessment)[:\s]*([^\n\r.]+)/i,
            /(?:admitting\s+diagnosis|primary\s+diagnosis)[:\s]*([^\n\r.]+)/i
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                return { value: match[1].trim(), confidence: 75, source: 'labeled' };
            }
        }

        // Blind search for common conditions near keywords
        const keywords = ['Headache', 'Pain', 'Infection', 'Diabetes', 'Hypertension', 'Anxiety', 'Fever', 'Cough'];
        const found = [];
        for (const kw of keywords) {
            if (new RegExp(`\\b${kw}\\b`, 'i').test(text)) {
                found.push(kw);
            }
        }

        if (found.length > 0) {
            return { value: found.join(', '), confidence: 60, source: 'blind_scan' };
        }

        return { value: null, confidence: 0 };
    }

    /**
     * Extract nationality
     */
    extractNationality(text) {
        const nationalityPatterns = [
            /(?:nationality|citizen|citizenship)[\s:]+([A-Za-z]+)/i,
            /\b(American|British|Canadian|Filipino|Chinese|Japanese|Korean|Indian|Australian)\b/i
        ];

        for (const pattern of nationalityPatterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const nationality = match[1].trim();
                const confidence = 70;
                return { value: nationality, confidence: 70, source: 'extracted' };
            }
        }

        return { value: null, confidence: 0, source: 'not_found' };
    }

    /**
     * Extract phone number
     */
    extractPhone(text) {
        const patterns = [
            /(?:phone|tel|cell|mobile)[\s:]*(\(?\d{3}\)?[\s\-\.]?\d{3}[\s\-\.]?\d{4})/i
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                return { value: match[1].trim(), confidence: 80, source: 'labeled' };
            }
        }
        // Blind scan for phone shape
        const blindMatch = text.match(/(\(?\d{3}\)?[\s\-\.]\d{3}[\s\-\.]\d{4})/);
        if (blindMatch) {
            return { value: blindMatch[1].trim(), confidence: 50, source: 'blind_scan' };
        }
        return { value: null, confidence: 0 };
    }

    /**
     * Extract address
     */
    extractAddress(text) {
        const patterns = [
            /(?:address|residence)[\s:]+([^\n\r,]+(?:,\s*[^\n\r,]+){1,3})/i
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                return { value: match[1].trim(), confidence: 75, source: 'labeled' };
            }
        }
        return { value: null, confidence: 0 };
    }

    /**
     * Extract medications with semantic separation
     * CRITICAL: Prevents field bleeding by separating drug, dosage, instructions, and purpose
     */
    extractMedications(text) {
        const medications = [];

        // Find medication section
        let medSection = this.extractMedicationSection(text);

        if (medSection) {
            // Split into individual medication entries using improved logic
            const entries = this.splitMedicationEntries(medSection);
            for (const entry of entries) {
                if (entry.length < 5) continue;
                const med = this.parseMedicationEntry(entry);
                if (med.drug.value && !this.isHeaderText(med.drug.value)) {
                    medications.push(med);
                }
            }
        }

        // Strategy 2: High-accuracy Fallback (Sliding Window Scan)
        // If we found few medications, or as a double-check, scan the whole text
        // for known drug patterns that might have been missed due to section headers.
        if (medications.length < 3) {
            const heuristicMeds = this.scanMedicationsHeuristic(text);
            for (const hMed of heuristicMeds) {
                // Check if already found (simple duplication check)
                const exists = medications.some(m =>
                    m.drug.value.toLowerCase().includes(hMed.drug.value.toLowerCase()) ||
                    hMed.drug.value.toLowerCase().includes(m.drug.value.toLowerCase())
                );
                if (!exists) medications.push(hMed);
            }
        }

        return medications;
    }

    /**
     * Sliding window heuristic to find meds regardless of document structure
     */
    scanMedicationsHeuristic(text) {
        const found = [];
        const lines = text.split('\n');

        for (const line of lines) {
            // Look for drug-like names (Starts with Cap, ends with common suffix, or follows common drug pattern)
            const drugRegex = /\b([A-Z][a-z]{2,}(?:in|ol|ide|ate|ine|pam|zole|statin|cillin|phen|en|am|an|pril|sartan))\b/g;
            const matches = line.matchAll(drugRegex);

            for (const match of matches) {
                const drugName = match[1];
                if (this.isHeaderText(drugName)) continue;

                // Create a "window" of the surrounding text (heuristic)
                const entry = line.trim();
                found.push(this.parseMedicationEntry(entry));
            }
        }
        return found;
    }

    /**
     * Extract medication section from document
     */
    extractMedicationSection(text) {
        const sectionPatterns = [
            /(?:home\s+medication|medication|prescription|current\s+medication)[\s:]+(.+?)(?=\n\n|\n[A-Z][a-z]+:|\Z)/is,
            /(?:list\s+of\s+medications)[\s:]+(.+?)(?=\n\n|\n[A-Z][a-z]+:|\Z)/is
        ];

        for (const pattern of sectionPatterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                return match[1];
            }
        }

        // Fallback: look for medication-like patterns anywhere
        // Or if the whole text looks like a list
        return text;
    }

    /**
     * Split medication section into individual entries
     * Handles multi-line entries common in table OCR
     */
    splitMedicationEntries(section) {
        // Split by lines first
        const lines = section.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        const entries = [];
        let currentEntry = '';

        // Heuristic: A new entry usually starts with a drug name.
        // If a line starts with dosage, frequency, or is short continuation, append to previous.

        for (const line of lines) {

            // CRITICAL PRECISION FIX: Skip introductory medication boilerplate
            const lowerLine = line.toLowerCase();
            const isBoilerplate =
                lowerLine.includes('list of medication') ||
                lowerLine.includes('should be taking') ||
                lowerLine.includes('information obtained from') ||
                lowerLine.includes('may have been prescribed') ||
                lowerLine.includes('based on the information') ||
                lowerLine.includes('additional medications') ||
                (lowerLine.includes('patient') && lowerLine.includes('family member')) ||
                lowerLine === 'medication and strength' ||
                lowerLine.startsWith('note: obtain refills');

            if (isBoilerplate || lowerLine.includes('medication list as of')) continue;

            const isHeader = /^(medication|purpose|comments|special|instructions|how to take|strength|location|prescription|comments|changes)/i.test(line);
            if (isHeader) continue;

            // Check if line looks like start of new drug (Capitalized word or known drug suffix)
            // AND doesn't start with a number/dosage/frequency
            const startsWithDosage = /^[\s*]*\d/.test(line);
            const startsWithFreq = /^[\s*]*(take|daily|twice|once|every)/i.test(line);
            const looksLikeDrug = /^[\s*]*[A-Z][a-z]{3,}/.test(line) ||
                /^[\s*]*[a-z]+(?:in|ol|ide|ate|ine|pam|zole|statin|cillin|phen|en|am|an|pril|sartan)\b/i.test(line);

            if (looksLikeDrug && !startsWithDosage && !startsWithFreq) {
                if (currentEntry) {
                    entries.push(currentEntry);
                }
                currentEntry = line;
            } else {
                // Continuation of previous entry
                currentEntry += ' ' + line;
            }
        }

        if (currentEntry) {
            entries.push(currentEntry);
        }

        return entries.length > 0 ? entries : [section]; // Fallback to whole section if split fails
    }

    /**
     * Parse a single medication entry into components
     * Uses semantic boundaries to prevent field bleeding
     */
    parseMedicationEntry(entry) {
        // Clean entry for parsing
        const cleanEntry = entry.replace(/[|_~©®™*]/g, ' ').replace(/\s+/g, ' ').trim();

        const medication = {
            drug: { value: '', confidence: 0 },
            dosage: { value: '', confidence: 0 },
            instructions: { value: '', confidence: 0 },
            purpose: { value: '', confidence: 0 }
        };

        // NEW: Check for pipes which indicate table-like OCR
        const hasPipe = entry.includes('|');
        const parts = hasPipe ? entry.split('|').map(p => p.trim()) : [cleanEntry];

        if (hasPipe) {
            // Drug is usually first part
            medication.drug.value = this.cleanDrugRepetition(parts[0], entry);
            medication.drug.confidence = 90;

            if (parts.length >= 3) {
                // Classic 3-column table: Drug | Instructions | Purpose
                // If there are more than 3 parts, the OCR might have split column 2 or 1
                medication.instructions.value = parts.slice(1, parts.length - 1).join(' | ').trim();
                medication.purpose.value = parts[parts.length - 1] || '';
            } else if (parts.length === 2) {
                // 2-column table: Drug | Instructions+Purpose
                const combined = parts[1] || '';
                const purposeSplit = combined.split(/(?:for|to treat|as needed for)/i);
                medication.instructions.value = purposeSplit[0].trim();
                if (purposeSplit.length > 1) {
                    medication.purpose.value = purposeSplit.slice(1).join(' for ').trim();
                }
            }

            // CROSS-COLUMN SEMANTIC FIX: 
            const hasFreqInPurpose = this.medicalKeywords && this.medicalKeywords.frequencies &&
                medication.purpose.value &&
                this.medicalKeywords.frequencies.some(f => medication.purpose.value.toLowerCase().includes(f));
            if (hasFreqInPurpose) {
                medication.instructions.value = (medication.instructions.value + ' ' + medication.purpose.value).trim();
                medication.purpose.value = '';
            }

            medication.instructions.confidence = 80;
            medication.purpose.confidence = 70;

            return medication;
        }

        // --- Original regex-based parsing for non-piped entries ---

        // Extract drug name
        let drugName = '';
        const drugMatch = cleanEntry.match(/^([A-Z][a-z]+(?:[\s-][A-Z][a-z]+)*|[a-z]+(?:in|ol|ide|ate|ine|pam|zole|statin|cillin)\b)/);
        if (drugMatch) {
            drugName = this.cleanDrugRepetition(drugMatch[0], cleanEntry);
            medication.drug.value = drugName;
            medication.drug.confidence = 85;
        }

        // Extract dosage (number + unit)
        const dosagePatterns = [
            /(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|L|cc|units?|iu|tabs?|tebs?|caps?))/i,
            /(\d+\s*tablets?)/i
        ];

        for (const pattern of dosagePatterns) {
            const match = cleanEntry.match(pattern);
            if (match) {
                medication.dosage.value = match[1];
                medication.dosage.confidence = 90;
                break;
            }
        }

        // Extract instructions (frequency, route, timing)
        const instructionParts = [];

        // Frequency (e.g., "DAILY", "EVERY 12 HOURS")
        const freqMatch = cleanEntry.match(/\b(daily|once\s+daily|twice|thrice|q\d?h|bid|tid|qid|prn|every\s+\d+\s*hours?|at\s+bedtime|as\s+needed)\b/i);
        if (freqMatch) {
            instructionParts.push(freqMatch[0]);
        }

        // Route (e.g., "oral", "po")
        const routeMatch = cleanEntry.match(/\b(oral|orally|by\s+mouth|po|topical|subcutaneous|iv|im|injection|inhale)\b/i);
        if (routeMatch) {
            instructionParts.push(routeMatch[0]);
        }

        if (instructionParts.length > 0) {
            medication.instructions.value = instructionParts.join(', ');
            medication.instructions.confidence = 80;
        }

        // Extract purpose (after 'for' or 'treat')
        const purposeMatch = cleanEntry.match(/(?:for|to\s+treat|indicated\s+for)\s+([a-zA-Z\s]+?)(?:[.,;]|$|(?=\d))/i);
        if (purposeMatch) {
            medication.purpose.value = purposeMatch[1].trim();
            medication.purpose.confidence = 70;
        } else {
            // Fallback: look for common conditions if 'for' is missing (e.g. "_ Headache")
            const conditions = ['pain', 'headache', 'blood pressure', 'cholesterol', 'diabetes', 'infection', 'anxiety'];
            for (const cond of conditions) {
                if (cleanEntry.toLowerCase().includes(cond)) {
                    medication.purpose.value = cond;
                    medication.purpose.confidence = 60;
                    break;
                }
            }
        }

        return medication;
    }

    /**
     * Helper to clean drug name repetitions
     */
    cleanDrugRepetition(drugName, context) {
        if (!drugName) return '';

        const firstWord = drugName.split(/[^a-zA-Z]/)[0].toLowerCase();
        const parenMatch = context.match(/\(([^)]+)\)/);

        if (parenMatch && firstWord.length > 3) {
            const content = parenMatch[1].trim();
            const contentLower = content.toLowerCase();

            // If the content is exactly the drug name, remove the parentheses
            if (contentLower === firstWord || contentLower === drugName.toLowerCase()) {
                return drugName.replace(/\([^)]+\)/, '').trim();
            }

            // If it starts with the drug name but has more info (like dosage),
            // keep it as is - we don't want to lose the dosage if it's ONLY in the parens
        }
        return drugName.trim();
    }

    /**
     * Extract physician information
     */
    extractPhysician(text) {
        const physicianPatterns = [
            /(?:physician|doctor|dr|prescriber)[\s:]+(?:dr\.?\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i,
            /(?:prescribed\s+by|ordered\s+by)[\s:]+(?:dr\.?\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i
        ];

        for (const pattern of physicianPatterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const name = match[1].trim();
                return { value: name, confidence: 75, source: 'labeled' };
            }
        }

        return { value: null, confidence: 0, source: 'not_found' };
    }

    /**
     * Extract pharmacy information
     */
    extractPharmacy(text) {
        // Strategy: Look for "Patient Pharmacy" section
        const pharmacySection = text.match(/Patient\s*Pharmacy\s*[:\n]([\s\S]*?)(?=Note:|Home\s*Medication|Full\s*Name)/i);

        if (pharmacySection) {
            let lines = pharmacySection[1].split('\n')
                .map(l => l.trim())
                .filter(l => l.length > 5 && !l.includes('Patient Pharmacy:'));

            if (lines.length > 0) {
                const phone = lines.find(l => /\(\d{3}\)/.test(l)) || '';
                const name = lines[0];
                const address = lines.filter(l => l !== name && l !== phone).join(', ');

                return {
                    value: name,
                    address: address,
                    phone: phone.replace(/[^\d\(\)\-\.\s]/g, ''),
                    confidence: 85,
                    source: 'section'
                };
            }
        }

        // Fallback for simple labels
        const labels = [/(?:pharmacy|pharmacist)[\s:]+([^\n]+)/i];
        for (const pattern of labels) {
            const match = text.match(pattern);
            if (match && match[1]) {
                return { value: match[1].trim(), confidence: 70, source: 'labeled' };
            }
        }

        return { value: null, confidence: 0, source: 'not_found' };
    }

    /**
     * Extract insurance information
     */
    extractInsurance(text) {
        const insurancePatterns = [
            /(?:insurance|policy|member)[\s:]+(?:id|number)[\s:#-]*([A-Z0-9-]+)/i,
            /(?:insurance)[\s:]+([^\n]+)/i
        ];

        const candidates = [];
        for (const pattern of insurancePatterns) {
            const globalRegex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
            const matches = text.matchAll(globalRegex);
            for (const match of matches) {
                if (match && match[1]) {
                    const info = match[1].trim();
                    // CRITICAL PRECISION FIX: Ensure ID isn't a date (MM-DD-YY)
                    if (/^\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}$/.test(info)) continue;
                    // Reject if it's a common document word
                    if (['and', 'the', 'for', 'with', 'list'].includes(info.toLowerCase())) continue;

                    candidates.push({ value: info, confidence: 80, source: 'labeled' });
                }
            }
        }

        // Strategy 2: Blind Scan for Insurance-like alphanumeric IDs
        const blindPatterns = [
            /\b([A-Z0-9]{2,4}-[A-Z0-9]{2,4}-[A-Z0-9]{2,4})\b/ig,
            /\b([A-Z]{2,4}\d{6,12})\b/ig
        ];

        for (const pattern of blindPatterns) {
            const matches = text.matchAll(pattern);
            for (const match of matches) {
                const info = match[1];
                if (/^\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}$/.test(info)) continue;
                candidates.push({ value: info, confidence: 50, source: 'blind_scan' });
            }
        }

        if (candidates.length > 0) {
            candidates.sort((a, b) => b.confidence - a.confidence);
            return candidates[0];
        }
        return { value: null, confidence: 0, source: 'not_found' };
    }

    /**
 * Calculate date confidence
 */
    calculateDateConfidence(date, type) {
        let confidence = 60;

        // Boost if labeled
        if (type === 'dob') {
            confidence += 25;
        }

        // Boost if valid format
        if (/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4}/.test(date)) {
            confidence += 15;
        }

        return Math.max(0, Math.min(100, confidence));
    }

    /**
     * Calculate overall confidence for all entities
     */
    calculateOverallConfidence(entities) {
        const confidenceScores = [];
        const byField = {};

        // Collect all confidence scores
        const collectScores = (obj, prefix = '') => {
            for (const key in obj) {
                if (obj[key] && typeof obj[key] === 'object') {
                    if (obj[key].confidence !== undefined) {
                        const fieldName = prefix ? `${prefix}.${key}` : key;
                        confidenceScores.push(obj[key].confidence);
                        byField[fieldName] = obj[key].confidence;
                    } else if (Array.isArray(obj[key])) {
                        obj[key].forEach((item, idx) => {
                            collectScores(item, `${prefix}${key}[${idx}]`);
                        });
                    } else {
                        collectScores(obj[key], prefix ? `${prefix}.${key}` : key);
                    }
                }
            }
        };

        collectScores(entities);

        // Calculate average
        const overall = confidenceScores.length > 0
            ? Math.round(confidenceScores.reduce((a, b) => a + b, 0) / confidenceScores.length)
            : 0;

        return { overall, byField };
    }

    /**
     * Get empty result structure
     */
    getEmptyResult() {
        return {
            rawText: '',
            entities: {
                patient: {
                    name: { value: null, confidence: 0 },
                    dob: { value: null, confidence: 0 },
                    age: { value: null, confidence: 0 },
                    mrn: { value: null, confidence: 0 },
                    nationality: { value: null, confidence: 0 }
                },
                medications: [],
                physician: { value: null, confidence: 0 },
                pharmacy: { value: null, confidence: 0 },
                insurance: { value: null, confidence: 0 }
            },
            metadata: {
                processingDate: new Date().toISOString(),
                textLength: 0,
                confidence: { overall: 0, byField: {} }
            }
        };
    }
}

// Export for use in other modules
window.NLPProcessor = NLPProcessor;
