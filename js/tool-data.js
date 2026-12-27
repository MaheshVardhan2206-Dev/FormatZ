/* =========================================
   FORMATZ - CENTRAL TOOL DIRECTORY
   Add or edit tools only in this file.
   Never change an "id" after publishing: links use it.
   status: "coming-soon" or "available"
========================================= */

const FZ_CATEGORIES = [
    { id: "documents", name: "PDF & Documents", icon: "file-text", description: "PDF, Word, Excel and more" },
    { id: "images", name: "Images & Design", icon: "image", description: "Image editing and conversion" },
    { id: "audio", name: "Audio & Video", icon: "clapperboard", description: "Audio and video utilities" },
    { id: "developer", name: "Developer Tools", icon: "code", description: "Tools for developers" },
    { id: "ai", name: "AI Tools", icon: "sparkles", description: "AI-powered utilities" },
    { id: "security", name: "Security & Privacy", icon: "shield-check", description: "Privacy and security utilities" },
    { id: "data", name: "Data & Analytics", icon: "table", description: "Data processing tools" },
    { id: "calculators", name: "Calculators", icon: "calculator", description: "Mathematical and financial tools" },
    { id: "internet", name: "Internet & Web", icon: "globe", description: "URL, SEO, domain tools" },
    { id: "color", name: "Color & Design", icon: "palette", description: "Colors, palettes, gradients" },
    { id: "business", name: "Business & Office", icon: "briefcase", description: "Invoices and resumes" },
    { id: "education", name: "Education", icon: "graduation-cap", description: "Math, grammar, learning" },
    { id: "everyday", name: "Everyday Utilities", icon: "wrench", description: "Useful everyday tools" },
    { id: "maps", name: "Maps & Location", icon: "map-pin", description: "Coordinates and distance" },
    { id: "more", name: "More Tools", icon: "ellipsis", description: "Additional utilities" },
];

const FZ_TOOLS = [
    { id: "pdf-to-word", name: "PDF to Word", category: "documents", icon: "file-text", status: "coming-soon", description: "Convert PDF files into Word documents" },
    { id: "word-to-pdf", name: "Word to PDF", category: "documents", icon: "file-text", status: "coming-soon", description: "Convert Word documents into PDF" },
    { id: "merge-pdf", name: "Merge PDF", category: "documents", icon: "files", status: "available", script: "js/tools/more.js", description: "Combine multiple PDF files" },
    { id: "compress-pdf", name: "Compress PDF", category: "documents", icon: "file-archive", status: "coming-soon", description: "Reduce PDF file size" },
    { id: "image-resize", name: "Image Resize", category: "images", icon: "image", status: "available", script: "js/tools/image.js", description: "Resize images to your desired dimensions" },
    { id: "image-compressor", name: "Image Compressor", category: "images", icon: "images", status: "available", script: "js/tools/image.js", description: "Reduce image file size" },
    { id: "jpg-to-png", name: "JPG to PNG", category: "images", icon: "image", status: "available", script: "js/tools/image.js", description: "Convert JPG images into PNG" },
    { id: "video-to-mp3", name: "Video to MP3", category: "audio", icon: "clapperboard", status: "coming-soon", description: "Extract audio from video" },
    { id: "audio-converter", name: "Audio Converter", category: "audio", icon: "music", status: "available", script: "js/tools/more.js", description: "Convert audio files to WAV" },
    { id: "base64", name: "Text Encoder & Decoder", category: "developer", icon: "code", status: "available", script: "js/tools/base64.js", description: "Encode and decode text with Base64" },
    { id: "json-formatter", name: "JSON Formatter", category: "developer", icon: "braces", status: "available", script: "js/tools/json-formatter.js", description: "Format and validate JSON" },
    { id: "xml-formatter", name: "XML Formatter", category: "developer", icon: "code-xml", status: "available", script: "js/tools/more.js", description: "Format XML documents" },
    { id: "uuid-generator", name: "UUID Generator", category: "developer", icon: "fingerprint", status: "available", script: "js/tools/uuid.js", description: "Generate unique identifiers" },
    { id: "ai-text-summarizer", name: "AI Text Summarizer", category: "ai", icon: "brain-circuit", status: "coming-soon", description: "Summarize long text using AI" },
    { id: "hash-generator", name: "Hash Generator", category: "security", icon: "shield-check", status: "available", script: "js/tools/more.js", description: "Generate text hashes" },
    { id: "password-generator", name: "Password Generator", category: "security", icon: "lock", status: "available", script: "js/tools/password-generator.js", description: "Generate strong passwords" },
    { id: "csv-viewer", name: "CSV Viewer", category: "data", icon: "table", status: "available", script: "js/tools/more.js", description: "View and inspect CSV data" },
    { id: "scientific-calculator", name: "Scientific Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/more.js", description: "Perform scientific calculations" },
    { id: "qr-code-generator", name: "QR Code Generator", category: "everyday", icon: "qr-code", status: "available", script: "js/tools/qr-code.js", description: "Create QR codes" },
    { id: "word-counter", name: "Word Counter", category: "everyday", icon: "type", status: "available", script: "js/tools/word-counter.js", description: "Count words and characters" },
    { id: "url-encoder", name: "URL Encoder & Decoder", category: "internet", icon: "link", status: "available", script: "js/tools/url.js", description: "Encode text for use in URLs" },
    { id: "color-picker", name: "Color Picker", category: "color", icon: "pipette", status: "available", script: "js/tools/more.js", description: "Pick colors and copy their codes" },
    { id: "invoice-maker", name: "Invoice Maker", category: "business", icon: "receipt", status: "available", script: "js/tools/more.js", description: "Create simple invoices" },
    { id: "grade-calculator", name: "Grade Calculator", category: "education", icon: "graduation-cap", status: "available", script: "js/tools/more.js", description: "Calculate grades from scores" },
    { id: "distance-calculator", name: "Distance Calculator", category: "maps", icon: "map-pin", status: "available", script: "js/tools/more.js", description: "Measure distance between places" },
    { id: "case-converter", name: "Case Converter", category: "more", icon: "case-sensitive", status: "available", script: "js/tools/case-converter.js", description: "Change text to upper, lower or title case" },
    { id: "unit-converter", name: "Unit Converter", category: "more", icon: "ruler", status: "available", script: "js/tools/unit.js", description: "Convert between units" },
];
