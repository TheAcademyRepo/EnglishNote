import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  BookOpen,
  X,
  RefreshCw,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const getToken = () =>
  localStorage.getItem("access_token") ||
  localStorage.getItem("access") ||
  "";

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

const LESSONS_ENDPOINT = "/api/notes/";

const emptyForm = {
  title: "",
  content: "",
  topic: "",
};

function LessonManagementPage() {
  const [lessons, setLessons] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const fetchLessons = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(LESSONS_ENDPOINT);

      const data = response.data;

      setLessons(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load lessons. Please check your backend API."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchTopics = async () => {
    try {
      const response = await api.get("/api/topics/");

      const data = response.data;

      setTopics(
        Array.isArray(data) ? data : data.results || []
      );
    } catch {
      setTopics([]);
    }
  };

  useEffect(() => {
    fetchLessons();
    fetchTopics();
  }, []);

  const openCreateForm = () => {
    setEditingLesson(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (lesson) => {
    setEditingLesson(lesson);

    setForm({
      title: lesson.title || "",
      content: lesson.content || "",
      topic: lesson.topic || "",
    });

    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingLesson(null);
    setForm(emptyForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: form.title.trim(),
        content: form.content,
        topic: form.topic || null,
      };

      if (editingLesson) {
        await api.patch(
          `${LESSONS_ENDPOINT}${editingLesson.slug}/`,
          payload
        );
      } else {
        await api.post(LESSONS_ENDPOINT, payload);
      }

      closeForm();
      await fetchLessons();
    } catch (err) {
      const responseData = err.response?.data;

      setError(
        responseData
          ? JSON.stringify(responseData)
          : "Unable to save lesson. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (lesson) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${lesson.title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(
        `${LESSONS_ENDPOINT}${lesson.slug}/`
      );

      await fetchLessons();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to delete this lesson."
      );
    }
  };

  const filteredLessons = lessons.filter((lesson) =>
    lesson.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Lesson Management
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Create, manage, edit and organize learning lessons.
            </p>
          </div>

          <button
            onClick={openCreateForm}
            className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={19} />
            Create Lesson
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-start justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>

            <button onClick={() => setError("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {/* Search */}
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
          <Search size={20} className="text-gray-400" />

          <input
            type="text"
            placeholder="Search lessons..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full border-none bg-transparent text-sm outline-none"
          />

          <button
            onClick={fetchLessons}
            title="Refresh lessons"
            className="text-gray-500 hover:text-indigo-600"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {/* Lessons */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

          <div className="border-b border-gray-100 px-6 py-4">
            <h2 className="font-semibold text-gray-800">
              All Lessons ({filteredLessons.length})
            </h2>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-500">
              Loading lessons...
            </div>
          ) : filteredLessons.length === 0 ? (
            <div className="p-12 text-center">
              <BookOpen
                size={42}
                className="mx-auto mb-3 text-gray-300"
              />

              <h3 className="font-semibold text-gray-700">
                No lessons found
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Create your first lesson to get started.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="rounded-lg bg-indigo-50 p-3 text-indigo-600">
                      <BookOpen size={22} />
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {lesson.title}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {lesson.topic_name ||
                          "Uncategorized"}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {lesson.created_at
                          ? new Date(
                              lesson.created_at
                            ).toLocaleDateString()
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditForm(lesson)}
                      className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
                    >
                      <Edit size={16} />
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(lesson)}
                      className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white shadow-xl">

            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-lg font-bold text-gray-900">
                {editingLesson
                  ? "Edit Lesson"
                  : "Create New Lesson"}
              </h2>

              <button
                onClick={closeForm}
                className="text-gray-500 hover:text-gray-900"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Lesson Title
                </label>

                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  placeholder="Enter lesson title"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Topic
                </label>

                <select
                  name="topic"
                  value={form.topic}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-indigo-500"
                >
                  <option value="">Select a topic</option>

                  {topics.map((topic) => (
                    <option
                      key={topic.id}
                      value={topic.id}
                    >
                      {topic.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Lesson Content
                </label>

                <textarea
                  name="content"
                  value={form.content}
                  onChange={handleChange}
                  required
                  rows={10}
                  placeholder="Write your lesson content..."
                  className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-col-reverse justify-end gap-3 border-t pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingLesson
                      ? "Update Lesson"
                      : "Create Lesson"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default LessonManagementPage;