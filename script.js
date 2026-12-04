
/* ==========================================
   SMART CLASSROOM MANAGEMENT SYSTEM
   PRINCIPAL DASHBOARD + WOKWI ESP32
   TWO-WAY MQTT COMMUNICATION
   ========================================== */

// 1. CONFIGURATION

const TOTAL_ROOMS = 10;

const MQTT_BROKER = "wss://broker.hivemq.com:8884/mqtt";

const MQTT_OPTIONS = {
    reconnectPeriod: 3000,
    connectTimeout: 10000,
    clientId: "principal-dashboard-" +
        Math.random().toString(16).slice(2, 10)
};

// MQTT TOPICS

const CLASSROOM_TOPIC =
    "smartclassroom/demo/classroom/+";

const COMMAND_TOPIC =
    "smartclassroom/demo/command/";

const classroomData = {};

let mqttConnected = false;


// 2. CONNECT TO MQTT BROKER

const mqttClient = mqtt.connect(
    MQTT_BROKER,
    MQTT_OPTIONS
);

mqttClient.on("connect", function () {

    mqttConnected = true;

    console.log("MQTT Connected Successfully!");

    const subscriptions = [
        CLASSROOM_TOPIC
    ];

    mqttClient.subscribe(subscriptions, function (error) {

        if (error) {
            console.error("Subscription error:", error);
        } else {
            console.log("Subscribed to all classroom topics");
        }

    });

    updateConnectionStatus();

});

mqttClient.on("reconnect", function () {

    console.log("Reconnecting to MQTT...");

});

mqttClient.on("offline", function () {

    mqttConnected = false;

    console.log("MQTT Offline");

    updateConnectionStatus();

});

mqttClient.on("close", function () {

    mqttConnected = false;

    updateConnectionStatus();

});

mqttClient.on("error", function (error) {

    console.error("MQTT Error:", error);

});


// 3. HTML SAFETY

function safeText(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


// 4. FORMAT COUNTDOWN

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


// 5. INITIALIZE 10 CLASSROOMS

function initializeClassrooms() {

    const container =
        document.getElementById("classroom-container");

    if (!container) {

        console.error("Classroom container not found");

        return;

    }

    container.innerHTML = "";

    // Populate classroom selector

    const selector =
        document.getElementById("roomSelect");

    if (selector) {

        selector.innerHTML =
            '<option value="">Select Classroom</option>';

        for (let i = 1; i <= TOTAL_ROOMS; i++) {

            selector.innerHTML +=
                `<option value="${i}">Classroom ${i}</option>`;

        }

    }

    // Create classroom cards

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


// 6. RECEIVE DATA FROM ESP32

mqttClient.on("message", function (topic, message) {

    try {

        const data = JSON.parse(message.toString());

        const match =
            topic.match(/classroom\/(\d+)$/);

        if (!match) return;

        const roomNumber = Number(match[1]);

        if (roomNumber < 1 || roomNumber > TOTAL_ROOMS) {
            return;
        }

        const previousStatus =
            classroomData[roomNumber]?.status;

        classroomData[roomNumber] = {

            ...data,

            receivedAt: Date.now()

        };

        console.log(
            "Classroom " + roomNumber + " received:",
            data
        );

        displayClassroom(roomNumber);

        updateStatistics();

        // Completion notification

        if (
            String(data.status).toUpperCase() === "COMPLETED" &&
            String(previousStatus).toUpperCase() !== "COMPLETED"
        ) {

            showNotification(
                "Classroom " + roomNumber +
                " period completed!"
            );

        }

    } catch (error) {

        console.error("Invalid MQTT message:", error);

    }

});


// 7. DISPLAY CLASSROOM INFORMATION

function displayClassroom(roomNumber) {

    const data = classroomData[roomNumber];

    if (!data) return;

    const card = document.getElementById(
        "room-card-" + roomNumber
    );

    if (!card) return;

    const status =
        String(data.status || "UNKNOWN").toUpperCase();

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

    const faculty =
        data.faculty || "Not provided";

    card.innerHTML = `

        <div class="room-header">

            <h3>${safeText(data.classroom || "Classroom " + roomNumber)}</h3>

            <span class="status">
                ${safeText(status)}
            </span>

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
                ${mqttConnected ? "Connected" : "Disconnected"}
            </p>

        </div>

        <button onclick="viewClassroom(${roomNumber})">
            View Classroom
        </button>

    `;

}


// 8. UPDATE DASHBOARD STATISTICS

function updateStatistics() {

    let activeCount = 0;

    let alertCount = 0;

    for (let i = 1; i <= TOTAL_ROOMS; i++) {

        const data = classroomData[i];

        if (!data) continue;

        const elapsed =
            (Date.now() - data.receivedAt) / 1000;

        // Ignore stale classroom messages
        if (elapsed > 150) continue;

        const status =
            String(data.status || "").toUpperCase();

        if (
            status === "ACTIVE" ||
            status === "ONGOING"
        ) {

            activeCount++;

        }

        const remaining =
            Number(data.remainingSeconds || 0) - elapsed;

        if (remaining > 0 && remaining <= 300) {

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


// 9. VIEW CLASSROOM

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

        "Classroom: " + (data.classroom || roomNumber) +

        "\nSubject: " +
        (data.currentClass || data.subject || "--") +

        "\nNext Subject: " +
        (data.nextClass || "--") +

        "\nFaculty: " +
        (data.faculty || "--") +

        "\nStatus: " + data.status +

        "\nRemaining: " + formatCountdown(remaining)

    );

}


// 10. TIMETABLE ASSIGNMENT
// WEBSITE TO ESP32

function assignTimetable() {

    const room =
        document.getElementById("roomSelect").value;

    const subject =
        document.getElementById("subjectInput").value.trim();

    const faculty =
        document.getElementById("facultyInput").value.trim();

    const startTime =
        document.getElementById("startTime").value;

    const endTime =
        document.getElementById("endTime").value;

    if (!room || !subject || !faculty ||
        !startTime || !endTime) {

        alert("Please fill all timetable details.");

        return;

    }

    if (endTime <= startTime) {

        alert("End time must be after start time.");

        return;

    }

    if (!mqttConnected) {

        alert("MQTT is disconnected. Please try again.");

        return;

    }

    const timetable = {

        command: "ASSIGN_TIMETABLE",

        classroom: "Classroom " + room,

        roomNumber: Number(room),

        subject: subject,

        faculty: faculty,

        startTime: startTime,

        endTime: endTime

    };

    const topic =
        COMMAND_TOPIC + room;

    mqttClient.publish(

        topic,

        JSON.stringify(timetable),

        { qos: 0, retain: true },

        function (error) {

            if (error) {

                alert("Timetable sending failed!");

                console.error(error);

            } else {

                alert(
                    "Timetable successfully sent to Classroom " + room
                );

                console.log("Timetable published:", timetable);

            }

        }

    );

}


// 11. CLASSROOM NOTIFICATIONS

function showNotification(message) {

    const container =
        document.getElementById("alert-container");

    if (!container) return;

    const alertBox =
        document.createElement("p");

    alertBox.textContent =
        message;

    alertBox.className =
        "classroom-alert";

    container.prepend(alertBox);

    // Play notification sound if permitted

    playAlertSound();

}


// 12. ALERT SOUND

function playAlertSound() {

    try {

        const audio =
            new Audio(
                "https://actions.google.com/sounds/v1/alarms/beep_short.ogg"
            );

        audio.play().catch(function () {

            console.log("Browser sound permission required.");

        });

    } catch (error) {

        console.error("Sound error:", error);

    }

}


// 13. TEST ALERT

function testAlert() {

    showNotification(
        "Test Alert: Smart Classroom Dashboard is working!"
    );

}


// 14. MQTT CONNECTION STATUS

function updateConnectionStatus() {

    console.log(

        "MQTT Connection:",
        mqttConnected ? "CONNECTED" : "DISCONNECTED"

    );

}


// 15. AUTOMATIC COUNTDOWN REFRESH

setInterval(function () {

    for (let i = 1; i <= TOTAL_ROOMS; i++) {

        displayClassroom(i);

    }

    updateStatistics();

}, 1000);


// 16. START DASHBOARD

initializeClassrooms();

console.log(
    "Smart Classroom Dashboard Initialized Successfully!"
);

