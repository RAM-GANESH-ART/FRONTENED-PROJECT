let allQuestions = [];
let quizQuestions = [];
let currentIndex = 0;
let score = 0;
let userAnswers = {};
let userInfo = null;

function handleLogin(event) {
  event.preventDefault();

  const username = document.getElementById("username").value.trim();
  const rollNumber = document.getElementById("roll-number").value.trim();

  userInfo = { username, rollNumber };
  document.getElementById("login-section").style.display = "none";
  document.getElementById("quiz-section").style.display = "block";
  document.getElementById("user-display").textContent = username;

  loadQuestions();
}

async function loadQuestions() {
  try {
    const response = await fetch("questions.json");
    if (!response.ok) throw new Error("error fetching questions.json");
    allQuestions = await response.json();

    if (!Array.isArray(allQuestions)) {
      throw new Error("Questions data is not an array!");
    }

    const validQuestions = allQuestions.filter(q => q && q.options && Array.isArray(q.options) && q.options.length > 0);
    quizQuestions = [...validQuestions].sort(() => Math.random() - 0.5).slice(0, 15);

    if (quizQuestions.length === 0) {
      alert("No valid questions found!");
      return;
    }

    showQuestion();
  } catch (error) {
    alert("Error loading questions");
    console.error("Full error:", error);
    console.error("Questions data:", allQuestions);
  }
}

function showQuestion() {
  if (currentIndex >= quizQuestions.length) {
    showResults();
    return;
  }

  const q = quizQuestions[currentIndex];
  if (!q) {
    alert(`Error: Question at index ${currentIndex} is null or undefined!`);
    console.error("Question data:", q);
    console.error("All quiz questions:", quizQuestions);
    return;
  }

  if (!q.options || !Array.isArray(q.options) || q.options.length === 0) {
    alert(`Error: Question "${q.question || 'Unknown'}" has no valid options!\nOptions: ${JSON.stringify(q.options)}`);
    console.error("Question with no options:", q);
    return;
  }

  document.getElementById("question-number").textContent = `Question ${currentIndex + 1} of ${quizQuestions.length}`;

  const optionsHTML = q.options.map((opt, i) => {
    if (opt === null || opt === undefined) {
      console.warn(`Option ${i} is null/undefined for question ${currentIndex}`);
      return '';
    }
    const escapedOpt = String(opt).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    return `
      <label class="list-group-item">
        <input type="radio" name="option" value="${i}" class="form-check-input me-2" ${userAnswers[currentIndex] === i ? 'checked' : ''}>
        ${escapedOpt}
      </label>
    `;
  }).filter(html => html !== '').join("");

  if (!optionsHTML) {
    alert(`Error: No valid options generated for question "${q.question || 'Unknown'}"!\nOriginal options: ${JSON.stringify(q.options)}`);
    console.error("Question with empty options HTML:", q);
    console.error("Options array:", q.options);
    return;
  }

  const escapedQuestion = String(q.question || 'Question').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  document.getElementById("quiz-container").innerHTML = `
    <h5 class="mb-3">${escapedQuestion}</h5>
    <div class="list-group">${optionsHTML}</div>
  `;

  document.getElementById("prev-btn").disabled = currentIndex === 0;

  if (currentIndex === quizQuestions.length - 1) {
    document.getElementById("next-btn").style.display = "none";
    document.getElementById("submit-btn").style.display = "inline-block";
  } else {
    document.getElementById("next-btn").style.display = "inline-block";
    document.getElementById("submit-btn").style.display = "none";
  }
}

function showResults() {
  score = 0;
  for (let i = 0; i < quizQuestions.length; i++) {
    if (userAnswers[i] === quizQuestions[i].answer) score++;
  }

  const percentage = Math.round((score / quizQuestions.length) * 100);
  let resultClass = percentage >= 80 ? "alert-success" : percentage >= 60 ? "alert-warning" : "alert-danger";
  const userDetails = userInfo ? `<p class="mb-2"><strong>Student:</strong> ${userInfo.username}</p><p class="mb-2"><strong>Roll Number:</strong> ${userInfo.rollNumber}</p>` : '';

  document.getElementById("quiz-container").innerHTML = `
    <div class="alert ${resultClass} text-center">
      <h4>Quiz Completed!</h4>
      ${userDetails}
      <hr>
      <p>Your Score: <strong>${score}/${quizQuestions.length}</strong></p>
      <p>Percentage: <strong>${percentage}%</strong></p>
      <button id="restart-btn" class="btn btn-primary mt-3">Restart Quiz</button>
    </div>
  `;

  document.getElementById("prev-btn").style.display = "none";
  document.getElementById("next-btn").style.display = "none";
  document.getElementById("submit-btn").style.display = "none";
  document.getElementById("restart-btn").addEventListener("click", restartQuiz);
}

function restartQuiz() {
  currentIndex = 0;
  score = 0;
  userAnswers = {};
  quizQuestions = [];
  loadQuestions();
  document.getElementById("prev-btn").style.display = "inline-block";
  document.getElementById("next-btn").style.display = "inline-block";
  document.getElementById("submit-btn").style.display = "none";
}

document.getElementById("next-btn").addEventListener("click", () => {
  const selected = document.querySelector("input[name='option']:checked");
  if (!selected) {
    alert("Please select an option before proceeding!");
    return;
  }
  userAnswers[currentIndex] = parseInt(selected.value);
  currentIndex++;
  if (currentIndex >= quizQuestions.length) showResults();
  else showQuestion();
});

document.getElementById("prev-btn").addEventListener("click", () => {
  const selected = document.querySelector("input[name='option']:checked");
  if (selected) userAnswers[currentIndex] = parseInt(selected.value);
  if (currentIndex > 0) {
    currentIndex--;
    showQuestion();
  }
});

document.getElementById("submit-btn").addEventListener("click", () => {
  const selected = document.querySelector("input[name='option']:checked");
  if (!selected) {
    alert("Please select an option for this question before submitting!");
    return;
  }
  userAnswers[currentIndex] = parseInt(selected.value);

  const unanswered = [];
  for (let i = 0; i < quizQuestions.length; i++) {
    if (userAnswers[i] === undefined) unanswered.push(i + 1);
  }

  if (unanswered.length > 0) {
    if (confirm(`You have ${unanswered.length} unanswered question(s). Do you want to submit anyway?`)) {
      showResults();
    }
  } else {
    showResults();
  }
});

document.addEventListener("keydown", (e) => {
  if (document.getElementById("quiz-section").style.display === "none") return;
  if (e.target.tagName === "INPUT" && e.target.type === "radio" && e.key === "Enter") {
    e.preventDefault();
    document.getElementById("next-btn").style.display !== "none"
      ? document.getElementById("next-btn").click()
      : document.getElementById("submit-btn").click();
  }
  if (e.key === "ArrowLeft" && currentIndex > 0) document.getElementById("prev-btn").click();
  if (e.key === "ArrowRight" && currentIndex < quizQuestions.length - 1) document.getElementById("next-btn").click();
});

document.getElementById("login-form").addEventListener("submit", handleLogin);
