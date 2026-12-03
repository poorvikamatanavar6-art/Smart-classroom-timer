
let totalTime = 15;
let remainingTime = totalTime;
let timerInterval = null;
let isRunning = false;

let warning10Shown = false;
let warning2Shown = false;

const subjects = [
    "Control Systems",
    "Microcontrollers",
    "Digital Electronics",
    "Communication Systems",
    "Signal Processing"
];

let currentSubjectIndex = 0;

// Display countdown
function updateTimerDisplay() {
    let minutes = Math.floor(remainingTime / 60);
    let seconds = remainingTime % 60;

    document.getElementById("timer").textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

// Current digital clock
function updateClock() {
    document.getElementById("currentClock").textContent =
        new Date().toLocaleTimeString();
}

setInterval(updateClock, 1000);
updateClock();

// Update subject information
function updateSubjects() {
    document.getElementById("subject").textContent =
        subjects[currentSubjectIndex];

    document.getElementById("nextSubject").textContent =
        subjects[(currentSubjectIndex + 1) % subjects.length];
}

updateSubjects();

// Sound notification
function playAlert() {
    const AudioContext =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioContext) return;

    const audio = new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.frequency.value = 800;
    gain.gain.value = 0.2;

    oscillator.start();

    oscillator.stop(audio.currentTime + 0.5);

    oscillator.onended = () => audio.close();
}

// Display notification
function showNotification(message) {
    document.getElementById("notification").textContent = message;
    playAlert();
}

// Start timer
function startTimer() {
    if (isRunning || remainingTime <= 0) return;

    isRunning = true;

    document.getElementById("status").textContent = "Class Running";

    timerInterval = setInterval(() => {

        remainingTime--;
        updateTimerDisplay();

        if (remainingTime === 10 && !warning10Shown) {
            warning10Shown = true;
            showNotification("Alert! 10 minutes remaining.");
        }

        if (remainingTime === 2 && !warning2Shown) {
            warning2Shown = true;
            showNotification("Alert! Only 2 minutes remaining.");
        }

        if (remainingTime <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            isRunning = false;

            document.getElementById("status").textContent =
                "Period Completed";

            showNotification("Period Completed! Please change the class.");

            currentSubjectIndex =
                (currentSubjectIndex + 1) % subjects.length;

            updateSubjects();
        }

    }, 1000);
}

// Pause timer
function pauseTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    isRunning = false;

    document.getElementById("status").textContent = "Class Paused";
}

// Reset timer
function resetTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    isRunning = false;

    remainingTime = totalTime;
    warning10Shown = false;
    warning2Shown = false;

    updateTimerDisplay();

    document.getElementById("status").textContent =
        "Ready to Start";

    document.getElementById("notification").textContent =
        "Timer reset successfully.";
}

// Initial display
updateTimerDisplay();

// =====================================
// MULTIPLE CLASSROOM MANAGEMENT
// =====================================

let classrooms = [];

function addNewClassroom() {

    const classroomInput = document.getElementById("classroomName");
    const teacherInput = document.getElementById("teacherName");
    const subjectInput = document.getElementById("subjectName");

    if (!classroomInput || !teacherInput || !subjectInput) {
        alert("Classroom input fields are not connected yet.");
        return;
    }

    const classroom = classroomInput.value.trim();
    const teacher = teacherInput.value.trim();
    const subject = subjectInput.value.trim();

    if (!classroom || !teacher || !subject) {
        alert("Please enter all classroom details.");
        return;
    }

    const alreadyExists = classrooms.some(c =>
        c.classroom.toLowerCase() === classroom.toLowerCase()
    );

    if (alreadyExists) {
        alert("This classroom is already registered.");
        return;
    }

    classrooms.push({
        classroom: classroom,
        teacher: teacher,
        subject: subject,
        status: "Ready"
    });

    displayClassrooms();

    classroomInput.value = "";
    teacherInput.value = "";
    subjectInput.value = "";

    alert("Classroom registered successfully!");
}

// Display registered classrooms

function displayClassrooms() {

    const table = document.getElementById("classroomTable");

    if (!table) {
        alert("Classroom table not found.");
        return;
    }

    table.innerHTML = "";

    classrooms.forEach(c => {

        const row = document.createElement("tr");

        [c.classroom, c.teacher, c.subject, c.status]
        .forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        table.appendChild(row);

    });
}
