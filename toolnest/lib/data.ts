export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://toolnestpdf.vercel.app";
export const SITE_NAME = "ToolNest";
// Messages from the contact form open in the visitor's email app addressed to this email.
export const CONTACT_EMAIL = "hello@yourdomain.com";

// Update these links with your real social media pages.
export const social = [
  { name: "Facebook", url: "https://www.facebook.com/yourpage" },
  { name: "X", url: "https://x.com/yourhandle" },
  { name: "Instagram", url: "https://www.instagram.com/yourhandle" },
  { name: "LinkedIn", url: "https://www.linkedin.com/company/yourpage" },
  { name: "YouTube", url: "https://www.youtube.com/@yourchannel" },
];

export const groupColor: Record<string, string> = {
  "Organize PDF": "#E5583C", "Optimize PDF": "#7FAE3E", "Convert to PDF": "#DB9A00", "Convert from PDF": "#3F6FD0",
  "Edit PDF": "#9C5FB8", "PDF Security": "#3D6BB3", "PDF Intelligence": "#6D4AFF", "Optimize images": "#1FA6A0", "Edit images": "#E0568A",
  "Convert images": "#DB9A00", "Calculators & QR": "#5B4BD6",
};

export const cats = [["all", "All tools"], ["pdf", "PDF tools"], ["image", "Image tools"], ["calc", "Calculators & QR"], ["PDF Security", "PDF Security"], ["PDF Intelligence", "PDF Intelligence"]] as const;

export const catInfo = {
  pdf: { slug: "pdf-tools", label: "PDF tools", title: "Free Online PDF Tools", desc: "Merge, split, compress, convert, edit, sign and protect PDF files online for free. Fast, private and no signup." },
  image: { slug: "image-tools", label: "image tools", title: "Free Online Image Tools", desc: "Compress, resize, crop, convert, edit and upscale images online for free. Everything runs in your browser." },
  calc: { slug: "calculators", label: "calculators", title: "Free Online Calculators and QR Generator", desc: "EMI, SIP and GST calculators plus a QR code generator. Free, fast and no signup." },
} as const;

const T = (slug: string, cat: "pdf" | "image" | "calc", group: string, name: string, desc: string, icon: string, how: string, x: { color?: string; note?: string; isNew?: boolean } = {}) =>
  ({ slug, cat, group, name, desc, icon, how: how.split("|"), color: x.color, note: x.note, isNew: x.isNew });

const O = "Organize PDF", Z = "Optimize PDF", TO = "Convert to PDF", FROM = "Convert from PDF", E = "Edit PDF", S = "PDF Security", PI = "PDF Intelligence";
const IO = "Optimize images", IE = "Edit images", IC = "Convert images", C = "Calculators & QR";

export const tools = [
  T("merge-pdf", "pdf", O, "Merge PDF", "Combine multiple PDF files into one single document in the exact order you want in seconds.", "merge", "Select two or more PDF files.|Use the arrows to set the order.|Press Merge PDF and download the result.", { color: "#E5583C" }),
  T("split-pdf", "pdf", O, "Split PDF", "Separate one page or extract a custom page range into independent PDF files effortlessly.", "split", "Select a PDF file.|Choose a page range like 1-3,5, or split every page.|Download the new PDF files or a ZIP.", { color: "#F97316" }),
  T("remove-pages", "pdf", O, "Remove Pages", "Quickly delete unwanted, blank, or confidential pages from any PDF document in one click.", "trash", "Select a PDF file.|Enter the pages to remove, for example 2,4-5.|Download the cleaned PDF.", { color: "#EF4444" }),
  T("extract-pages", "pdf", O, "Extract Pages", "Pull selected pages out of a larger document into a clean, standalone PDF file.", "extract", "Select a PDF file.|Enter the pages to keep, for example 1-3,7.|Download the new PDF.", { color: "#EC4899" }),
  T("organize-pdf", "pdf", O, "Organize PDF", "Sort, reverse, or rearrange the page sequence of your PDF file with complete control.", "organize", "Select a PDF file.|Type the new order, for example 3,1,2, or choose Reverse.|Download the reordered PDF.", { color: "#8B5CF6" }),
  T("scan-to-pdf", "pdf", O, "Scan to PDF", "Capture paper documents, receipts, or notes with your camera and save them as a crisp PDF.", "scan", "Tap Select files and take photos of your pages.|Use the arrows to set the order.|Create and download your PDF.", { color: "#0EA5E9" }),
  T("compress-pdf", "pdf", Z, "Compress PDF", "Reduce PDF file size while keeping your pages sharp and readable for easy sharing.", "compress", "Select a PDF file.|Choose Recommended or Extreme compression.|Download the smaller PDF.", { color: "#16A34A", note: "Compression turns pages into images, so selectable text is lost. It works best for scanned documents." }),
  T("repair-pdf", "pdf", Z, "Repair PDF", "Recover damaged or corrupted PDF files and rebuild them into a clean, working document.", "repair", "Select the damaged PDF.|Press Repair PDF.|Download the rebuilt file.", { color: "#65A30D", note: "Severely damaged files may be rebuilt as page images." }),
  T("ocr-pdf", "pdf", Z, "OCR PDF", "Recognize text in scanned PDFs and photos in English or Hindi and save as editable text.", "ocr", "Select a scanned PDF or an image.|Choose the language.|Download the recognized text.", { color: "#0D9488", note: "The first run needs an internet connection to load language data. Accuracy depends on scan quality." }),
  T("jpg-to-pdf", "pdf", TO, "JPG to PDF", "Convert JPG, PNG, and WebP images into a polished PDF document in just a few seconds.", "image", "Select one or more images.|Use the arrows to set the order.|Choose the page size and create the PDF.", { color: "#EAB308" }),
  T("word-to-pdf", "pdf", TO, "Word to PDF", "Make Word (.docx) documents easy to read and share by converting them to clean PDFs.", "word-in", "Select a .docx file.|Press Convert to PDF.|Download your PDF.", { color: "#2563EB" }),
  T("powerpoint-to-pdf", "pdf", TO, "PowerPoint to PDF", "Turn PowerPoint (.pptx) slideshows into crisp, slide-by-slide PDF handouts instantly.", "ppt-in", "Select a .pptx file.|Press Convert to PDF.|Download your PDF.", { color: "#EA580C" }),
  T("excel-to-pdf", "pdf", TO, "Excel to PDF", "Convert Excel spreadsheets (.xlsx, .xls, .csv) into clean, bordered PDF tables.", "excel-in", "Select an .xlsx, .xls or .csv file.|Press Convert to PDF.|Download your PDF.", { color: "#15803D" }),
  T("html-to-pdf", "pdf", TO, "HTML to PDF", "Transform HTML web pages and rich markup files into clean, print-ready PDF documents.", "html", "Select an .html file.|Press Convert to PDF.|Download your PDF.", { color: "#D97706" }),
  T("pdf-to-jpg", "pdf", FROM, "PDF to JPG", "Turn every PDF page into high-quality JPG images or download all pages as a ZIP.", "image-out", "Select a PDF file.|Choose the image quality.|Download the pages as images or as a ZIP.", { color: "#F59E0B" }),
  T("pdf-to-word", "pdf", FROM, "PDF to Word", "Convert PDF files into editable Word (.docx) documents with tables and layout intact.", "word-out", "Select a PDF file.|Press Convert to Word.|Download your DOCX file.", { color: "#1D4ED8" }),
  T("pdf-to-powerpoint", "pdf", FROM, "PDF to PowerPoint", "Transform your PDF pages into widescreen PowerPoint (.pptx) presentation slides.", "ppt-out", "Select a PDF file.|Press Convert to PowerPoint.|Download your PPTX file.", { color: "#C2410C" }),
  T("pdf-to-excel", "pdf", FROM, "PDF to Excel", "Pull structured rows and columns from PDFs into an editable Excel (.xlsx) spreadsheet.", "excel-out", "Select a PDF file.|Press Convert to Excel.|Download your XLSX file.", { color: "#047857" }),
  T("ai-summarizer", "pdf", PI, "AI Summarizer", "Quickly generate concise summaries from articles and essays with clear key points in seconds.", "summarize", "Select a PDF file.|Choose summary length.|Download your concise summary.", { color: "#6D4AFF", isNew: true }),
  T("translate-pdf", "pdf", PI, "Translate PDF", "Easily translate PDF files powered by AI while keeping fonts, layout, and formatting intact.", "translate", "Select a PDF file.|Choose target language.|Download your translated PDF.", { color: "#7C3AED", isNew: true }),
  T("pdf-to-markdown", "pdf", PI, "PDF to Markdown", "Easily turn PDFs into clean Markdown files with headings, tables, and lists preserved.", "markdown", "Select a PDF file.|Press Convert to Markdown.|Download your .md file.", { color: "#5B21B6", isNew: true }),
  T("rotate-pdf", "pdf", E, "Rotate PDF", "Rotate single pages or your entire PDF document 90° clockwise, left, or 180° permanently.", "rotate", "Select a PDF file.|Pick the angle and which pages to rotate.|Download the rotated PDF.", { color: "#9333EA" }),
  T("page-numbers", "pdf", E, "Add Page Numbers", "Insert customizable page numbers onto your PDF with your preferred alignment and start.", "numbers", "Select a PDF file.|Choose where the numbers appear.|Download the numbered PDF.", { color: "#A855F7" }),
  T("watermark-pdf", "pdf", E, "Add Watermark", "Stamp custom diagonal text watermarks with adjustable font size and opacity over PDFs.", "stamp", "Select a PDF file.|Type the watermark text and set size and opacity.|Download the watermarked PDF.", { color: "#C026D3", note: "Use English letters and numbers for the watermark text." }),
  T("crop-pdf", "pdf", E, "Crop PDF", "Trim excess white margins across every page of your PDF by exact millimetre values.", "crop", "Select a PDF file.|Enter the margins to trim in millimetres.|Download the cropped PDF.", { color: "#7E22CE" }),
  T("edit-pdf", "pdf", E, "Edit PDF", "Add custom text notes, labels, or annotations anywhere on your PDF pages easily.", "edit", "Select a PDF file.|Type your text, choose the page and position.|Download the edited PDF.", { color: "#6B21A8", note: "Use English letters and numbers for the added text." }),
  T("flatten-pdf", "pdf", E, "PDF Forms", "Flatten fillable PDF form fields into static pages so entered values cannot be changed.", "forms", "Select a filled PDF form.|Press Flatten form.|Download the flattened PDF.", { color: "#86198F" }),
  T("unlock-pdf", "pdf", S, "Unlock PDF", "Remove password security from a PDF file you own so you can open and share it freely.", "unlock", "Select the locked PDF.|Enter its password.|Download the unlocked copy.", { color: "#2563EB", note: "You need the password. The unlocked copy is made of page images, so text is not selectable." }),
  T("protect-pdf", "pdf", S, "Protect PDF", "Encrypt and lock sensitive PDF documents with a password to prevent unauthorized access.", "lock", "Select a PDF file.|Choose a password.|Download the protected PDF.", { color: "#1E40AF", note: "Remember your password. It cannot be recovered." }),
  T("sign-pdf", "pdf", S, "Sign PDF", "Draw your electronic signature smoothly and place it onto any page of your PDF contract.", "sign", "Select a PDF file.|Draw your signature and choose where it goes.|Download the signed PDF.", { color: "#0284C7" }),
  T("redact-pdf", "pdf", S, "Redact PDF", "Permanently black out confidential words or sensitive details so they are truly removed.", "redact", "Select a PDF file.|Type the words to hide, separated by commas.|Download the redacted PDF.", { color: "#1E293B", note: "Pages become images so hidden words are truly removed. Whole text chunks that contain your word are covered." }),
  T("compare-pdf", "pdf", S, "Compare PDF", "Compare two PDF versions side-by-side and download a clear line-by-line difference report.", "compare", "Select two PDF files.|Press Compare PDFs.|Download the list of differences.", { color: "#0F766E" }),
  T("compress-image", "image", IO, "Compress Image", "Shrink JPG, PNG, and WebP file sizes significantly while keeping your photos crisp.", "compress-img", "Select one or more images.|Move the quality slider.|Download the compressed images.", { color: "#0D9488" }),
  T("resize-image", "image", IO, "Resize Image", "Change image width and height in exact pixels while preserving the original aspect ratio.", "resize", "Select one or more images.|Enter a width, a height or both. Leave one empty to keep the ratio.|Download the resized images.", { color: "#0891B2" }),
  T("upscale-image", "image", IO, "Upscale Image", "Enlarge low-resolution photos 2x, 3x, or 4x with smooth scaling directly in your browser.", "upscale", "Select one or more images.|Choose how much to enlarge.|Download the larger images.", { color: "#0284C7", note: "This enlarges with smooth scaling. It does not add new detail." }),
  T("crop-image", "image", IE, "Crop Image", "Center-crop photos to exact social media and print aspect ratios like 1:1, 4:3, and 16:9.", "crop-img", "Select one or more images.|Choose the aspect ratio.|Download the cropped images.", { color: "#E11D48" }),
  T("rotate-image", "image", IE, "Rotate and Flip", "Rotate pictures 90° left, 90° right, or 180°, or mirror them horizontally and vertically.", "rotate-img", "Select one or more images.|Choose a rotation or flip.|Download the result.", { color: "#DB2777" }),
  T("photo-editor", "image", IE, "Photo Editor", "Adjust brightness, contrast, and saturation or apply Black & White and Sepia filters.", "photo", "Select one or more images.|Move the sliders and pick a filter.|Download the edited images.", { color: "#BE185D" }),
  T("watermark-image", "image", IE, "Watermark Image", "Protect your photos by stamping custom text watermarks with adjustable opacity and position.", "stamp-img", "Select one or more images.|Type your text and choose the position and opacity.|Download the watermarked images.", { color: "#9D174D" }),
  T("convert-image", "image", IC, "Convert Image", "Batch-convert pictures effortlessly between JPG, PNG, and WebP formats in seconds.", "convert", "Select one or more images.|Choose the new format.|Download the converted images.", { color: "#D97706" }),
  T("emi", "calc", C, "EMI Calculator", "Calculate monthly loan EMI, total interest payable, and overall payment in rupees instantly.", "rupee", "Enter the loan amount, yearly interest rate and tenure.|The EMI updates instantly as you type.|EMI = P × r × (1+r)ⁿ ÷ ((1+r)ⁿ − 1), where r is the monthly rate.", { color: "#4F46E5" }),
  T("sip", "calc", C, "SIP Calculator", "Estimate future wealth and total returns of your monthly SIP over any investment period.", "chart", "Enter your monthly investment, expected yearly return and years.|See the estimated future value and gains.|Returns are estimates, not guarantees.", { color: "#4338CA" }),
  T("gst", "calc", C, "GST Calculator", "Add GST or extract pre-tax base price and GST components across 5%, 12%, 18%, and 28%.", "percent", "Enter an amount and the GST rate.|Choose whether to add GST or remove it from the amount.|Common slabs are 5%, 12%, 18% and 28%.", { color: "#6366F1" }),
  T("qr", "calc", C, "QR Code Generator", "Create crisp, scannable QR codes for links, UPI, Wi-Fi, or text with live PNG download.", "qr", "Type a link or any text.|The QR code updates live.|Download it as a PNG image.", { color: "#3730A3" }),
];

export type Tool = (typeof tools)[number];

export const groupsOf = (cat: string) => {
  const m = new Map<string, Tool[]>();
  tools.filter((t) => t.cat === cat).forEach((t) => m.set(t.group, [...(m.get(t.group) ?? []), t]));
  return [...m].map(([name, list]) => ({ name, list }));
};

export const posts = [
  { slug: "emi-guide", image: "/blog/emi-guide.svg", alt: "Calculator showing a monthly loan payment", title: "How EMI is calculated: a simple guide", cat: "Finance", date: "Dec 1, 2026", excerpt: "A plain-English look at what goes into your monthly loan payment.", body: ["Your EMI depends on three things: the loan amount, the interest rate and the tenure. A longer tenure lowers the EMI but increases the total interest you pay.", "Banks use a reducing-balance method, so early payments contain more interest and later payments contain more principal.", "Use our EMI calculator to compare tenures before you decide. A few minutes of testing can save a lot over the years."] },
  { slug: "sip-vs-lumpsum", image: "/blog/sip-vs-lumpsum.svg", alt: "Bar chart showing investment growth over time", title: "SIP vs lump sum: what to know", cat: "Investing", date: "Nov 24, 2026", excerpt: "Two ways to invest, and the trade-offs that matter.", body: ["A SIP spreads your investment across months, which smooths out the price you buy at. A lump sum puts everything to work at once.", "Neither is always better. The right choice depends on your cash flow, your time horizon and how comfortable you are with ups and downs.", "Try different amounts and years in the SIP calculator. This is general information, not financial advice."] },
  { slug: "reduce-file-size", image: "/blog/reduce-file-size.svg", alt: "Documents being compressed into a smaller file", title: "5 ways to reduce PDF and image size", cat: "Productivity", date: "Nov 18, 2026", excerpt: "Send files faster without losing what matters.", body: ["Large files are slow to send and often rejected by forms. Start by compressing images before adding them to a document.", "Merge related PDFs into one file, choose a sensible image quality, and avoid scanning pages at needlessly high resolution.", "Browser-based tools keep your files on your device, which is safer than uploading sensitive documents to unknown servers."] },
];
