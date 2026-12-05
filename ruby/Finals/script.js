const SERVER_URL = "http://localhost:3000";

let students = JSON.parse(localStorage.getItem("registeredStudents")) || [];
let attendanceRecords = JSON.parse(localStorage.getItem("attendanceRecords")) || [];

let lastRegisteredStudent = null;
let isProcessingScan = false;
let serverConnected = false;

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

function updateSyncStatusBadge(text) {
    const statusEl = document.getElementById("folderSyncStatus");
    if (statusEl) {
        statusEl.textContent = text;
    }
}

async function loadFromDocumentsFolder() {
    try {
        const res = await fetch(`${SERVER_URL}/load-attendance`);
        if (!res.ok) throw new Error("Server response not OK");
        const data = await res.json();

        if (data.ok) {
            serverConnected = true;
            if ((data.students && data.students.length > 0) || (data.attendanceRecords && data.attendanceRecords.length > 0)) {
                students = data.students || [];
                attendanceRecords = data.attendanceRecords || [];
                localStorage.setItem("registeredStudents", JSON.stringify(students));
                localStorage.setItem("attendanceRecords", JSON.stringify(attendanceRecords));
            } else if (students.length > 0 || attendanceRecords.length > 0) {
                await saveData();
            }
            updateSyncStatusBadge(`Auto-saving 3 .txt files to: ${data.folder}`);
            updateDashboard();
        }
    } catch (err) {
        serverConnected = false;
        updateSyncStatusBadge("Local helper (server.js) offline — run 'node server.js' to auto-save to Documents.");
    }
}

async function saveData() {
    localStorage.setItem("registeredStudents", JSON.stringify(students));
    localStorage.setItem("attendanceRecords", JSON.stringify(attendanceRecords));

    try {
        const res = await fetch(`${SERVER_URL}/sync-attendance`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ students, attendanceRecords })
        });
        const data = await res.json();
        if (data.ok) {
            serverConnected = true;
            updateSyncStatusBadge(`Auto-saving 3 .txt files to: ${data.folder}`);
        }
    } catch (err) {
        serverConnected = false;
        updateSyncStatusBadge("Local helper (server.js) offline — run 'node server.js' to auto-save to Documents.");
    }
}
















// STUDENT REGISTRATION

















document.getElementById("registrationForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const studentNumber = document.getElementById("studentNumber").value.trim();
    const email = document.getElementById("email").value.trim();
    const course = document.getElementById("course").value.trim();
    const yearLevel = document.getElementById("yearLevel").value;

    if (!name || !studentNumber || !email || !course || !yearLevel) {
        alert("Please complete all fields.");
        return;
    }

    const duplicateStudentNumber = students.some(student =>
        student.studentID.toLowerCase() === studentNumber.toLowerCase()
    );
    if (duplicateStudentNumber) {
        alert("This student number is already registered.");
        return;
    }

    const duplicateEmail = students.some(student =>
        student.email.toLowerCase() === email.toLowerCase()
    );
    if (duplicateEmail) {
        alert("This email address is already registered.");
        return;
    }

    const now = new Date();
    const newStudent = {
        studentID: studentNumber,
        name: name,
        email: email,
        course: course,
        yearLevel: yearLevel,
        registeredDate: getTodayDateString(now),
        registeredTime: now.toLocaleTimeString()
    };

    students.push(newStudent);
    await saveData();

    lastRegisteredStudent = newStudent;
    generateQRCode(newStudent);

    this.reset();
    updateDashboard();

    alert("Student successfully registered!");
});















// GENERATE QR CODE
















function generateQRCode(student) {
    document.getElementById("qrSection").style.display = "block";
    document.getElementById("qrcode").innerHTML = "";

    if (typeof QRCode === "undefined") {
        alert("Local QR library (qrcode.min.js) is missing.");
        return;
    }

    const qrData = "STUDENT|" + student.studentID;

    new QRCode(document.getElementById("qrcode"), {
        text: qrData,
        width: 200,
        height: 200
    });

    document.getElementById("qrStudentInfo").innerHTML =
        "<strong>Name:</strong> " + student.name +
        "<br><strong>Student Number:</strong> " + student.studentID;
}
















// DOWNLOAD QR CODE
















document.getElementById("downloadQR").addEventListener("click", function () {
    const qrCanvas = document.querySelector("#qrcode canvas");
    const qrImage = document.querySelector("#qrcode img");

    let imageURL;
    if (qrCanvas) {
        imageURL = qrCanvas.toDataURL("image/png");
    } else if (qrImage) {
        imageURL = qrImage.src;
    } else {
        alert("QR Code is not available.");
        return;
    }

    const downloadLink = document.createElement("a");
    downloadLink.href = imageURL;
    downloadLink.download = `Student_QR_${lastRegisteredStudent ? lastRegisteredStudent.studentID : "Code"}.png`;
    downloadLink.click();
});

















// SCANNER SUCCESS HANDLER
















async function onScanSuccess(decodedText) {
    if (isProcessingScan) return;
    isProcessingScan = true;

    const resultElement = document.getElementById("scanResult");

    try {
        if (!decodedText.startsWith("STUDENT|")) {
            resultElement.textContent = "Invalid QR Code.";
            return;
        }

        const studentID = decodedText.replace("STUDENT|", "").trim();
        const student = students.find(s => s.studentID.toLowerCase() === studentID.toLowerCase());

        if (!student) {
            resultElement.textContent = "Student is not registered.";
            return;
        }

        const now = new Date();
        const date = getTodayDateString(now);
        const time = now.toLocaleTimeString();

        const alreadyPresent = attendanceRecords.some(record =>
            record.studentID.toLowerCase() === student.studentID.toLowerCase() &&
            normalizeRecordDate(record.date) === date
        );

        if (alreadyPresent) {
            resultElement.textContent = student.name + " is already marked present today.";
            return;
        }

        const attendance = {
            studentID: student.studentID,
            name: student.name,
            course: student.course,
            date: date,
            time: time,
            status: "Present"
        };

        attendanceRecords.push(attendance);
        await saveData();

        resultElement.textContent = "Attendance recorded successfully for " + student.name + "!";
        updateDashboard();
    } finally {
        setTimeout(() => { isProcessingScan = false; }, 1500);
    }
}



















// OFFLINE CAMERA SCANNER

















async function startOfflineScanner() {
    const resultElement = document.getElementById("scanResult");

    if (typeof Html5Qrcode === "undefined") {
        resultElement.textContent = "Offline scanner library (html5-qrcode.min.js) not found.";
        return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        resultElement.textContent = "Camera blocked. Open via http://localhost:3000/Tech.html.";
        return;
    }












// SCROLL SPY









    const html5QrCode = new Html5Qrcode("reader");
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    try {
        const cameras = await Html5Qrcode.getCameras();
        if (cameras && cameras.length > 0) {
            const backCam = cameras.find(cam => /back|rear|environment/i.test(cam.label || ""));
            const selectedCamera = backCam ? backCam.id : cameras[0].id;
            await html5QrCode.start(selectedCamera, config, onScanSuccess);
            resultElement.textContent = "Scanner is ready (Offline Mode).";
        } else {
            await html5QrCode.start({ facingMode: "environment" }, config, onScanSuccess);
            resultElement.textContent = "Scanner is ready (Offline Mode).";
        }
    } catch (err) {
        console.error("Camera start error:", err);
        resultElement.textContent = "Camera error: " + (err.message || err);
    }
}

















// DASHBOARD & SEARCH


















function updateDashboard() {
    const today = getTodayDateString();

    document.getElementById("totalStudents").textContent = students.length;

    const presentToday = attendanceRecords.filter(record =>
        normalizeRecordDate(record.date) === today
    ).length;

    document.getElementById("presentToday").textContent = presentToday;

    displayAttendance(attendanceRecords);
}

function displayAttendance(records) {
    const table = document.getElementById("attendanceTable");
    table.innerHTML = "";

    records.forEach(record => {
        const row = document.createElement("tr");
        const values = [
            record.studentID,
            record.name,
            record.course,
            normalizeRecordDate(record.date),
            record.time,
            record.status
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

document.getElementById("searchInput").addEventListener("input", function () {
    const searchValue = this.value.trim().toLowerCase();

    const filteredRecords = attendanceRecords.filter(record =>
        record.studentID.toLowerCase().includes(searchValue) ||
        record.name.toLowerCase().includes(searchValue) ||
        record.course.toLowerCase().includes(searchValue)
    );

    displayAttendance(filteredRecords);
});

window.addEventListener("DOMContentLoaded", async () => {
    const dashboardSection = document.querySelector(".dashboard");
    if (dashboardSection && !document.getElementById("folderSyncStatus")) {
        const statusBanner = document.createElement("p");
        statusBanner.id = "folderSyncStatus";
        statusBanner.style.gridColumn = "1 / -1";
        statusBanner.style.textAlign = "center";
        statusBanner.style.padding = "10px";
        statusBanner.style.background = "#000000";
        statusBanner.style.border = "1px solid #3b3939";
        statusBanner.style.borderRadius = "6px";
        statusBanner.style.color = "#e4e4e4";
        statusBanner.style.fontSize = "13px";
        statusBanner.textContent = "Connecting to Documents/Attendance_System...";
        dashboardSection.appendChild(statusBanner);
    }

    updateDashboard();
    await loadFromDocumentsFolder();
    startOfflineScanner();
});