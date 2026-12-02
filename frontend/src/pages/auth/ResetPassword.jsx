import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import auth from "../../services/auth";

export default function ResetPassword() {
    const [params] = useSearchParams();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        password: "",
        password_confirmation: "",
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const userId = params.get("user_id");
    const token = params.get("token");

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!userId || !token) {
            setError("Your password reset link is incomplete.");
            return;
        }

        if (form.password !== form.password_confirmation) {
            setError("Your passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            const response = await auth.resetPassword({
                user_id: Number(userId),
                token,
                ...form,
            });

            setMessage(
                response.detail ||
                "Your password has been reset successfully."
            );

            setTimeout(() => {
                navigate("/login", { replace: true });
            }, 2000);

        } catch (err) {
            const data = err.response?.data;

            setError(
                data?.detail ||
                data?.non_field_errors?.[0] ||
                "The reset link may be invalid or expired."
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

                <h1 className="text-2xl font-bold text-blue-900 mb-6">
                    Reset Password
                </h1>

                {message && (
                    <p className="bg-green-100 text-green-700 p-3 rounded-lg mb-4">
                        {message}
                    </p>
                )}

                {error && (
                    <p className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">
                        {error}
                    </p>
                )}

                <input
                    type="password"
                    placeholder="New password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            password: e.target.value,
                        })
                    }
                    className="w-full border p-3 rounded-lg mb-4"
                />

                <input
                    type="password"
                    placeholder="Confirm new password"
                    required
                    minLength={8}
                    value={form.password_confirmation}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            password_confirmation: e.target.value,
                        })
                    }
                    className="w-full border p-3 rounded-lg mb-5"
                />

                <button
                    disabled={loading}
                    className="w-full bg-blue-900 text-white p-3 rounded-lg disabled:opacity-50"
                >
                    {loading ? "Resetting..." : "Reset Password"}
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