
const TOTAL_ROOMS = 10;

const BROKER_URL = "wss://broker.hivemq.com:8884/mqtt";
const STATUS_TOPIC = "smartclassroom/demo/classroom/+";

let mqttClient;
const classroomData = {};
const receivedAt = {};
const previousClass = {};

function createClassroomCards() {
    const container = document.getElementById("classroom-container");
    if (!container) return;

    container.innerHTML = "";

    for (let room = 1; room <= TOTAL_ROOMS; room++) {
        container.insertAdjacentHTML("beforeend", `
            <div class="classroom-card" id="room-${room}">
                <h3>Classroom ${room}</h3>
                <p>Subject: <span id="subject-${room}">Waiting for data</span></p>
                <p>Faculty: <span id="faculty-${room}">--</span></p>
                <p>Status: <span id="status-${room}">OFFLINE</span></p>
                <p>Period: <span id="period-${room}">--</span></p>
                <p>Time remaining: <span id="time-${room}">--</span></p>
                <hr>
                <p>Next subject: <span id="next-${room}">--</span></p>
                <p>Next faculty: <span id="next-faculty-${room}">--</span></p>
                <p>Next period: <span id="next-period-${room}">--</span></p>
                <button onclick="viewClassroom(${room})">View details</button>
            </div>
        `);
    }

    updateStatistics();
}

function connectMQTT() {
    if (typeof mqtt === "undefined") {
        console.error("MQTT library is not loaded.");
        return;
    }

    mqttClient = mqtt.connect(BROKER_URL, {
        clientId: "principal_dashboard_" +
            Math.random().toString(16).slice(2, 10),
        clean: true,
        reconnectPeriod: 3000,
        connectTimeout: 10000
    });

    mqttClient.on("connect", () => {
        console.log("Connected to MQTT broker");

        mqttClient.subscribe(STATUS_TOPIC, error => {
            if (error) {
                console.error("MQTT subscription error:", error);
            } else {
                console.log("Receiving automatic classroom updates");
            }
        });
    });

    mqttClient.on("message", (topic, message) => {
        try {
            const data = JSON.parse(message.toString());
            const match = topic.match(/classroom\/(\d+)$/);

            if (!match) return;

            const room = Number(match[1]);

            if (room < 1 || room > TOTAL_ROOMS) return;

            updateClassroom(room, data);
        } catch (error) {
            console.error("Invalid classroom message:", error);
        }
    });

    mqttClient.on("error", error => {
        console.error("MQTT error:", error);
    });

    mqttClient.on("offline", () => {
        console.log("MQTT disconnected");
    });
}

function updateClassroom(room, data) {
    const oldClass = previousClass[room];
    const newClass = data.currentClass || "No active class";
    const status = data.status || "UNKNOWN";

    classroomData[room] = data;
    receivedAt[room] = Date.now();

    setText(`subject-${room}`, newClass);
    setText(`faculty-${room}`, data.faculty || "--");
    setText(`status-${room}`, status);

    setText(
        `period-${room}`,
        data.startTime && data.endTime
            ? `${data.startTime} - ${data.endTime}`
            : "--"
    );

    setText(`next-${room}`, data.nextClass || "--");
    setText(`next-faculty-${room}`, data.nextFaculty || "--");

    setText(
        `next-period-${room}`,
        data.nextStartTime && data.nextEndTime
            ? `${data.nextStartTime} - ${data.nextEndTime}`
            : "--"
    );

    // Alert when a running period ends or changes
    if (
        oldClass &&
        oldClass !== newClass &&
        oldClass !== "No active class" &&
        oldClass !== "BREAK" &&
        (status === "ACTIVE" || status === "BREAK" || status === "COMPLETED")
    ) {
        showNotification(`Period ended in Classroom ${room}: ${oldClass}`);
    }

    previousClass[room] = newClass;

    updateCountdowns();
    updateStatistics();
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function updateCountdowns() {
    for (let room = 1; room <= TOTAL_ROOMS; room++) {
        const data = classroomData[room];
        if (!data) continue;

        let seconds = Number(data.remainingSeconds || 0);

        if (receivedAt[room] && seconds > 0) {
            const elapsed = Math.floor(
                (Date.now() - receivedAt[room]) / 1000
            );
            seconds = Math.max(0, seconds - elapsed);
        }

        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;

        setText(
            `time-${room}`,
            `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`
        );
    }
}

setInterval(updateCountdowns, 1000);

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

    setText("totalRooms", TOTAL_ROOMS);
    setText("activeClasses", active);
    setText("availableRooms", TOTAL_ROOMS - active);
    setText("upcomingAlerts", upcoming);
}

function showNotification(message) {
    const container = document.getElementById("alert-container");

    if (container) {
        const item = document.createElement("div");
        item.className = "alert-item";
        item.textContent = message;
        container.prepend(item);
    }

    if (
        "Notification" in window &&
        Notification.permission === "granted"
    ) {
        new Notification("Smart Classroom Alert", {
            body: message
        });
    }
}

function testAlert() {
    showNotification("Test alert from Principal Dashboard.");
}

function viewClassroom(room) {
    const data = classroomData[room];

    if (!data) {
        alert(`No data received from Classroom ${room}.`);
        return;
    }

    alert(
        `CLASSROOM ${room}\n\n` +
        `Subject: ${data.currentClass}\n` +
        `Faculty: ${data.faculty}\n` +
        `Status: ${data.status}\n` +
        `Period: ${data.startTime} - ${data.endTime}\n` +
        `Remaining: ${data.remainingSeconds} seconds\n\n` +
        `Next subject: ${data.nextClass}\n` +
        `Next faculty: ${data.nextFaculty}\n` +
        `Next period: ${data.nextStartTime} - ${data.nextEndTime}`
    );
}

document.addEventListener("DOMContentLoaded", () => {
    createClassroomCards();
    connectMQTT();

    if (
        "Notification" in window &&
        Notification.permission === "default"
    ) {
        Notification.requestPermission();
    }
});


