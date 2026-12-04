
const TOTAL_ROOMS = 10;

const BROKER_URL = "wss://broker.hivemq.com:8884/mqtt";
const STATUS_TOPIC = "smartclassroom/demo/classroom/+";
const COMMAND_TOPIC = "smartclassroom/demo/command/";

let mqttClient = null;
let classroomData = {};
let previousStatus = {};
let receivedAt = {};

function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Create classroom cards
function createClassroomCards() {
    const container = document.getElementById("classroom-container");
    if (!container) return;

    container.innerHTML = "";

    for (let i = 1; i <= TOTAL_ROOMS; i++) {
        container.innerHTML += `
            <div class="classroom-card" id="room-${i}">
                <h3>Classroom ${i}</h3>
                <p>Subject: <span id="subject-${i}">Waiting for data</span></p>
                <p>Faculty: <span id="faculty-${i}">--</span></p>
                <p>Status: <span id="status-${i}">OFFLINE</span></p>
                <p>Next class: <span id="next-${i}">--</span></p>
                <p>Time remaining: <span id="time-${i}">--</span></p>
                <button onclick="viewClassroom(${i})">View</button>
            </div>
        `;
    }

    updateStatistics();
}

// Populate classroom selector
function populateRoomSelector() {
    const selector = document.getElementById("roomSelect");
    if (!selector) return;

    selector.innerHTML = "";

    for (let i = 1; i <= TOTAL_ROOMS; i++) {
        selector.innerHTML += `<option value="${i}">Classroom ${i}</option>`;
    }
}

// Connect to MQTT broker
function connectMQTT() {
    if (typeof mqtt === "undefined") {
        console.error("MQTT library not loaded.");
        return;
    }

    mqttClient = mqtt.connect(BROKER_URL, {
        clientId: "principal_dashboard_" + Math.random().toString(16).slice(2, 10),
        clean: true,
        reconnectPeriod: 3000,
        connectTimeout: 10000
    });

    mqttClient.on("connect", () => {
        console.log("Connected to MQTT broker");

        mqttClient.subscribe(STATUS_TOPIC, error => {
            if (error) {
                console.error("Subscription failed:", error);
            } else {
                console.log("Subscribed to classroom status topics");
            }
        });
    });

    mqttClient.on("message", (topic, message) => {
        try {
            const data = JSON.parse(message.toString());
            const match = topic.match(/classroom\/(\d+)$/);

            if (!match) return;

            const roomNumber = Number(match[1]);

            if (roomNumber < 1 || roomNumber > TOTAL_ROOMS) return;

            updateClassroom(roomNumber, data);
        } catch (error) {
            console.error("Invalid MQTT message:", error);
        }
    });

    mqttClient.on("error", error => {
        console.error("MQTT error:", error);
    });

    mqttClient.on("offline", () => {
        console.log("MQTT client offline");
    });

    mqttClient.on("reconnect", () => {
        console.log("Trying to reconnect to MQTT...");
    });
}

// Receive and display ESP32 data
function updateClassroom(room, data) {
    const oldStatus = previousStatus[room];

    classroomData[room] = data;
    receivedAt[room] = Date.now();

    const subject = data.currentClass || "No active class";
    const faculty = data.faculty || "--";
    const status = data.status || "UNKNOWN";
    const nextClass = data.nextClass || "--";

    const subjectElement = document.getElementById(`subject-${room}`);
    const facultyElement = document.getElementById(`faculty-${room}`);
    const statusElement = document.getElementById(`status-${room}`);
    const nextElement = document.getElementById(`next-${room}`);

    if (subjectElement) subjectElement.textContent = subject;
    if (facultyElement) facultyElement.textContent = faculty;
    if (statusElement) statusElement.textContent = status;
    if (nextElement) nextElement.textContent = nextClass;

    previousStatus[room] = status;

    if (status === "COMPLETED" && oldStatus !== "COMPLETED") {
        showNotification(`Class completed in Classroom ${room}`);
    }

    updateCountdowns();
    updateStatistics();
}

// Countdown display
function updateCountdowns() {
    for (let room = 1; room <= TOTAL_ROOMS; room++) {
        const data = classroomData[room];
        const element = document.getElementById(`time-${room}`);

        if (!data || !element) continue;

        let seconds = Number(data.remainingSeconds || 0);

        // Estimate countdown between ESP32 updates
        if (receivedAt[room] && seconds > 0) {
            const elapsed = Math.floor((Date.now() - receivedAt[room]) / 1000);
            seconds = Math.max(0, seconds - elapsed);
        }

        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;

        element.textContent =
            `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
    }
}

setInterval(updateCountdowns, 1000);

// Dashboard statistics
function updateStatistics() {
    let active = 0;
    let upcoming = 0;

    for (let room = 1; room <= TOTAL_ROOMS; room++) {
        const data = classroomData[room];
        if (!data) continue;

        if (data.status === "ACTIVE") active++;

        if (
            data.status === "ACTIVE" &&
            Number(data.remainingSeconds) <= 300 &&
            Number(data.remainingSeconds) > 0
        ) {
            upcoming++;
        }
    }

    const totalElement = document.getElementById("totalRooms");
    const activeElement = document.getElementById("activeClasses");
    const availableElement = document.getElementById("availableRooms");
    const alertElement = document.getElementById("upcomingAlerts");

    if (totalElement) totalElement.textContent = TOTAL_ROOMS;
    if (activeElement) activeElement.textContent = active;
    if (availableElement) availableElement.textContent = TOTAL_ROOMS - active;
    if (alertElement) alertElement.textContent = upcoming;
}

// Assign timetable from website to ESP32
function assignTimetable() {
    if (!mqttClient || !mqttClient.connected) {
        alert("MQTT is not connected. Please wait and try again.");
        return;
    }

    const room = document.getElementById("roomSelect")?.value;
    const subject = document.getElementById("subjectInput")?.value.trim();
    const faculty = document.getElementById("facultyInput")?.value.trim();
    const startTime = document.getElementById("startTime")?.value;
    const endTime = document.getElementById("endTime")?.value;

    if (!room || !subject || !faculty || !startTime || !endTime) {
        alert("Please fill in all timetable details.");
        return;
    }

    if (endTime <= startTime) {
        alert("End time must be later than start time.");
        return;
    }

    const payload = {
        command: "ASSIGN_TIMETABLE",
        classroom: `Classroom ${room}`,
        roomNumber: Number(room),
        subject: subject,
        faculty: faculty,
        startTime: startTime,
        endTime: endTime
    };

    const topic = COMMAND_TOPIC + room;

    mqttClient.publish(
        topic,
        JSON.stringify(payload),
        { qos: 0, retain: false },
        error => {
            if (error) {
                alert("Unable to send timetable.");
                console.error(error);
            } else {
                alert(`Timetable sent to Classroom ${room}.`);
            }
        }
    );
}

// Notifications
function showNotification(message) {
    const container = document.getElementById("alert-container");
    if (!container) return;

    const alertItem = document.createElement("div");
    alertItem.className = "alert-item";
    alertItem.textContent = message;
    container.prepend(alertItem);

    // Browser notification, if permission is granted
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Smart Classroom Alert", { body: message });
    }
}

function testAlert() {
    showNotification("This is a test alert from the Principal Dashboard.");
}

function viewClassroom(room) {
    const data = classroomData[room];

    if (!data) {
        alert(`No data received from Classroom ${room} yet.`);
        return;
    }

    alert(
        `Classroom ${room}\n` +
        `Subject: ${data.currentClass || "No active class"}\n` +
        `Faculty: ${data.faculty || "--"}\n` +
        `Status: ${data.status || "--"}\n` +
        `Next class: ${data.nextClass || "--"}`
    );
}

// Start dashboard
document.addEventListener("DOMContentLoaded", () => {
    createClassroomCards();
    populateRoomSelector();
    connectMQTT();

    if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
    }
});

