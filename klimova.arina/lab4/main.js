import {Course} from './model.js';

let courses = loadCourses();

const courseForm = document.querySelector('[data-testid="entity-form"]');
const courseList = document.querySelector('[data-testid="entity-list"]');

function delay() {
  return new Promise((resolve) => setTimeout(resolve, 300));
}

function saveCourses() {
  localStorage.setItem('courses', JSON.stringify(courses));
}

function loadCourses() {
  const data = localStorage.getItem('courses');

  if (!data) {
    return [];
  }

  return JSON.parse(data).map(
    (c) => new Course(c.courseId, c.title, c.students),
  );
}

async function addCourse(courseId, title) {
  await delay();

  if (courses.some((c) => c.courseId === courseId)) {
    alert('Курс с таким ID уже существует');
    return;
  }

  courses.push(new Course(courseId, title));
  saveCourses();
  renderCourses();
  courseForm.reset();
}

async function removeCourse(courseId) {
  await delay();

  courses = courses.filter((c) => c.courseId !== courseId);
  saveCourses();
  renderCourses();
}

async function addStudent(course, student) {
  await delay();

  const conflictingStudent = courses
    .flatMap((c) => c.students)
    .find((s) => s.id === student.id && s.name !== student.name);

  if (conflictingStudent) {
    alert('Этот ID уже принадлежит другому студенту');
    return;
  }

  if (course.students.some((s) => s.id === student.id)) {
    alert('Студент уже записан на курс');
    return;
  }

  course.addStudent(student);
  saveCourses();
  renderCourses();
}

async function removeStudent(course, studentId) {
  await delay();

  course.removeStudent(studentId);
  saveCourses();
  renderCourses();
}

function renderCourses() {
  courseList.innerHTML = '';

  for (const course of courses) {
    const card = document.createElement('article');
    card.className = 'course-card';
    card.dataset.testid = 'entity-card';

    card.innerHTML = `
      <div class="course-header">
        <h3></h3>
        <button class="delete-button" data-testid="delete-entity">
          Удалить курс
        </button>
      </div>

      <p>ID курса: ${course.courseId}</p>
      <p>Количество студентов: ${course.studentCount}</p>

      <ul class="student-list"></ul>

      <form class="student-form">
        <input type="number" name="id" placeholder="ID студента" min="1" required />
        <input type="text" name="name" placeholder="Имя студента" required />
        <button type="submit">Добавить студента</button>
      </form>
    `;

    card.querySelector('h3').textContent = course.title;

    card.querySelector('[data-testid="delete-entity"]').onclick = () =>
      removeCourse(course.courseId);

    const list = card.querySelector('.student-list');

    for (const student of course.students) {
      const item = document.createElement('li');
      item.className = 'student-item';
      item.innerHTML = `
        <span></span>
        <button class="delete-button">Удалить</button>
      `;

      item.querySelector('span').textContent =
        `${student.id} — ${student.name}`;

      item.querySelector('button').onclick = () =>
        removeStudent(course, student.id);

      list.append(item);
    }

    card.querySelector('.student-form').onsubmit = (event) => {
      event.preventDefault();

      const data = new FormData(event.target);
      const id = Number(data.get('id'));
      const name = data.get('name').trim();

      if (name) {
        addStudent(course, {id, name});
      }
    };

    courseList.append(card);
  }
}

courseForm.onsubmit = (event) => {
  event.preventDefault();

  const data = new FormData(courseForm);
  const courseId = Number(data.get('courseId'));
  const title = data.get('title').trim();

  if (title) {
    addCourse(courseId, title);
  }
};

renderCourses();
