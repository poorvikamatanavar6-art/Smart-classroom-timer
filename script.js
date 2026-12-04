// ==========================================
 // SMART CLASSROOM - LIVE MQTT DASHBOARD
 // 10 CLASSROOMS
 // ==========================================

const TOTAL_ROOMS = 10;

// Use the same broker as the ESP32
const mqttBroker = "wss://broker.hivemq.com:8884/mqtt";

// MQTT topic shared with Laptop 1
const classroomTopic = "smartclassroom/demo/classroom/+";

// Store live classroom information
const classroomData = {};

// MQTT connection
const mqttClient = mqtt.connect(mqttBroker, {
    reconnectPeriod: 3000,
    connectTimeout: 10000,
    clientId: "principal-dashboard-" +
        Math.random().toString(16).slice(2, 10)
});
// MQTT CONNECTION STATUS
mqttClient.on("connect", () => {
    console.log("MQTT Connected Successfully");

    mqttClient.subscribe(classroomTopic, (err) => {
        if (err) {
            console.error("MQTT Subscription Error:", err);
        } else {
            console.log("Subscribed to:", classroomTopic);
        }
    });
});

mqttClient.on("error", (error) => {
    console.error("MQTT Error:", error);
});

mqttClient.on("reconnect", () => {
    console.log("MQTT Reconnecting...");
});

mqttClient.on("offline", () => {
    console.log("MQTT Offline");
});
// HTML safety
function safeText(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

// Format remaining time
function formatCountdown(seconds) {
    seconds = Math.max(0, Math.floor(seconds));

    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(secs).padStart(2, "0")
    );
}

// Create initial classroom cards
function initializeClassrooms() {
    const container =
        document.getElementById("classroom-container");

    if (!container) {
        console.error("Classroom container not found");
        return;
    }

    container.innerHTML = "";

    for (let i = 1; i <= TOTAL_ROOMS; i++) {
        const card = document.createElement("div");

        card.className = "classroom-card";
        card.id = "room-card-" + i;

        card.innerHTML = `
            <div class="room-header">
                <h3>Classroom ${i}</h3>
                <span class="status">Waiting</span>
            </div>

            <div class="room-details">
                <p><strong>Subject:</strong> Waiting for data</p>
                <p><strong>Next Subject:</strong> --</p>
                <p><strong>Faculty:</strong> --</p>
                <p><strong>Remaining:</strong>
                    <span class="countdown">--:--</span>
                </p>
                <p><strong>Connection:</strong> Waiting</p>
            </div>
        `;

        container.appendChild(card);
    }

    updateStatistics();
}

// Receive MQTT connection
mqttClient.on("connect", function () {
    console.log("Principal Dashboard connected to HiveMQ");

    mqttClient.subscribe(classroomTopic, function (error) {
        if (error) {
            console.error("Subscription failed:", error);
        } else {
            console.log("Subscribed to all 10 classroom topics");
        }
    });
});

// Receive classroom information
mqttClient.on("message", function (topic, message) {

    try {
        const data = JSON.parse(message.toString());

        // Find classroom number from MQTT topic
       
        if (!match) return;
        const match = topic.match(/classroom\/(\d+)$/);
        const roomNumber = Number(match[1]);

        if (roomNumber < 1 || roomNumber > TOTAL_ROOMS) {
            return;
        }

        // Save latest classroom information
        classroomData[roomNumber] = {
            ...data,
            receivedAt: Date.now()
        };

        console.log(
            "LIVE DATA RECEIVED:",
            roomNumber,
            data
        );

        displayClassroom(roomNumber);
        updateStatistics();

    } catch (error) {
        console.error("MQTT data error:", error);
    }
});

// Display one classroom
function displayClassroom(roomNumber) {

    const data = classroomData[roomNumber];

    if (!data) return;

    const card = document.getElementById(
        "room-card-" + roomNumber
    );

    if (!card) return;

    const status = String(data.status || "UNKNOWN").toUpperCase();

    const elapsed =
        (Date.now() - data.receivedAt) / 1000;

    const remaining = Math.max(
        0,
        Number(data.remainingSeconds || 0) - elapsed
    );

    const subject =
        data.currentClass || data.subject || "No Class";

    const nextSubject =
        data.nextClass || data.nextSubject || "--";

    const faculty = data.faculty || "Not provided";

    card.innerHTML = `
        <div class="room-header">
            <h3>${safeText(data.classroom || "Classroom " + roomNumber)}</h3>
            <span class="status">${safeText(status)}</span>
        </div>

        <div class="room-details">
            <p><strong>Subject:</strong>
                ${safeText(subject)}
            </p>

            <p><strong>Next Subject:</strong>
                ${safeText(nextSubject)}
            </p>

            <p><strong>Faculty:</strong>
                ${safeText(faculty)}
            </p>

            <p><strong>Remaining:</strong>
                <span class="countdown">
                    ${formatCountdown(remaining)}
                </span>
            </p>

            <p><strong>Connection:</strong>
                Connected
            </p>
        </div>

        <button onclick="viewClassroom(${roomNumber})">
            View Classroom
        </button>
    `;
}

// Update dashboard statistics
function updateStatistics() {

    let activeCount = 0;
    let alertCount = 0;

    for (let i = 1; i <= TOTAL_ROOMS; i++) {

        const data = classroomData[i];

        if (!data) continue;

        const status = String(data.status || "").toUpperCase();

        if (status === "ACTIVE" || status === "ONGOING") {
            activeCount++;
        }

        const elapsed =
            (Date.now() - data.receivedAt) / 1000;

        const remaining =
            Number(data.remainingSeconds || 0) - elapsed;

        if (remaining > 0 && remaining <= 10) {
            alertCount++;
        }
    }

    document.getElementById("totalRooms").textContent =
        TOTAL_ROOMS;

    document.getElementById("activeClasses").textContent =
        activeCount;

    document.getElementById("availableRooms").textContent =
        TOTAL_ROOMS - activeCount;

    document.getElementById("upcomingAlerts").textContent =
        alertCount;
}

// View classroom information
function viewClassroom(roomNumber) {

    const data = classroomData[roomNumber];

    if (!data) {
        alert("Waiting for Classroom " + roomNumber + " data.");
        return;
    }

    const elapsed =
        (Date.now() - data.receivedAt) / 1000;

    const remaining = Math.max(
        0,
        Number(data.remainingSeconds || 0) - elapsed
    );

    alert(
        "Classroom: " + data.classroom +
        "\nSubject: " + (data.currentClass || data.subject || "--") +
        "\nNext Subject: " + (data.nextClass || "--") +
        "\nFaculty: " + (data.faculty || "--") +
        "\nStatus: " + data.status +
        "\nRemaining: " + formatCountdown(remaining)
    );
}

// Test alert
function testAlert() {
    alert("Smart Classroom Dashboard is working!");
}

// Timetable management
function assignTimetable() {
    alert("Timetable is managed by the ESP32 classroom system.");
}

// MQTT connection errors
mqttClient.on("error", function (error) {
    console.error("MQTT error:", error);
});

mqttClient.on("offline", function () {
    console.log("MQTT offline. Trying to reconnect...");
});

// Refresh countdown every second
setInterval(function () {

    for (let i = 1; i <= TOTAL_ROOMS; i++) {
        displayClassroom(i);
    }

    updateStatistics();

}, 1000);

// Start dashboard
initializeClassrooms();

console.log("Smart Classroom Dashboard initialized");
