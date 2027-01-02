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
    { id: "pdf-to-word", name: "PDF to Word", category: "documents", icon: "file-text", status: "available", script: "js/tools/documents.js", description: "Extract PDF text into a Word file" },
    { id: "word-to-pdf", name: "Document Converter", category: "documents", icon: "file-text", status: "available", script: "js/tools/converter.js", description: "Convert Word and text files to PDF, TXT or HTML" },
    { id: "merge-pdf", name: "Merge PDF", category: "documents", icon: "files", status: "available", script: "js/tools/more.js", description: "Combine multiple PDF files" },
    { id: "compress-pdf", name: "Compress PDF", category: "documents", icon: "file-archive", status: "available", script: "js/tools/documents.js", description: "Reduce the size of scanned PDFs" },
    { id: "image-resize", name: "Image Resize", category: "images", icon: "image", status: "available", script: "js/tools/image.js", description: "Resize images to your desired dimensions" },
    { id: "image-compressor", name: "Image Compressor", category: "images", icon: "images", status: "available", script: "js/tools/image.js", description: "Reduce image file size" },
    { id: "jpg-to-png", name: "Image Converter", category: "images", icon: "image", status: "available", script: "js/tools/converter.js", description: "Convert JPG, PNG, WebP, BMP and PDF" },
    { id: "video-to-mp3", name: "Video Converter", category: "audio", icon: "clapperboard", status: "available", script: "js/tools/converter.js", description: "Extract MP3 or WAV audio from video" },
    { id: "audio-converter", name: "Audio Converter", category: "audio", icon: "music", status: "available", script: "js/tools/converter.js", description: "Convert audio to MP3 or WAV" },
    { id: "base64", name: "Text Encoder & Decoder", category: "developer", icon: "code", status: "available", script: "js/tools/base64.js", description: "Encode and decode text with Base64" },
    { id: "json-formatter", name: "JSON Formatter", category: "developer", icon: "braces", status: "available", script: "js/tools/json-formatter.js", description: "Format and validate JSON" },
    { id: "xml-formatter", name: "XML Formatter", category: "developer", icon: "code-xml", status: "available", script: "js/tools/more.js", description: "Format XML documents" },
    { id: "uuid-generator", name: "UUID Generator", category: "developer", icon: "fingerprint", status: "available", script: "js/tools/uuid.js", description: "Generate unique identifiers" },
    { id: "ai-text-summarizer", name: "Text Summarizer", category: "ai", icon: "brain-circuit", status: "available", script: "js/tools/documents.js", description: "Pick the key sentences from long text" },
    { id: "hash-generator", name: "Hash Generator", category: "security", icon: "shield-check", status: "available", script: "js/tools/more.js", description: "Generate text hashes" },
    { id: "password-generator", name: "Password Generator", category: "security", icon: "lock", status: "available", script: "js/tools/password-generator.js", description: "Generate strong passwords" },
    { id: "csv-viewer", name: "CSV Viewer", category: "data", icon: "table", status: "available", script: "js/tools/more.js", description: "View and inspect CSV data" },
    { id: "scientific-calculator", name: "Scientific Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/scientific.js", description: "Perform scientific calculations" },
    { id: "qr-code-generator", name: "QR Code Generator", category: "everyday", icon: "qr-code", status: "available", script: "js/tools/qr-code.js", description: "Create QR codes" },
    { id: "word-counter", name: "Word Counter", category: "more", icon: "type", status: "available", script: "js/tools/word-counter.js", description: "Count words and characters" },
    { id: "url-encoder", name: "URL Encoder & Decoder", category: "internet", icon: "link", status: "available", script: "js/tools/url.js", description: "Encode text for use in URLs" },
    { id: "color-picker", name: "Color Picker", category: "color", icon: "pipette", status: "available", script: "js/tools/color-picker.js", description: "Pick colors and copy their codes" },
    { id: "invoice-maker", name: "Invoice Maker", category: "business", icon: "receipt", status: "available", script: "js/tools/more.js", description: "Create simple invoices" },
    { id: "grade-calculator", name: "Grade Calculator", category: "education", icon: "graduation-cap", status: "available", script: "js/tools/more.js", description: "Calculate grades from scores" },
    { id: "distance-calculator", name: "Distance Calculator", category: "maps", icon: "map-pin", status: "available", script: "js/tools/more.js", description: "Measure distance between places" },
    { id: "case-converter", name: "Case Converter", category: "more", icon: "case-sensitive", status: "available", script: "js/tools/case-converter.js", description: "Change text to upper, lower or title case" },
    { id: "unit-converter", name: "Unit Converter", category: "everyday", icon: "ruler", status: "available", script: "js/tools/unit.js", description: "Convert between units" },
    { id: "sip-calculator", name: "SIP Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "Monthly investment returns" },
    { id: "swp-calculator", name: "SWP Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "Systematic withdrawal plan" },
    { id: "lumpsum-calculator", name: "Lumpsum Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "One-time investment returns" },
    { id: "fd-calculator", name: "FD Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "Fixed deposit maturity" },
    { id: "rd-calculator", name: "RD Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "Recurring deposit maturity" },
    { id: "emi-calculator", name: "EMI Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "Loan monthly instalment" },
    { id: "ppf-calculator", name: "PPF Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "Public Provident Fund maturity" },
    { id: "cagr-calculator", name: "CAGR Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "Yearly growth rate" },
    { id: "gst-calculator", name: "GST Calculator", category: "calculators", icon: "calculator", status: "available", script: "js/tools/finance.js", description: "Add GST to an amount" },
    { id: "split-pdf", name: "Split PDF", category: "documents", icon: "file-text", status: "available", script: "js/tools/pdf-tools.js", description: "Extract pages or split every page" },
    { id: "crop-pdf", name: "Crop PDF", category: "documents", icon: "file-text", status: "available", script: "js/tools/pdf-tools.js", description: "Trim the margins of every page" },
    { id: "rotate-pdf", name: "Rotate PDF", category: "documents", icon: "file-text", status: "available", script: "js/tools/pdf-tools.js", description: "Turn all pages of a PDF" },
    { id: "watermark-pdf", name: "Watermark PDF", category: "documents", icon: "file-text", status: "available", script: "js/tools/pdf-tools.js", description: "Add text across every page" },
    { id: "page-numbers-pdf", name: "Add Page Numbers", category: "documents", icon: "file-text", status: "available", script: "js/tools/pdf-tools.js", description: "Number the pages of a PDF" },
    { id: "pdf-to-jpg", name: "PDF to JPG", category: "documents", icon: "file-text", status: "available", script: "js/tools/pdf-tools.js", description: "Save PDF pages as images" },
    { id: "jpg-to-pdf", name: "JPG to PDF", category: "documents", icon: "file-text", status: "available", script: "js/tools/pdf-tools.js", description: "Combine images into one PDF" },
];

// related tools are grouped together; every "...-calculator" belongs to Calculators
const fzGroup = tool => tool.id.endsWith("-calculator") ? "calculators" : tool.category;

// short words people type, and what they mean
const FZ_ALIASES = { img: "image", imgs: "image", pic: "image", photo: "image", picture: "image", doc: "document", docs: "document",
    vid: "video", aud: "audio", song: "audio", music: "audio", calc: "calculator", pwd: "password", pass: "password", loan: "emi",
    interest: "calculator", tax: "gst", color: "color", colour: "color", num: "number", convert: "converter", ai: "summarizer" };
function fzSearch(query) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean).map(w => FZ_ALIASES[w] || w);
    if (!words.length) return [];
    const scored = FZ_TOOLS.map(t => {
        const name = t.name.toLowerCase();
        const all = [name, t.description, t.id, (FZ_CATEGORIES.find(c => c.id === fzGroup(t)) || {}).name].join(" ").toLowerCase();
        const hit = words.every(w => w.length < 3 ? all.split(/\W+/).some(x => x.startsWith(w)) : all.includes(w));
        return [t, hit ? (words.every(w => name.includes(w)) ? 2 : 1) : 0];
    });
    return scored.filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}

/* format pair, merge and split tools, all run by js/tools/convert.js */
(function () {
    const add = (id, name, category, description) => {
        if (!FZ_TOOLS.some(t => t.id === id)) FZ_TOOLS.push({ id, name, category, icon: "file", status: "available", script: "js/tools/convert.js", description });
    };
    const pairs = (from, to, category) => from.forEach(a => to.forEach(b => {
        if (a !== b) add(`${a}-to-${b}`, `${a.toUpperCase()} to ${b.toUpperCase()}`, category, `Convert ${a.toUpperCase()} files to ${b.toUpperCase()}`);
    }));
    pairs(["jpg", "png", "webp", "gif", "bmp", "svg"], ["jpg", "png", "webp", "bmp", "ico", "pdf"], "images");
    pairs(["mp3", "wav", "m4a", "ogg", "flac", "aac"], ["mp3", "wav"], "audio");
    pairs(["mp4", "webm", "mov"], ["mp3", "wav"], "audio");
    pairs(["xlsx", "ods", "csv", "tsv", "json"], ["xlsx", "ods", "csv", "tsv", "json", "html", "pdf"], "data");
    pairs(["docx"], ["pdf", "txt", "html"], "documents");
    pairs(["txt", "md", "html"], ["pdf", "txt", "html", "docx"], "documents");
    pairs(["pdf"], ["txt", "html", "png"], "documents");
    pairs(["pptx"], ["txt", "html", "docx"], "documents");
    [["merge-images", "Merge Images", "images"], ["split-image", "Split Image", "images"], ["merge-text", "Merge Text Files", "documents"], ["split-text", "Split Text File", "documents"],
     ["merge-csv", "Merge CSV", "data"], ["split-csv", "Split CSV", "data"], ["merge-excel", "Merge Excel", "data"], ["split-excel", "Split Excel Sheets", "data"]]
        .forEach(([id, name, category]) => add(id, name, category, name + " in your browser"));
})();

// show everything in A to Z order
FZ_TOOLS.sort((a, b) => a.name.localeCompare(b.name));
FZ_CATEGORIES.sort((a, b) => (a.id === "more") - (b.id === "more") || a.name.localeCompare(b.name));

/* one Format Converter in the lists; the single format pages stay reachable by search */
FZ_TOOLS.forEach(t => {
    if (t.script.endsWith("/convert.js") && t.id.includes("-to-") || ["word-to-pdf"].includes(t.id)) t.hidden = true;
});
FZ_TOOLS.unshift(
    { id: "format-converter", name: "Format Converter", category: "documents", icon: "file", status: "available", script: "js/tools/format-converter.js", description: "Convert any supported document, image, sheet, audio or video format" },
    { id: "zip-files", name: "ZIP Creator", category: "documents", icon: "file", status: "available", script: "js/tools/zip.js", description: "Put files and folders into a zip archive" });

FZ_TOOLS.push({ id: "office-converter", name: "Office Converter", category: "documents", icon: "file", status: "available", script: "js/tools/office.js", description: "Convert DOC, XLS, PPT and other Office files (needs the local server)" });
FZ_TOOLS.sort((a, b) => a.name.localeCompare(b.name));

[["edit-pdf", "Edit PDF", "documents", "Add text or cover parts of a PDF"], ["pdf-forms", "PDF Forms", "documents", "Fill in PDF forms"],
 ["ocr", "Scanned Text Reader (OCR)", "documents", "Get text from photos and scanned PDFs"], ["ai-assistant", "AI Assistant", "ai", "Summarize, rewrite and translate with AI (needs the local server)"]]
    .forEach(([id, name, category, description]) => FZ_TOOLS.push({ id, name, category, icon: "file", status: "available", script: "js/tools/extra.js", description }));
FZ_TOOLS.sort((a, b) => a.name.localeCompare(b.name));

// on hold: paid features stay out of the menus until you decide to use them
FZ_TOOLS.find(t => t.id === "ai-assistant").hidden = true;
