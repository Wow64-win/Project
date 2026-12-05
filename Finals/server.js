const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = 3000;
const PROJECT_DIR = __dirname;
const OUTPUT_DIR = path.join(os.homedir(), "Documents", "Attendance_System");
const DATA_STORE_PATH = path.join(OUTPUT_DIR, "attendance_data.json");

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

function getTodayDateString(dateObj = new Date()) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function normalizeRecordDate(dateStr) {
    if (!dateStr) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
        return getTodayDateString(parsed);
    }
    return dateStr;
}

function loadStoredData() {
    try {
        if (fs.existsSync(DATA_STORE_PATH)) {
            const raw = fs.readFileSync(DATA_STORE_PATH, "utf8");
            const parsed = JSON.parse(raw);
            return {
                students: Array.isArray(parsed.students) ? parsed.students : [],
                attendanceRecords: Array.isArray(parsed.attendanceRecords) ? parsed.attendanceRecords : []
            };
        }
    } catch (err) {
        console.error("Error reading stored JSON:", err);
    }
    return { students: [], attendanceRecords: [] };
}

function buildRegisteredText(students = []) {
    const lines = [
        "==========================================",
        "        REGISTERED STUDENTS MASTER LIST",
        "==========================================",
        `Total Registered: ${students.length}`,
        `Last Updated: ${new Date().toLocaleString()}`,
        "==========================================",
        ""
    ];
    if (!students.length) {
        lines.push("No students registered yet.");
    } else {
        students.forEach((s, i) => {
            lines.push(`${i + 1}. Name: ${s.name}`);
            lines.push(`   Student Number: ${s.studentID}`);
            lines.push(`   Email: ${s.email}`);
            lines.push(`   Course: ${s.course}`);
            lines.push(`   Year Level: ${s.yearLevel}`);
            lines.push(`   Registered On: ${normalizeRecordDate(s.registeredDate)} ${s.registeredTime || ""}`.trim());
            lines.push("------------------------------------------");
        });
    }
    return lines.join("\n");
}

function buildPresentTodayText(attendanceRecords = []) {
    const today = getTodayDateString();
    const present = attendanceRecords.filter(r => normalizeRecordDate(r.date) === today);
    const lines = [
        "==========================================",
        `        PRESENT STUDENTS (${today})`,
        "==========================================",
        `Total Present Today: ${present.length}`,
        `Last Updated: ${new Date().toLocaleTimeString()}`,
        "==========================================",
        ""
    ];
    if (!present.length) {
        lines.push("No students marked present today.");
    } else {
        present.forEach((rec, i) => {
            lines.push(`${i + 1}. Name: ${rec.name} (${rec.studentID})`);
            lines.push(`   Course: ${rec.course}`);
            lines.push(`   Time In: ${rec.time} | Status: ${rec.status}`);
            lines.push("------------------------------------------");
        });
    }
    return lines.join("\n");
}

function buildAbsentTodayText(students = [], attendanceRecords = []) {
    const today = getTodayDateString();
    const presentIDs = new Set(
        attendanceRecords
            .filter(r => normalizeRecordDate(r.date) === today)
            .map(r => r.studentID.toLowerCase())
    );
    const absent = students.filter(s => !presentIDs.has(s.studentID.toLowerCase()));
    const lines = [
        "==========================================",
        `        ABSENT STUDENTS (${today})`,
        "==========================================",
        `Total Absent Today: ${absent.length}`,
        `Last Updated: ${new Date().toLocaleTimeString()}`,
        "==========================================",
        ""
    ];
    if (!absent.length) {
        lines.push("No absent students today.");
    } else {
        absent.forEach((s, i) => {
            lines.push(`${i + 1}. Name: ${s.name} (${s.studentID})`);
            lines.push(`   Course: ${s.course} | Year Level: ${s.yearLevel}`);
            lines.push("   Status: Absent");
            lines.push("------------------------------------------");
        });
    }
    return lines.join("\n");
}

function writeAllFiles(students, attendanceRecords) {
    fs.writeFileSync(
        DATA_STORE_PATH,
        JSON.stringify({ students, attendanceRecords }, null, 2),
        "utf8"
    );
    fs.writeFileSync(
        path.join(OUTPUT_DIR, "registered_students.txt"),
        buildRegisteredText(students),
        "utf8"
    );
    fs.writeFileSync(
        path.join(OUTPUT_DIR, "present_today.txt"),
        buildPresentTodayText(attendanceRecords),
        "utf8"
    );
    fs.writeFileSync(
        path.join(OUTPUT_DIR, "absent_today.txt"),
        buildAbsentTodayText(students, attendanceRecords),
        "utf8"
    );
}

const initialData = loadStoredData();
writeAllFiles(initialData.students, initialData.attendanceRecords);

const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
    }

    if (req.method === "GET" && req.url === "/load-attendance") {
        const data = loadStoredData();
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: true, folder: OUTPUT_DIR, ...data }));
    }

    if (req.method === "POST" && req.url === "/sync-attendance") {
        let body = "";
        req.on("data", chunk => (body += chunk));
        req.on("end", () => {
            try {
                const { students = [], attendanceRecords = [] } = JSON.parse(body || "{}");
                writeAllFiles(students, attendanceRecords);
                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ ok: true, folder: OUTPUT_DIR }));
            } catch (err) {
                res.writeHead(500, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ ok: false, error: err.message }));
            }
        });
        return;
    }

    const rawPath = req.url === "/" ? "/Tech.html" : decodeURIComponent(req.url.split("?")[0]);
    const safePath = path.normalize(rawPath).replace(/^(\.\.[\/\\])+/, "");
    const filePath = path.join(PROJECT_DIR, safePath);

    if (filePath.startsWith(PROJECT_DIR) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        const mime = {
            ".html": "text/html",
            ".js": "application/javascript",
            ".css": "text/css",
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".json": "application/json"
        }[ext] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": mime });
        fs.createReadStream(filePath).pipe(res);
    } else {
        res.writeHead(404);
        res.end("Not found");
    }
});

server.listen(PORT, () => {
    console.log(`Server running at: http://localhost:${PORT}/Tech.html`);
    console.log(`Saving files directly to: ${OUTPUT_DIR}`);
});