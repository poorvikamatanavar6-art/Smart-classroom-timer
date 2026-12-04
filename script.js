
const MQTT_BROKER = "wss://broker.hivemq.com:8884/mqtt";
const MQTT_TOPIC = "smartclassroom/demo/classroom/+";

const classrooms = {};
const previousSubjects = {};

let mqttClient;

const classroomContainer =
    document.getElementById("classroom-container");

const alertContainer =
    document.getElementById("alert-container");

function escapeHTML(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function connectMQTT() {

    mqttClient = mqtt.connect(MQTT_BROKER, {
        reconnectPeriod: 3000,
        connectTimeout: 30000,
        clean: true
    });

    mqttClient.on("connect", () => {

        console.log("MQTT Connected");

        mqttClient.subscribe(MQTT_TOPIC, error => {

            if (error) {
                console.error("Subscription error:", error);
            } else {
                console.log("Subscribed to all 10 classrooms");
                addAlert("Dashboard connected successfully.", "success");
            }

        });

    });

    mqttClient.on("message", (topic, message) => {

        try {

            const data = JSON.parse(message.toString());

            // Get room number from JSON or MQTT topic
            const topicRoom = Number(topic.split("/").pop());

            const roomNumber = Number(
                data.roomNumber || data.classroom || topicRoom
            );

            if (roomNumber < 1 || roomNumber > 10) {
                return;
            }

            updateClassroom(data, roomNumber);

        } catch (error) {
            console.error("Message error:", error);
        }

    });

    mqttClient.on("error", error => {
        console.error("MQTT Error:", error);
    });

}

function updateClassroom(data, roomNumber) {

    const room = {

        roomNumber: roomNumber,

        currentClass: data.currentClass || "--",
        faculty: data.faculty || "--",

        status: data.status || "WAITING",

        startTime: data.startTime || "--",
        endTime: data.endTime || "--",

        nextClass: data.nextClass || "--",
        nextFaculty: data.nextFaculty || "--",

        nextStartTime: data.nextStartTime || "--",
        nextEndTime: data.nextEndTime || "--",

        remainingSeconds: Math.max(
            0,
            Number(data.remainingSeconds || 0)
        )

    };

    const oldSubject = previousSubjects[roomNumber];

    if (
        oldSubject !== undefined &&
        oldSubject !== room.currentClass &&
        room.currentClass !== "--"
    ) {

        addAlert(
            `Classroom ${roomNumber}: ${room.currentClass} started.`,
            "info"
        );

    }

    previousSubjects[roomNumber] = room.currentClass;

    classrooms[roomNumber] = room;

    renderClassrooms();
    updateStatistics();

}

function renderClassrooms() {

    if (!classroomContainer) return;

    let html = "";

    for (let i = 1; i <= 10; i++) {

        const room = classrooms[i];

        if (!room) {

            html += `
                <div class="classroom-card">
                    <h3>Classroom ${i}</h3>
                    <p>Status:
                        <span class="status waiting">
                            Not Connected
                        </span>
                    </p>
                    <p>Subject: --</p>
                    <p>Faculty: --</p>
                    <p>Next Class: --</p>
                </div>
            `;

            continue;
        }

        const status = String(room.status).toUpperCase();

        let statusClass = "waiting";
        let statusText = "Waiting";

        if (status === "ONGOING") {
            statusClass = "active";
            statusText = "Class Ongoing";
        } else if (status === "BREAK") {
            statusClass = "break";
            statusText = "Break";
        } else if (status === "COMPLETED") {
            statusClass = "completed";
            statusText = "Completed";
        }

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
                    <strong>${escapeHTML(room.currentClass)}</strong>
                </p>

                <p>
                    Faculty:
                    ${escapeHTML(room.faculty)}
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
                    <strong>
                        ${formatCountdown(room.remainingSeconds)}
                    </strong>
                </p>

                <hr>

                <h4>Next Class</h4>

                <p>
                    Subject:
                    ${escapeHTML(room.nextClass)}
                </p>

                <p>
                    Faculty:
                    ${escapeHTML(room.nextFaculty)}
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

function formatCountdown(seconds) {

    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(secs).padStart(2, "0")
    );

}

function updateStatistics() {

    const activeClasses = Object.values(classrooms).filter(
        room => room.status === "ONGOING"
    ).length;

    const availableRooms = 10 - activeClasses;

    const upcomingClasses = Object.values(classrooms).filter(
        room => room.nextClass !== "--"
    ).length;

    setText("totalRooms", 10);
    setText("activeClasses", activeClasses);
    setText("availableRooms", availableRooms);
    setText("upcomingAlerts", upcomingClasses);

}

function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }

}

function addAlert(message, type = "info") {

    if (!alertContainer) {
        console.log(message);
        return;
    }

    const alert = document.createElement("div");

    alert.className = `alert ${type}`;
    alert.textContent = message;

    alertContainer.prepend(alert);

    while (alertContainer.children.length > 10) {
        alertContainer.removeChild(
            alertContainer.lastElementChild
        );
    }

}

function testAlert() {

    addAlert(
        "Test notification: Smart classroom system is working!",
        "success"
    );

}

function viewClassroomDetails(roomNumber) {

    const room = classrooms[roomNumber];

    if (!room) {
        alert("Classroom is not connected.");
        return;
    }

    alert(
        `CLASSROOM ${roomNumber}\n\n` +
        `Subject: ${room.currentClass}\n` +
        `Faculty: ${room.faculty}\n` +
        `Status: ${room.status}\n` +
        `Start: ${room.startTime}\n` +
        `End: ${room.endTime}\n` +
        `Next Class: ${room.nextClass}\n` +
        `Next Faculty: ${room.nextFaculty}`
    );

}

// Countdown display
setInterval(() => {

    let updated = false;

    Object.values(classrooms).forEach(room => {

        if (room.remainingSeconds > 0) {
            room.remainingSeconds--;
            updated = true;
        }

    });

    if (updated) {
        renderClassrooms();
    }

}, 1000);

// Start dashboard
document.addEventListener("DOMContentLoaded", () => {

    renderClassrooms();
    updateStatistics();
    connectMQTT();

});




