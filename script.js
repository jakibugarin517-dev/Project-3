/* ==============================================================
   timed typing test
   made by: Jaki Burgarin
   gluttonous amount of comments in here lol, but its all so i
   dont get lost later
   ============================================================== */

// ---------- grabbing everything from the page ----------
const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const originTextElement = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");
const wpmDisplay = document.querySelector("#wpm");
const errorDisplay = document.querySelector("#errors");
const topScoresList = document.querySelector("#top-scores");

// ---------- the paragraphs (need at least 5, i did 6 cuz why not) ----------
// kept them all around the same length so one run isnt way harder than another
// and so the "fastest time" thing is actually fair
const paragraphs = [
    "The quick brown fox jumps over the lazy dog while the sun sets slowly behind the hills, painting the whole sky in shades of orange and pink.",
    "Learning to code takes patience and a lot of practice, but every small bug you fix makes you a little bit better than you were yesterday.",
    "A good cup of coffee in the morning can turn a slow and sleepy day into a productive one, especially when there is music playing softly.",
    "The old library on the corner was always quiet, filled with dusty books and warm yellow lamps that made every visitor want to stay longer.",
    "Rain tapped against the window all night long, and by morning the streets were shining and the air smelled fresh like a brand new start.",
    "Building a small game from scratch is hard work, but nothing feels better than seeing your first idea finally move around on the screen."
];

// ---------- variables that change while the test runs ----------
let currentText = "";        // the paragraph we are typing right now
let lastIndex = -1;          // remembers the last paragraph so we dont get the same one twice
let timerInterval = null;    // holds the setInterval so we can stop it later
let startTime = 0;           // when the user hit their first key (ms)
let timerRunning = false;    // true after the first key, false on reset / finish
let errorCount = 0;          // mistakes this session
let wasCorrect = true;       // was the PREVIOUS input correct? (used so one typo isnt counted 50 times)
let testFinished = false;    // locks stuff after u win

const SCORES_KEY = "typingTestTopScores"; // localStorage key
const MAX_SCORES = 3;                     // top three only


// Add leading zero to numbers 9 or below (purely for aesthetics):
function leadingZero(time) {
    return time <= 9 ? "0" + time : time;
}

// turns milliseconds into the 00:00:00 string (min:sec:hundredths)
function formatTime(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor(ms / 1000) % 60;
    const hundredths = Math.floor(ms / 10) % 100;
    return leadingZero(minutes) + ":" + leadingZero(seconds) + ":" + leadingZero(hundredths);
}

// wpm formula from the assignment: (characters / 5) / (seconds / 60)
function calculateWPM(characters, ms) {
    const seconds = ms / 1000;
    if (seconds <= 0) return 0; // dont divide by zero lol
    return Math.round((characters / 5) / (seconds / 60));
}


// Run a standard minute/second/hundredths timer:
// using Date.now() instead of just adding 1 every tick, setInterval drifts and this way the time stays legit
function runTimer() {
    const elapsed = Date.now() - startTime;
    theTimer.innerHTML = formatTime(elapsed);

    // live wpm, based on what u have typed so far
    wpmDisplay.innerHTML = calculateWPM(testArea.value.length, elapsed);
}


// ---------- border color stuff ----------
// wipes the old state first so we never have 2 classes fighting
function setBorderState(state) {
    testWrapper.classList.remove("state-typing", "state-error", "state-done");
    if (state) {
        testWrapper.classList.add("state-" + state); // no state = back to default grey
    }
}


// Match the text entered with the provided text on the page:
function spellCheck() {
    const typed = testArea.value;

    // nothing typed (like they deleted it all) = back to grey
    if (typed.length === 0) {
        setBorderState(null);
        wasCorrect = true;
        return;
    }

    // exact match with the WHOLE paragraph = we won
    if (typed === currentText) {
        finishTest();
        return;
    }

    // check if what they typed is the start of the paragraph
    const originSoFar = currentText.substring(0, typed.length);
    const isCorrect = typed === originSoFar;

    if (isCorrect) {
        setBorderState("typing"); // blue
    } else {
        setBorderState("error");  // orange/red

        // only count a NEW mistake (went from correct -> wrong), so holding a wrong
        // letter or typing more wrong stuff after doesnt rack up a million errors
        if (wasCorrect) {
            errorCount++;
            errorDisplay.innerHTML = errorCount;
        }
    }

    wasCorrect = isCorrect;
}


// Start the timer:
function startTimer(event) {
    if (timerRunning || testFinished) return; // only start once per run

    // dont start the clock on shift / ctrl / tab / arrows etc, only real typing keys
    const ignoredKeys = ["Shift", "Control", "Alt", "Meta", "CapsLock", "Tab", "Escape", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (event && ignoredKeys.includes(event.key)) return;

    timerRunning = true;
    startTime = Date.now();
    timerInterval = setInterval(runTimer, 10); // 10ms = hundredths of a second
}


// ---------- finishing the test ----------
function finishTest() {
    clearInterval(timerInterval);
    timerRunning = false;
    testFinished = true;

    const elapsed = Date.now() - startTime;
    theTimer.innerHTML = formatTime(elapsed);
    wpmDisplay.innerHTML = calculateWPM(currentText.length, elapsed); // final wpm uses the full paragraph

    setBorderState("done"); // green!!
    testArea.disabled = true; // cant keep typing after you win

    saveScore({
        time: elapsed,
        wpm: calculateWPM(currentText.length, elapsed),
        errors: errorCount
    });
}


// ---------- localStorage (top 3 scores) ----------
// try/catch cuz localStorage can be blocked (private browsing etc) and i dont want the whole app to die
function loadScores() {
    try {
        const saved = JSON.parse(localStorage.getItem(SCORES_KEY));
        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        return [];
    }
}

function saveScore(newScore) {
    const scores = loadScores();
    scores.push(newScore);

    // fastest (smallest time) first, then keep only the top 3
    scores.sort(function (a, b) {
        return a.time - b.time;
    });
    const topThree = scores.slice(0, MAX_SCORES);

    try {
        localStorage.setItem(SCORES_KEY, JSON.stringify(topThree));
    } catch (error) {
        // couldnt save, oh well, still show it for this visit
    }

    // pass the new score in so we can highlight it if it made the list
    displayScores(topThree, newScore);
}

function displayScores(scores, newScore) {
    topScoresList.innerHTML = ""; // clear the old list first

    if (scores.length === 0) {
        topScoresList.innerHTML = '<li class="empty">no scores yet, go type something!</li>';
        return;
    }

    scores.forEach(function (score) {
        const item = document.createElement("li");
        item.textContent = formatTime(score.time) + "  |  " + score.wpm + " WPM  |  " + score.errors + " errors";

        // highlight the run that just happened (same object values = same run)
        if (newScore && score.time === newScore.time && score.wpm === newScore.wpm && score.errors === newScore.errors) {
            item.classList.add("new-score");
        }
        topScoresList.appendChild(item);
    });
}


// ---------- random paragraph ----------
function pickRandomParagraph() {
    let index;
    // keep rerolling until its different from last time (so start over actually changes it)
    do {
        index = Math.floor(Math.random() * paragraphs.length);
    } while (index === lastIndex && paragraphs.length > 1);

    lastIndex = index;
    currentText = paragraphs[index];
    originTextElement.textContent = currentText; // textContent so nothing weird gets parsed as html
}


// Reset everything:
function reset() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;
    testFinished = false;
    errorCount = 0;
    wasCorrect = true;

    testArea.value = "";
    testArea.disabled = false; // unlock it again after a finished run
    theTimer.innerHTML = "00:00:00";
    wpmDisplay.innerHTML = 0;
    errorDisplay.innerHTML = 0;
    setBorderState(null); // back to grey

    pickRandomParagraph(); // new text every time
    testArea.focus();      // so u can just start typing right away
}


// Event listeners for keyboard input and the reset button:
// keydown starts the clock (fires the instant u hit a key), input checks the text
// input is better than keyup cuz it also catches backspace, cut, and stuff like that
testArea.addEventListener("keydown", startTimer);
testArea.addEventListener("input", spellCheck);
resetButton.addEventListener("click", reset);

// no pasting the answer in, thats cheating lol
testArea.addEventListener("paste", function (event) {
    event.preventDefault();
});


// ---------- stuff that runs when the page loads ----------
pickRandomParagraph();                // first paragraph
displayScores(loadScores(), null);    // show whatever top 3 was saved from before
