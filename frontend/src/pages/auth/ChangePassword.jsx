import { useState } from "react";
import { useNavigate } from "react-router-dom";
import auth from "../../services/auth";

export default function ChangePassword() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        current_password: "",
        new_password: "",
        new_password_confirmation: "",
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
        setLoading(true);

        try {
            const response = await auth.changePassword(form);

            setMessage(
                response.detail ||
                "Password changed successfully. Please log in again."
            );

            // The backend revokes the user's refresh tokens
            // after a successful password change.
            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");

            window.dispatchEvent(new Event("auth:logout"));

            setForm({
                current_password: "",
                new_password: "",
                new_password_confirmation: "",
            });

            setTimeout(() => {
                navigate("/login", { replace: true });
            }, 1500);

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
                setError("Unable to change your password.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-lg mx-auto p-6">
            <h1 className="text-2xl font-bold mb-2">
                Change Password
            </h1>

            <p className="text-gray-500 mb-6">
                Update your account password securely.
            </p>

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

            <form onSubmit={handleSubmit} className="space-y-4">
                {[
                    ["current_password", "Current password"],
                    ["new_password", "New password"],
                    [
                        "new_password_confirmation",
                        "Confirm new password",
                    ],
                ].map(([name, label]) => (
                    <div key={name}>
                        <label className="block font-medium mb-2">
                            {label}
                        </label>

                        <input
                            name={name}
                            type="password"
                            required
                            value={form[name]}
                            onChange={handleChange}
                            autoComplete="new-password"
                            className="w-full border rounded-lg p-3"
                        />
                    </div>
                ))}

                <button
                    type="submit"
                    disabled={loading}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg disabled:opacity-50"
                >
                    {loading ? "Updating..." : "Update Password"}
                </button>
            </form>
        </div>
    );
}