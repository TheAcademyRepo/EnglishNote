import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import auth from "../../services/auth";
import { useAuth } from "../../context/AuthContext";

export default function AcceptInvitation() {

    const [params] = useSearchParams();

    const { refreshUser, isAuthenticated } = useAuth();

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleAccept = async () => {

        setMessage("");
        setError("");

        const token = params.get("token");

        if (!token) {

            setError("Your invitation link is invalid.");

            return;
        }

        if (!isAuthenticated) {

            setError(
                "Please log in using the email address that received this invitation."
            );

            return;
        }

        setLoading(true);

        try {

            const response = await auth.acceptInvitation({
                token,
            });

            await refreshUser();

            setMessage(
                response.detail ||
                "Your invitation has been accepted successfully."
            );

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Unable to accept this invitation."
            );

        } finally {

            setLoading(false);

        }

    };

    return (

        <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">

            <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full text-center">

                <h1 className="text-2xl font-bold text-blue-900 mb-5">
                    Role Invitation
                </h1>

                <p className="text-gray-500 mb-6">
                    You have been invited to join EnglishNote
                    with an assigned platform role.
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

                {!isAuthenticated && (

                    <div className="mb-4 rounded-lg bg-yellow-100 p-4 text-yellow-800">

                        <p className="mb-3">
                            You must log in using the email address
                            that received this invitation.
                        </p>

                        <Link
                            to="/login"
                            className="font-semibold text-blue-700"
                        >
                            Log in to continue
                        </Link>

                    </div>

                )}

                <button
                    onClick={handleAccept}
                    disabled={loading || !isAuthenticated}
                    className="bg-blue-900 text-white px-6 py-3 rounded-lg disabled:opacity-50"
                >

                    {loading
                        ? "Accepting..."
                        : "Accept Invitation"}

                </button>

                <Link
                    to="/dashboard"
                    className="block mt-5 text-blue-600"
                >
                    Return to Dashboard
                </Link>

            </div>

        </main>

    );

}