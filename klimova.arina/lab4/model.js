export class Course {
  constructor(courseId, title, students = []) {
    this.courseId = courseId;
    this.title = title;
    this.students = [...students];
  }

  addStudent(student) {
    if (!this.students.some((s) => s.id === student.id)) {
      this.students.push(student);
    }
  }

  removeStudent(studentId) {
    this.students = this.students.filter((student) => student.id !== studentId);
  }

  get studentCount() {
    return this.students.length;
  }
}

export function groupCoursesByStudentCount(courses) {
  const result = {};

  for (const course of courses) {
    const count = course.studentCount;

    if (!result[count]) {
      result[count] = [];
    }

    result[count].push(course);
  }

  return result;
}

export function getUniqueStudents(courses) {
  const students = new Map();

  for (const course of courses) {
    for (const student of course.students) {
      students.set(student.id, student);
    }
  }

  return [...students.values()];
}

export function findCoursesByStudent(courses, studentId) {
  return courses.filter((course) =>
    course.students.some((student) => student.id === studentId),
  );
}

export function groupStudentsByCourse(courses) {
  const result = {};

  for (const course of courses) {
    result[course.courseId] = [...course.students];
  }

  return result;
}

export function findLargestCourses(courses) {
  if (courses.length === 0) {
    return [];
  }

  const max = Math.max(...courses.map((course) => course.studentCount));

  return courses.filter((course) => course.studentCount === max);
}
