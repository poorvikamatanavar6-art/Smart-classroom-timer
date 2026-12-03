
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
