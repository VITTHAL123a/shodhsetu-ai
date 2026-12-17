# File analysis

ShodhSetu AI accepts one file per analysis request.

## Supported formats
- PDF: selectable text extraction. Scanned/image-only PDFs are not OCR-enabled yet.
- Excel: .xlsx and .xls; reads sheet names, row counts and up to 250 rows per sheet.
- Word: .docx. Legacy .doc is not supported.
- Images: PNG, JPG/JPEG and WEBP; sent to the configured vision-capable model.

## Limits and privacy
- Maximum upload size: 15 MB.
- Extracted document text is capped at 55,000 characters per request.
- Only the first 250 rows of each spreadsheet sheet are sent for analysis.
- The uploaded file is processed by the ShodhSetu server and its extracted content/image is sent to the OpenAI API for analysis. Do not upload confidential or sensitive files unless you are comfortable with that processing.
- API key is read only from the server environment. Never expose it in client-side code or commit it to Git.

## Configure
Set OPENAI_API_KEY in Codespaces secrets or your deployment environment. Optionally set OPENAI_MODEL. Restart/redeploy the app after changing secrets.

## Known limitations
This first version does not perform OCR on scanned PDFs, preserve exact PDF page coordinates, or read legacy .doc files. Spreadsheet calculations are limited by the rows included in the model context; verify important financial, scientific or operational calculations independently.
