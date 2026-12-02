import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [form, setForm] = useState({
        username: "",
        password: "",
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            await login(form);

            navigate("/dashboard", {
                replace: true,
            });

        } catch (err) {
            const data = err.response?.data;

            setError(
                data?.detail ||
                data?.non_field_errors?.[0] ||
                "Unable to log in. Check your username and password."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">

            <form
                onSubmit={handleSubmit}
                className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg"
            >

                <h1 className="text-3xl font-bold text-blue-900 mb-2">
                    Welcome Back
                </h1>

                <p className="text-gray-500 mb-6">
                    Sign in to continue learning with EnglishNote.
                </p>

                {error && (
                    <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-5">
                        {error}
                    </div>
                )}

                <div className="mb-5">
                    <label className="block font-medium mb-2">
                        Username
                    </label>

                    <input
                        type="text"
                        name="username"
                        value={form.username}
                        onChange={handleChange}
                        required
                        autoComplete="username"
                        placeholder="Enter your username"
                        className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>

                <div className="mb-5">
                    <label className="block font-medium mb-2">
                        Password
                    </label>

                    <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        required
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>

                <div className="text-right mb-5">
                    <Link
                        to="/forgot-password"
                        className="text-blue-600 hover:underline text-sm"
                    >
                        Forgot password?
                    </Link>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-900 text-white p-3 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                    {loading ? "Signing in..." : "Login"}
                </button>

                <p className="text-center text-sm mt-6">
                    Don't have an account?{" "}

                    <Link
                        to="/register"
                        className="text-blue-600 font-semibold"
                    >
                        Create Account
                    </Link>
                </p>

            </form>

        </main>
    );
}