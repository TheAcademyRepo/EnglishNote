import { useState } from "react";
import { Link } from "react-router-dom";
import auth from "../../services/auth";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");
        setLoading(true);

        try {
            const data = await auth.forgotPassword({ email });

            setMessage(
                data.detail ||
                "If an account exists with this email, password reset instructions will be sent."
            );

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to process your request. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">

            <form
                onSubmit={handleSubmit}
                className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full"
            >

                <h1 className="text-2xl font-bold text-blue-900 mb-3">
                    Forgot Password?
                </h1>

                <p className="text-gray-500 mb-6">
                    Enter your registered email address to receive password reset instructions.
                </p>

                {message && (
                    <div className="bg-green-100 text-green-700 p-3 rounded-lg mb-4">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">
                        {error}
                    </div>
                )}

                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Enter your email"
                    className="w-full border rounded-lg p-3 mb-5"
                />

                <button
                    disabled={loading}
                    className="w-full bg-blue-900 text-white p-3 rounded-lg disabled:opacity-50"
                >
                    {loading ? "Sending..." : "Send Reset Instructions"}
                </button>

                <Link
                    to="/login"
                    className="block text-center text-blue-600 mt-5"
                >
                    Back to Login
                </Link>

            </form>

        </main>
    );
}