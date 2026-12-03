
 // ==========================================
 // SMART CLASSROOM AUTOMATIC MANAGEMENT
 // 15-SECOND DEMO VERSION
 // ==========================================

// DEMO SETTINGS
const PERIOD_DURATION = 20;
const TOTAL_PERIODS = 5;

// SAMPLE SUBJECTS FOR 10 CLASSROOMS
const subjectsByRoom = [
    ["Mathematics", "Digital Electronics", "Signals & Systems", "Microcontrollers", "Communication Systems"],
    ["Python Programming", "Mathematics", "Analog Electronics", "Computer Networks", "VLSI Design"],
    ["Control Systems", "Microprocessors", "Mathematics", "Digital Electronics", "Embedded Systems"],
    ["Communication Systems", "Signals & Systems", "Python Programming", "Mathematics", "Analog Electronics"],
    ["VLSI Design", "Control Systems", "Microcontrollers", "Computer Networks", "Mathematics"],
    ["Analog Electronics", "Embedded Systems", "Digital Electronics", "Signals & Systems", "Python Programming"],
    ["Computer Networks", "VLSI Design", "Mathematics", "Control Systems", "Microprocessors"],
    ["Microcontrollers", "Communication Systems", "Embedded Systems", "Analog Electronics", "Digital Electronics"],
    ["Signals & Systems", "Python Programming", "Computer Networks", "VLSI Design", "Control Systems"],
    ["Microprocessors", "Mathematics", "Communication Systems", "Embedded Systems", "Microcontrollers"]
];

// SAMPLE FACULTY NAMES
const facultyNames = [
    "Dr. Anil Kumar",
    "Prof. Meera Rao",
    "Dr. Rajesh Patil",
    "Prof. Kavya Shetty",
    "Dr. Suresh Naik",
    "Prof. Divya Kulkarni",
    "Dr. Manjunath Hegde",
    "Prof. Priya Sharma",
    "Dr. Arjun Rao",
    "Prof. Sneha Patil"
];

// DEMO START TIME
const demoStartTime = Date.now();

// CREATE PERIODS AUTOMATICALLY
const periods = [];

for (let i = 0; i < TOTAL_PERIODS; i++) {
    periods.push({
        number: i + 1,
        startSeconds: i * PERIOD_DURATION,
        endSeconds: (i + 1) * PERIOD_DURATION
    });
}

// CREATE 10 CLASSROOMS
const classrooms = [];

for (let i = 0; i < 10; i++) {

    const timetable = periods.map((period, j) => ({
        ...period,
        subject: subjectsByRoom[i][j],
        faculty: facultyNames[(i + j) % facultyNames.length]
    }));

    classrooms.push({
        id: i + 1,
        name: `Classroom ${101 + i}`,
        timetable
    });
}

// ALERT TRACKING
const classroomAlertStatus = {};

// FORMAT COUNTDOWN
function formatCountdown(seconds) {

    seconds = Math.max(0, Math.floor(seconds));

    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return (
        String(hours).padStart(2, "0") + ":" +
        String(mins).padStart(2, "0") + ":" +
        String(secs).padStart(2, "0")
    );
}

// FORMAT DEMO CLOCK TIME
function formatDemoTime(offsetSeconds) {

    const date = new Date(
        demoStartTime + offsetSeconds * 1000
    );

    return date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    });
}

// ADD CLASSROOM ALERT
function addClassroomAlert(room, message, type, alertKey) {

    const alertContainer =
        document.getElementById("alert-container");

    if (!alertContainer) return;

    if (classroomAlertStatus[alertKey]) return;

    classroomAlertStatus[alertKey] = true;

    const oldMessage = alertContainer.querySelector("p");

    if (oldMessage) {
        oldMessage.remove();
    }

    const alertItem = document.createElement("div");

    alertItem.className = `alert-item ${type}`;
    alertItem.textContent = `${room.name}: ${message}`;

    alertContainer.prepend(alertItem);

    // PLAY ALERT SOUND
    const audio = new Audio(
        "https://actions.google.com/sounds/v1/alarms/beep_short.ogg"
    );

    audio.play().catch(error => {
        console.log("Sound playback blocked:", error);
    });
}

// FIND CURRENT OR NEXT PERIOD
function getRoomState(room, elapsedSeconds) {

    for (let i = 0; i < room.timetable.length; i++) {

        const period = room.timetable[i];

        // ONGOING PERIOD
        if (
            elapsedSeconds >= period.startSeconds &&
            elapsedSeconds < period.endSeconds
        ) {

            return {
                period,
                status: "Ongoing",
                remainingSeconds:
                    period.endSeconds - elapsedSeconds,
                active: true
            };
        }

        // UPCOMING PERIOD
        if (elapsedSeconds < period.startSeconds) {

            return {
                period,
                status: "Scheduled",
                remainingSeconds:
                    period.startSeconds - elapsedSeconds,
                active: false
            };
        }
    }

    // ALL PERIODS COMPLETED
    return {
        period: room.timetable[room.timetable.length - 1],
        status: "Completed",
        remainingSeconds: 0,
        active: false
    };
}

// DISPLAY ALL CLASSROOMS
function displayClassrooms() {

    const container =
        document.getElementById("classroom-container");

    if (!container) {
        console.error("Classroom container not found!");
        return;
    }

    container.innerHTML = "";

    const elapsedSeconds =
        (Date.now() - demoStartTime) / 1000;

    let activeCount = 0;
    let upcomingAlertCount = 0;

    classrooms.forEach(room => {

        const state = getRoomState(room, elapsedSeconds);
        const period = state.period;

        const remaining = formatCountdown(
            state.remainingSeconds
        );

        if (state.active) {
            activeCount++;
        }

        // UPCOMING ALERT COUNT
        if (
            state.active &&
            state.remainingSeconds > 2 &&
            state.remainingSeconds <= 10
        ) {
            upcomingAlertCount++;
        }

        // CHECK EACH PERIOD FOR AUTOMATIC ALERTS
        room.timetable.forEach(p => {

            const timeLeft =
                p.endSeconds - elapsedSeconds;

            // 10-SECOND WARNING
            if (
                timeLeft <= 10 &&
                timeLeft > 2
            ) {
                addClassroomAlert(
                    room,
                    `Period ${p.number} ends in 10 seconds!`,
                    "warning",
                    `${room.id}-${p.number}-10sec`
                );
            }

            // 2-SECOND WARNING
            if (
                timeLeft <= 2 &&
                timeLeft > 0
            ) {
                addClassroomAlert(
                    room,
                    `Period ${p.number} ends in 2 seconds!`,
                    "danger",
                    `${room.id}-${p.number}-2sec`
                );
            }

            // CLASS ENDED ALERT
            if (timeLeft <= 0) {
                addClassroomAlert(
                    room,
                    `Period ${p.number} has ended!`,
                    "success",
                    `${room.id}-${p.number}-ended`
                );
            }
        });

        // DISPLAY CLASSROOM CARD
        const card = document.createElement("div");

        card.className = "classroom-card";

        card.innerHTML = `
            <div class="room-header">
                <h3>${room.name}</h3>
                <span class="status">${state.status}</span>
            </div>

            <div class="room-details">

                <p><strong>Subject:</strong>
                    ${period.subject}
                </p>

                <p><strong>Faculty:</strong>
                    ${period.faculty}
                </p>

                <p><strong>Period:</strong>
                    ${period.number}
                </p>

                <p><strong>Start:</strong>
                    ${formatDemoTime(period.startSeconds)}
                </p>

                <p><strong>End:</strong>
                    ${formatDemoTime(period.endSeconds)}
                </p>

                <p><strong>Remaining:</strong>
                    <span class="countdown">${remaining}</span>
                </p>

            </div>

            <button onclick="viewClassroom(${room.id})">
                View Classroom
            </button>
        `;

        container.appendChild(card);
    });

    // UPDATE DASHBOARD STATISTICS
    const totalRooms = document.getElementById("totalRooms");
    const activeClasses = document.getElementById("activeClasses");
    const availableRooms = document.getElementById("availableRooms");
    const upcomingAlerts = document.getElementById("upcomingAlerts");

    if (totalRooms) {
        totalRooms.textContent = classrooms.length;
    }

    if (activeClasses) {
        activeClasses.textContent = activeCount;
    }

    if (availableRooms) {
        availableRooms.textContent =
            classrooms.length - activeCount;
    }

    if (upcomingAlerts) {
        upcomingAlerts.textContent = upcomingAlertCount;
    }
}

// VIEW CLASSROOM DETAILS
function viewClassroom(id) {

    const room = classrooms.find(r => r.id === id);

    if (!room) return;

    const elapsedSeconds =
        (Date.now() - demoStartTime) / 1000;

    const state = getRoomState(room, elapsedSeconds);
    const period = state.period;

    alert(
        "Classroom: " + room.name +
        "\nSubject: " + period.subject +
        "\nFaculty: " + period.faculty +
        "\nPeriod: " + period.number +
        "\nStatus: " + state.status +
        "\nStart: " + formatDemoTime(period.startSeconds) +
        "\nEnd: " + formatDemoTime(period.endSeconds) +
        "\nRemaining: " + formatCountdown(state.remainingSeconds)
    );
}

// TEST ALERT BUTTON
function testAlert() {

    const room = classrooms[0];

    addClassroomAlert(
        room,
        "TEST ALERT - System working!",
        "warning",
        "test-" + Date.now()
    );
}

// AUTOMATIC TIMETABLE
function assignTimetable() {
    alert("The timetable is managed automatically by the system.");
}

// INITIALIZE SYSTEM
displayClassrooms();

// UPDATE EVERY SECOND
setInterval(displayClassrooms, 1000);
// ======================================
// MQTT CONNECTION - PRINCIPAL DASHBOARD
// ======================================

const mqttBroker = "wss://broker.hivemq.com:8884/mqtt";
const classroomTopic = "smartclassroom/demo/classroom1";

const mqttClient = mqtt.connect(mqttBroker);

mqttClient.on("connect", function () {
    console.log("Principal Dashboard connected to MQTT!");

    mqttClient.subscribe(classroomTopic, function (err) {
        if (err) {
            console.error("MQTT subscription failed:", err);
        } else {
            console.log("Subscribed to Classroom 1");
        }
    });
});

mqttClient.on("message", function (topic, message) {
    try {
        const data = JSON.parse(message.toString());

        console.log("LIVE CLASSROOM DATA:", data);

        console.log("Classroom:", data.classroom);
        console.log("Current Class:", data.currentClass);
        console.log("Next Class:", data.nextClass);
        console.log("Status:", data.status);
        console.log("Remaining Time:", data.remainingSeconds);

    } catch (error) {
        console.error("MQTT data error:", error);
    }
});

mqttClient.on("error", function (error) {
    console.error("MQTT connection error:", error);
});
