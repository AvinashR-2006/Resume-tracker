const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");

async function parseResume(file) {
  if (!file) {
    throw new Error("Resume file is required");
  }

  if (file.mimetype === "application/pdf") {
    const parsed = await pdfParse(file.buffer);
    return parsed.text;
  }

  if (
    file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.originalname.toLowerCase().endsWith(".docx")
  ) {
    const parsed = await mammoth.extractRawText({ buffer: file.buffer });
    return parsed.value;
  }

  throw new Error("Only PDF and DOCX files are supported");
}

module.exports = {
  parseResume
};
