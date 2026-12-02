import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Register() {
    const { register } = useAuth();

    const [form, setForm] = useState({
        username: "",
        email: "",
        password: "",
        password_confirmation: "",
    });

    const [message, setMessage] = useState("");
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

        setMessage("");
        setError("");

        if (form.password !== form.password_confirmation) {
            setError("Your passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            await register(form);

            setMessage(
                "Your account has been created successfully. Please check your email to verify your account."
            );

            setForm({
                username: "",
                email: "",
                password: "",
                password_confirmation: "",
            });

        } catch (err) {
            const data = err.response?.data;

            if (data && typeof data === "object") {
                setError(
                    Object.entries(data)
                        .map(([field, messages]) => {
                            const value = Array.isArray(messages)
                                ? messages.join(", ")
                                : messages;

                            return `${field}: ${value}`;
                        })
                        .join(" | ")
                );
            } else {
                setError("Registration failed. Please try again.");
            }

        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-10">

            <form
                onSubmit={handleSubmit}
                className="w-full max-w-lg bg-white p-8 rounded-2xl shadow-lg"
            >

                <h1 className="text-3xl font-bold text-blue-900 mb-2">
                    Create Your Account
                </h1>

                <p className="text-gray-500 mb-6">
                    Join the EnglishNote learning community.
                </p>

                {message && (
                    <div className="bg-green-100 text-green-700 p-4 rounded-lg mb-5">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-5">
                        {error}
                    </div>
                )}

                {[
                    ["username", "Username", "text"],
                    ["email", "Email Address", "email"],
                    ["password", "Password", "password"],
                    [
                        "password_confirmation",
                        "Confirm Password",
                        "password",
                    ],
                ].map(([name, label, type]) => (
                    <div key={name} className="mb-5">

                        <label className="block font-medium mb-2">
                            {label}
                        </label>

                        <input
                            type={type}
                            name={name}
                            value={form[name]}
                            onChange={handleChange}
                            required
                            autoComplete={
                                name === "username"
                                    ? "username"
                                    : name === "email"
                                    ? "email"
                                    : "new-password"
                            }
                            className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                        />

                    </div>
                ))}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-900 text-white p-3 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                    {loading ? "Creating Account..." : "Register"}
                </button>

                <p className="text-center text-sm mt-6">
                    Already have an account?{" "}

                    <Link
                        to="/login"
                        className="text-blue-600 font-semibold"
                    >
                        Login
                    </Link>
                </p>

            </form>

        </main>
    );
}