
// ============================================
// SMART CLASSROOM PERIOD MANAGEMENT
// Automatic timetable from ESP32 using MQTT
// ============================================

// MQTT broker settings
const MQTT_BROKER = "wss://broker.hivemq.com:8884/mqtt";
const MQTT_TOPIC = "smartclassroom/demo/classroom/+";

// Store classroom information
const classrooms = {};
const previousSubjects = {};
let mqttClient = null;

// HTML elements
const classroomContainer = document.getElementById("classroom-container");
const alertContainer = document.getElementById("alert-container");

// ============================================
// SAFE TEXT DISPLAY
// ============================================

function escapeHTML(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

// ============================================
// CONNECT TO MQTT
// ============================================

function connectMQTT() {
    if (typeof mqtt === "undefined") {
        console.error("MQTT.js is not loaded. Check your HTML script tag.");
        addAlert("Error: MQTT.js library is not loaded.", "error");
        return;
    }

    mqttClient = mqtt.connect(MQTT_BROKER, {
        reconnectPeriod: 3000,
        connectTimeout: 30000,
        clean: true
    });

    mqttClient.on("connect", function () {
        console.log("Connected to MQTT broker");

        mqttClient.subscribe(MQTT_TOPIC, function (error) {
            if (error) {
                console.error("MQTT subscription failed:", error);
                addAlert("Unable to subscribe to classroom updates.", "error");
            } else {
                console.log("Subscribed to:", MQTT_TOPIC);
                addAlert("Smart classroom system connected.", "success");
            }
        });
    });

    mqttClient.on("message", function (topic, message) {
        try {
            const data = JSON.parse(message.toString());
            console.log("ESP32 data received:", data);

            updateClassroom(data);

        } catch (error) {
            console.error("Invalid MQTT message:", error);
        }
    });

    mqttClient.on("reconnect", function () {
        console.log("Reconnecting to MQTT...");
    });

    mqttClient.on("error", function (error) {
        console.error("MQTT error:", error);
    });

    mqttClient.on("offline", function () {
        console.log("MQTT client offline");
    });
}

// ============================================
// UPDATE CLASSROOM INFORMATION
// ============================================

function updateClassroom(data) {

    // Read classroom number from ESP32 message
    const roomNumber = Number(
        data.roomNumber ?? data.classroom ?? 1
    );

    const currentClass = data.currentClass || "";
    const faculty = data.faculty || "--";
    const status = data.status || "WAITING";

    const startTime = data.startTime || "--";
    const endTime = data.endTime || "--";

    const nextClass = data.nextClass || "";
    const nextFaculty = data.nextFaculty || "--";
    const nextStartTime = data.nextStartTime || "--";
    const nextEndTime = data.nextEndTime || "--";

    const remainingSeconds = Math.max(
        0,
        Number(data.remainingSeconds || 0)
    );

    // Check whether the ESP32 has sent timetable information
    const timetableAssigned = Boolean(
        currentClass ||
        nextClass ||
        (startTime !== "--" && endTime !== "--")
    );

    classrooms[roomNumber] = {
        roomNumber,
        currentClass,
        faculty,
        status,
        startTime,
        endTime,
        nextClass,
        nextFaculty,
        nextStartTime,
        nextEndTime,
        remainingSeconds,
        timetableAssigned
    };

    // Notify when the subject changes
    if (
        previousSubjects[roomNumber] !== undefined &&
        previousSubjects[roomNumber] !== currentClass &&
        currentClass
    ) {
        addAlert(
            `Classroom ${roomNumber}: Class changed to ${currentClass}`,
            "info"
        );
    }

    previousSubjects[roomNumber] = currentClass;

    renderClassrooms();
    updateStatistics();
}

// ============================================
// DISPLAY CLASSROOM CARDS
// ============================================

function renderClassrooms() {

    if (!classroomContainer) {
        console.error("classroom-container element not found in HTML");
        return;
    }

    let html = "";

    // Display 10 classroom cards
    for (let i = 1; i <= 10; i++) {

        const room = classrooms[i];

        // No ESP32 data received for this classroom
        if (!room) {
            html += `
                <div class="classroom-card">
                    <h3>Classroom ${i}</h3>
                    <p>Status: <span class="status waiting">Not Connected</span></p>
                    <p>Subject: --</p>
                    <p>Faculty: --</p>
                    <p>Next Class: --</p>
                </div>
            `;
            continue;
        }

        const subject = room.currentClass || "No current class";
        const teacher = room.faculty || "--";

        const nextSubject = room.nextClass || "No upcoming class";
        const nextTeacher = room.nextFaculty || "--";

        const statusText = getStatusText(room);
        const statusClass = getStatusClass(room);

        const countdown = room.remainingSeconds > 0
            ? formatCountdown(room.remainingSeconds)
            : "--";

        html += `
            <div class="classroom-card">
                <h3>Classroom ${i}</h3>

                <p>
                    Status:
                    <span class="status ${statusClass}">
                        ${escapeHTML(statusText)}
                    </span>
                </p>

                <p>
                    Subject:
                    <strong>${escapeHTML(subject)}</strong>
                </p>

                <p>
                    Faculty:
                    ${escapeHTML(teacher)}
                </p>

                <p>
                    Start Time:
                    ${escapeHTML(room.startTime)}
                </p>

                <p>
                    End Time:
                    ${escapeHTML(room.endTime)}
                </p>

                <p>
                    Time Remaining:
                    <strong>${countdown}</strong>
                </p>

                <hr>

                <h4>Next Class</h4>

                <p>
                    Subject:
                    ${escapeHTML(nextSubject)}
                </p>

                <p>
                    Faculty:
                    ${escapeHTML(nextTeacher)}
                </p>

                <p>
                    Time:
                    ${escapeHTML(room.nextStartTime)}
                    -
                    ${escapeHTML(room.nextEndTime)}
                </p>
            </div>
        `;
    }

    classroomContainer.innerHTML = html;
}

// ============================================
// STATUS DISPLAY
// ============================================

function getStatusText(room) {

    const status = String(room.status).toUpperCase();

    if (status.includes("BREAK")) {
        return "Break";
    }

    if (status.includes("ONGOING") || status.includes("ACTIVE")) {
        return "Class Ongoing";
    }

    if (status.includes("COMPLETED")) {
        return "Completed";
    }

    if (room.nextClass) {
        return "Waiting for Next Class";
    }

    return "No Current Class";
}

function getStatusClass(room) {

    const status = String(room.status).toUpperCase();

    if (status.includes("BREAK")) {
        return "break";
    }

    if (status.includes("ONGOING") || status.includes("ACTIVE")) {
        return "active";
    }

    if (status.includes("COMPLETED")) {
        return "completed";
    }

    return "waiting";
}

// ============================================
// COUNTDOWN FORMAT
// ============================================

function formatCountdown(seconds) {

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// ============================================
// UPDATE DASHBOARD STATISTICS
// ============================================

function updateStatistics() {

    const totalRooms = 10;

    const connectedRooms = Object.keys(classrooms).length;

    const activeClasses = Object.values(classrooms).filter(room => {
        const status = String(room.status).toUpperCase();

        return (
            status.includes("ONGOING") ||
            status.includes("ACTIVE")
        );
    }).length;

    const availableRooms = totalRooms - activeClasses;

    const upcomingAlerts = Object.values(classrooms).filter(room => {
        return Boolean(room.nextClass);
    }).length;

    setText("totalRooms", totalRooms);
    setText("activeClasses", activeClasses);
    setText("availableRooms", availableRooms);
    setText("upcomingAlerts", upcomingAlerts);
}

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

// ============================================
// ALERT SYSTEM
// ============================================

function addAlert(message, type = "info") {

    if (!alertContainer) {
        console.log("ALERT:", message);
        return;
    }

    const alert = document.createElement("div");
    alert.className = `alert ${type}`;
    alert.textContent = message;

    alertContainer.prepend(alert);

    // Keep only the latest 10 alerts
    while (alertContainer.children.length > 10) {
        alertContainer.removeChild(alertContainer.lastElementChild);
    }
}

// ============================================
// TEST ALERT BUTTON
// ============================================

function testAlert() {
    addAlert(
        "Test alert: Smart classroom notification is working!",
        "success"
    );
}

// ============================================
// OPTIONAL CLASSROOM DETAILS FUNCTION
// ============================================

function viewClassroomDetails(roomNumber) {

    const room = classrooms[roomNumber];

    if (!room) {
        alert("No data received for this classroom yet.");
        return;
    }

    alert(
        `CLASSROOM ${roomNumber}\n\n` +
        `Subject: ${room.currentClass || "--"}\n` +
        `Faculty: ${room.faculty}\n` +
        `Start: ${room.startTime}\n` +
        `End: ${room.endTime}\n` +
        `Next Class: ${room.nextClass || "--"}\n` +
        `Next Faculty: ${room.nextFaculty}`
    );
}

// ============================================
// INITIALIZE DASHBOARD
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    renderClassrooms();
    updateStatistics();

    connectMQTT();

});

// ============================================
// UPDATE COUNTDOWN EVERY SECOND
// ============================================

setInterval(function () {

    let changed = false;

    Object.values(classrooms).forEach(room => {

        if (room.remainingSeconds > 0) {
            room.remainingSeconds--;
            changed = true;
        }

    });

    if (changed) {
        renderClassrooms();
    }

}, 1000);



