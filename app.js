"use strict";

(() => {
  const bank = window.QUESTION_BANK;
  const form = document.querySelector("#generator-form");
  const lessonPicker = document.querySelector("#lesson-picker");
  const lessonTrigger = document.querySelector("#lesson-trigger");
  const selectedLesson = document.querySelector("#selected-lesson");
  const selectedLessonHint = document.querySelector("#selected-lesson-hint");
  const lessonOptions = document.querySelector("#lesson-options");
  const statusMessage = document.querySelector("#status-message");
  const resultSection = document.querySelector("#result-section");
  const resultTitle = document.querySelector("#result-title");
  const output = document.querySelector("#test-output");
  const copyButton = document.querySelector("#copy-button");
  const copyFeedback = document.querySelector("#copy-feedback");
  const regenerateButton = document.querySelector("#regenerate-button");
  const quizCount = 3;
  const testCount = 7;
  const blueBackground = "[bgrf=#617891b9]";
  const paperBackground = "[bgrf=#fcf1df]";
  const darkBackground = "[bgrf=#25344fb9]";
  let selectedLessonId = "";

  function setStatus(message, isError) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("is-error", Boolean(isError));
  }

  function normalizeQuestion(value) {
    return value
      .toLocaleLowerCase("ru")
      .replace(/ё/g, "е")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  function isSelfAnsweringQuiz(question) {
    const answer = normalizeQuestion(question.answer || "");
    return answer.length > 2 && normalizeQuestion(question.question).includes(answer);
  }

  function shuffle(items) {
    const shuffled = items.slice();
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  }

  function chooseSpreadOut(pool, count, excludedQuestions) {
    const selected = [];
    const used = new Set(excludedQuestions);

    for (let section = 0; section < count; section += 1) {
      const start = Math.floor((section * pool.length) / count);
      const end = Math.floor(((section + 1) * pool.length) / count);
      const bucket = pool
        .slice(start, end)
        .filter((question) => !used.has(normalizeQuestion(question.question)));
      const candidate = shuffle(bucket)[0];

      if (candidate) {
        selected.push(candidate);
        used.add(normalizeQuestion(candidate.question));
      }
    }

    if (selected.length < count) {
      const remaining = shuffle(
        pool.filter((question) => !used.has(normalizeQuestion(question.question))),
      );
      selected.push(...remaining.slice(0, count - selected.length));
    }

    if (selected.length !== count) {
      throw new Error("В базе недостаточно разных вопросов для этого урока.");
    }

    return selected;
  }

  function renderQuestion(question, index, isQuiz) {
    const prompt = `[b]${index + 1}.[/b] ${question.question}`;
    if (isQuiz) {
      return `${prompt}\n${question.blankLine}`;
    }

    const options = question.options
      .map((option) => `${option.label}) ${option.text}`)
      .join("\n");
    return `${prompt}\n${options}`;
  }

  function buildTemplate(lesson, questions) {
    const lessonHeading = `Урок ${lesson.roman}: ${lesson.title}`;
    const questionText = questions
      .map((question, index) => renderQuestion(question.item, index, question.isQuiz))
      .join("\n\n");

    return `[divr=https://i.postimg.cc/tRK2sbCk/055a5be342cf3746d25ecefa87a56555.webp][hr][color=#6f4d38]
${blueBackground}
[/bgrf]${paperBackground}
[center][b][size=20]${lessonHeading}[/size][/b][/center]
[/bgrf]${blueBackground}
[/bgrf][font=Times]${darkBackground}
[center][img]https://psv4.userapi.com/s/v1/d2/XmOdlGYaXwiPg6BLHpx_ehBXTJi4pBhMQ7PYHKqZ7Qu5ntFEYV8Q1P1ddbTrnbYEc5PU4MBwOs76DwyA3omXul7F_LWHvbx4kaCXzKiIhj-V3bIKBy25SjTwKRfZO4VVgHtHhuyahGLl/IMG_6853.png[/img][/center]
[/bgrf]${blueBackground}
[/bgrf][center]${paperBackground}[table=0][tr][td]ᅠ[/td][/tr][tr][td]ᅠ[/td][td]ᅠᅠ[size=13]Высылай сразу всё одним сообщением [b]вместе с вопросами[/b] и указывай тему! Помни, что лучше [u]не[/u] писать буквы и [u]не[/u] стирать лишние ответы, а отмечать выбранные ответы. [b]Свои исправления ответов или дописывание деталей к ним не принимаются[/b], выбирай варианты строго из предложенных.

Необходимая информация есть в [url=https://docs.google.com/document/d/1FLnSYyZ6E922-kPw5inUd5PrvWKToKIJPEuVewpX_lc/edit?tab=t.7dfj6xjneodd]общих уроках[/url]. Очень советую всё перепроверять![/size]

${questionText}

[/td][td]ᅠ[/td][/tr][tr][td]ᅠ[/td][/tr][/table]
[/bgrf][/center]${blueBackground}
[/bgrf][/font][/color]
[hr][/divr]`;
  }

  function createTest() {
    const lesson = bank.lessons.find((item) => item.id === selectedLessonId);
    if (!lesson) {
      throw new Error("Выбери урок из списка.");
    }

    const quizPool = lesson.quiz.filter((question) => !isSelfAnsweringQuiz(question));
    if (quizPool.length < quizCount || lesson.tests.length < testCount) {
      throw new Error("Для выбранного урока недостаточно вопросов нужного типа.");
    }
    if (quizPool.some((question) => !question.blankLine)) {
      throw new Error("В базе не хватает строк-прочерков для вопросов викторины.");
    }

    const quizQuestions = chooseSpreadOut(quizPool, quizCount, []);
    const testQuestions = chooseSpreadOut(
      lesson.tests,
      testCount,
      quizQuestions.map((question) => normalizeQuestion(question.question)),
    );
    const questions = [
      ...quizQuestions.map((item) => ({ item, isQuiz: true })),
      ...testQuestions.map((item) => ({ item, isQuiz: false })),
    ];

    output.value = buildTemplate(lesson, questions);
    resultTitle.textContent = `Урок ${lesson.roman}: ${lesson.title}`;
    resultSection.classList.remove("result-entering");
    resultSection.hidden = false;
    void resultSection.offsetWidth;
    resultSection.classList.add("result-entering");
    copyFeedback.textContent = "";
    setStatus("Готово — тест можно скопировать и отправить.", false);
  }

  async function copyTest() {
    if (!output.value) {
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(output.value);
      } else {
        output.focus();
        output.select();
        const copied = document.execCommand("copy");
        output.setSelectionRange(0, 0);
        if (!copied) {
          throw new Error("Браузер не разрешил копирование.");
        }
      }
      copyFeedback.textContent = "Тест скопирован в буфер обмена.";
      copyFeedback.classList.remove("is-error");
    } catch (error) {
      copyFeedback.textContent = `Не удалось скопировать тест: ${error.message}`;
      copyFeedback.classList.add("is-error");
    }
  }

  function getLessonOptionElements() {
    return Array.from(lessonOptions.querySelectorAll("[role='option']"));
  }

  function focusLessonOption(index) {
    const options = getLessonOptionElements();
    if (options.length === 0) {
      return;
    }

    const wrappedIndex = (index + options.length) % options.length;
    options[wrappedIndex].focus();
  }

  function openLessonOptions(focusIndex) {
    lessonOptions.hidden = false;
    lessonPicker.classList.add("is-open");
    lessonTrigger.setAttribute("aria-expanded", "true");
    if (Number.isInteger(focusIndex)) {
      focusLessonOption(focusIndex);
    }
  }

  function closeLessonOptions(restoreFocus) {
    lessonOptions.hidden = true;
    lessonPicker.classList.remove("is-open");
    lessonTrigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) {
      lessonTrigger.focus();
    }
  }

  function selectLesson(lessonId) {
    const lesson = bank.lessons.find((item) => item.id === lessonId);
    if (!lesson) {
      throw new Error("Не удалось выбрать этот урок.");
    }

    selectedLessonId = lesson.id;
    selectedLesson.textContent = `Урок ${lesson.roman} — ${lesson.title}`;
    selectedLessonHint.textContent = `${lesson.quiz.filter((question) => !isSelfAnsweringQuiz(question)).length} вопросов викторины · ${lesson.tests.length} тестовых`;
    getLessonOptionElements().forEach((option) => {
      const isSelected = option.dataset.lessonId === lesson.id;
      option.classList.toggle("is-selected", isSelected);
      option.setAttribute("aria-selected", String(isSelected));
    });
    closeLessonOptions(true);
  }

  function handleLessonOptionKeydown(event) {
    const options = getLessonOptionElements();
    const currentIndex = options.indexOf(event.currentTarget);

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusLessonOption(currentIndex + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusLessonOption(event.key === "Home" ? 0 : options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectLesson(event.currentTarget.dataset.lessonId);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeLessonOptions(true);
    } else if (event.key === "Tab") {
      closeLessonOptions(false);
    }
  }

  if (!bank || !Array.isArray(bank.lessons) || bank.lessons.length !== 5) {
    setStatus("Не удалось загрузить базу пяти уроков. Проверь файл вопросов.", true);
    form.querySelector("button[type='submit']").disabled = true;
    lessonTrigger.disabled = true;
    return;
  }

  bank.lessons.forEach((lesson) => {
    const customOption = document.createElement("div");
    customOption.className = "lesson-option";
    customOption.setAttribute("role", "option");
    customOption.setAttribute("aria-selected", "false");
    customOption.tabIndex = -1;
    customOption.dataset.lessonId = lesson.id;

    const number = document.createElement("span");
    number.className = "lesson-option-number";
    number.textContent = lesson.roman;

    const copy = document.createElement("span");
    copy.className = "lesson-option-copy";

    const title = document.createElement("strong");
    title.textContent = lesson.title;

    const summary = document.createElement("small");
    const quizCountAvailable = lesson.quiz.filter((question) => !isSelfAnsweringQuiz(question)).length;
    summary.textContent = `${quizCountAvailable} вопросов викторины · ${lesson.tests.length} тестовых`;

    const check = document.createElement("span");
    check.className = "lesson-option-check";
    check.setAttribute("aria-hidden", "true");

    copy.append(title, summary);
    customOption.append(number, copy, check);
    customOption.addEventListener("keydown", handleLessonOptionKeydown);
    customOption.addEventListener("click", () => selectLesson(lesson.id));
    lessonOptions.append(customOption);
  });

  lessonTrigger.addEventListener("click", () => {
    if (lessonOptions.hidden) {
      openLessonOptions();
    } else {
      closeLessonOptions(false);
    }
  });

  lessonTrigger.addEventListener("keydown", (event) => {
    const options = getLessonOptionElements();
    const selectedIndex = options.findIndex((option) => option.dataset.lessonId === selectedLessonId);

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const targetIndex = selectedIndex >= 0
        ? selectedIndex
        : event.key === "ArrowDown" ? 0 : options.length - 1;
      openLessonOptions(targetIndex);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      openLessonOptions(event.key === "Home" ? 0 : options.length - 1);
    } else if (event.key === "Escape" && !lessonOptions.hidden) {
      event.preventDefault();
      closeLessonOptions(false);
    } else if (event.key === "Tab" && !lessonOptions.hidden) {
      closeLessonOptions(false);
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (!lessonPicker.contains(event.target) && !lessonOptions.hidden) {
      closeLessonOptions(false);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      createTest();
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  regenerateButton.addEventListener("click", () => {
    try {
      createTest();
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  copyButton.addEventListener("click", copyTest);
})();