const SPREADSHEET_ID = "1164gWjuuuDI44586I_dds932i2lmFLvFzlRx1CrlGhk";
const RESPONSE_SHEET_NAME = "Form Responses";

const HEADERS = [
  "Submitted at",
  "Full name",
  "Phone",
  "Email",
  "Contact consent",
  "Qualification",
  "Passing year",
  "City",
  "Interested track",
  "UTM source",
  "UTM medium",
  "UTM campaign",
  "Page URL",
  "Interested roles"
];

const ROLES_BY_TRACK = {
  "Customer Support Professional": [
    "Customer Support Executive",
    "BPO Associate",
    "CRM Executive",
    "Call Centre Executive"
  ],
  "Sales Support Professional": [
    "Sales Support Executive",
    "Telecaller",
    "Inside Sales Associate",
    "Lead Generation Executive",
    "Retail Sales Associate"
  ]
};

function doGet() {
  return jsonOutput({ ok: true, message: "Fixity EDX form endpoint is ready." });
}

function doPost(e) {
  try {
    const data = e && e.parameter ? e.parameter : {};

    if (data.company_website) {
      return jsonOutput({ ok: true });
    }

    const record = {
      name: cleanValue(data.name, 120),
      phone: cleanValue(data.phone, 20),
      email: cleanValue(data.email, 254),
      consent: cleanValue(data.consent, 10),
      qualification: cleanValue(data.qualification, 120),
      year: cleanValue(data.year, 40),
      city: cleanValue(data.city, 120),
      track: cleanValue(data.track, 120),
      roles: cleanValue(data.roles, 600)
    };

    if (Object.keys(record).some(function (key) { return !record[key]; })) {
      throw new Error("Missing required form fields.");
    }
    if (record.consent !== "Yes") {
      throw new Error("Contact consent is required.");
    }
    if (!/^\+91[6-9]\d{9}$/.test(record.phone)) {
      throw new Error("Invalid phone number.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
      throw new Error("Invalid email address.");
    }
    const selectedRoles = record.roles ? record.roles.split(",").map(function (role) {
      return role.trim();
    }).filter(Boolean) : [];
    const allowedRoles = ROLES_BY_TRACK[record.track] || [];
    if (allowedRoles.length === 0 && record.track !== "Not sure yet") {
      throw new Error("Invalid track.");
    }
    if ((allowedRoles.length === 0 && selectedRoles.length > 0) ||
        (allowedRoles.length > 0 && (selectedRoles.length === 0 ||
          selectedRoles.some(function (role) { return allowedRoles.indexOf(role) === -1; })))) {
      throw new Error("Invalid roles for the selected track.");
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
      let sheet = spreadsheet.getSheetByName(RESPONSE_SHEET_NAME);
      if (!sheet) {
        sheet = spreadsheet.insertSheet(RESPONSE_SHEET_NAME);
      }
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(HEADERS);
      } else {
        const headerWidth = Math.max(sheet.getLastColumn(), 1);
        const existingHeaders = sheet.getRange(1, 1, 1, headerWidth).getValues()[0];
        if (existingHeaders.indexOf("Interested roles") === -1) {
          sheet.insertColumnAfter(headerWidth);
          sheet.getRange(1, headerWidth + 1).setValue("Interested roles");
        }
      }

      const row = [
        new Date().toISOString(),
        record.name,
        record.phone,
        record.email,
        record.consent,
        record.qualification,
        record.year,
        record.city,
        record.track,
        cleanValue(data.utm_source, 200),
        cleanValue(data.utm_medium, 200),
        cleanValue(data.utm_campaign, 200),
        cleanValue(data.page_url, 2000),
        selectedRoles.join(", ")
      ].map(asSafeSheetText);

      const nextRow = sheet.getLastRow() + 1;
      const range = sheet.getRange(nextRow, 1, 1, row.length);
      range.setNumberFormat("@");
      range.setValues([row]);
    } finally {
      lock.releaseLock();
    }

    return jsonOutput({ ok: true });
  } catch (error) {
    console.error(error);
    return jsonOutput({ ok: false, message: "Could not save this response." });
  }
}

function cleanValue(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function asSafeSheetText(value) {
  const text = String(value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function jsonOutput(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
