/**
 * Write to a Protected Google Sheet via Apps Script Web App
 *
 * Deploy: Apps Script Editor → Deploy → New deployment
 *   Type: Web app
 *   Execute as: Me           ← critical
 *   Who has access: Anyone   ← (or "Anyone with Google account")
 *
 * After deploy, copy the Web App URL. POST or GET data:
 *   curl -L "<URL>?message=hello&sender=alice"
 *
 * The sheet stays protected. Only the Web App (running as owner) writes.
 */

// ─── Configuration ─────────────────────────────────────────

var SHEET_NAME = "Sheet1";

// Set this in: Apps Script editor → Project Settings → Script Properties
//   Key: SHARED_TOKEN  Value: <a long random string you generated>
// Without a token check, anyone who knows the Web App URL can write.
var REQUIRE_TOKEN = true;

// ─── Web App entry points ──────────────────────────────────

function doGet(e)  { return handleRequest(e); }
function doPost(e) { return handleRequest(e); }

function handleRequest(e) {
  try {
    if (REQUIRE_TOKEN && !verifyToken(e)) {
      return jsonResponse({ ok: false, error: "unauthorized" });
    }

    var params = (e && e.parameter) || {};
    var message = (params.message || "").toString().slice(0, 1000);
    var sender  = (params.sender  || "").toString().slice(0, 100);

    if (!message) {
      return jsonResponse({ ok: false, error: "missing 'message'" });
    }

    var row = appendRow(message, sender);
    return jsonResponse({ ok: true, row: row });

  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

// ─── Core logic ────────────────────────────────────────────

function appendRow(message, sender) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  var now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss");

  // Insert latest entry at row 2 (top of log, below header)
  sheet.insertRowBefore(2);
  sheet.getRange(2, 1).setValue(now);
  sheet.getRange(2, 2).setValue(message);
  sheet.getRange(2, 3).setValue(sender);

  return 2;
}

function verifyToken(e) {
  var expected = PropertiesService.getScriptProperties().getProperty("SHARED_TOKEN");
  if (!expected) return false;
  var got = (e && e.parameter && e.parameter.token) || "";
  return got === expected;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ─── One-time setup helper ─────────────────────────────────
// Run this once from the Apps Script editor (select setupSheet → Run).
// It creates the header row and locks the sheet.

function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

  sheet.clear();
  sheet.clearFormats();

  // Header row
  sheet.getRange("A1:C1")
    .setValues([["Timestamp", "Message", "Sender"]])
    .setFontWeight("bold")
    .setBackground("#e3f2fd");

  sheet.setColumnWidth(1, 180);
  sheet.setColumnWidth(2, 400);
  sheet.setColumnWidth(3, 140);
  sheet.setFrozenRows(1);

  SpreadsheetApp.getUi().alert(
    "Setup complete.\n\n" +
    "Next steps:\n" +
    "1. File → Share — give viewers read-only access.\n" +
    "2. Data → Protect sheets and ranges — restrict edit to you only.\n" +
    "3. Project Settings → Script Properties — add SHARED_TOKEN.\n" +
    "4. Deploy → New deployment → Web app (Execute as: Me, Access: Anyone)."
  );
}
