import api from "./api";

const academy = {
    courses: (params = {}) => api.get("/academy/courses/", { params }).then(r => r.data),
    course: slug => api.get(`/academy/courses/${slug}/`).then(r => r.data),
    createCourse: data => api.post("/academy/courses/", data).then(r => r.data),
    updateCourse: (slug, data) => api.patch(`/academy/courses/${slug}/`, data).then(r => r.data),
    enroll: slug => api.post(`/academy/courses/${slug}/enroll/`).then(r => r.data),
    addLesson: (slug, data) => api.post(`/academy/courses/${slug}/add_lesson/`, data).then(r => r.data),
    completeLesson: (slug, lessonId) => api.post(`/academy/courses/${slug}/lessons/${lessonId}/complete/`).then(r => r.data),
    myEnrollments: () => api.get("/academy/my-enrollments/").then(r => r.data),
    quizzes: params => api.get("/academy/quizzes/", { params }).then(r => r.data),
    quiz: id => api.get(`/academy/quizzes/${id}/`).then(r => r.data),
    submitQuiz: (id, answers) => api.post(`/academy/quizzes/${id}/submit/`, { answers }).then(r => r.data),
    myQuizAttempts: () => api.get("/academy/my-quiz-attempts/").then(r => r.data),
    assignments: params => api.get("/academy/assignments/", { params }).then(r => r.data),
    submitAssignment: data => api.post("/academy/submissions/", data).then(r => r.data),
    mySubmissions: () => api.get("/academy/submissions/").then(r => r.data),
    certificates: () => api.get("/academy/certificates/").then(r => r.data),
    verifyCertificate: code => api.get(`/academy/certificates/verify/${code}/`).then(r => r.data),
    search: q => api.get("/academy/search/", { params: { q } }).then(r => r.data),
};

export default academy;
