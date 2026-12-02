import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import auth from "../../services/auth";

export default function VerifyEmail() {
    const [params] = useSearchParams();

    const [message, setMessage] = useState("Verifying your email...");
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(true);

    const userId = params.get("user_id");
    const token = params.get("token");

    useEffect(() => {
        let active = true;

        const verify = async () => {
            if (!userId || !token || !/^\d+$/.test(userId)) {
                setMessage("This verification link is incomplete or invalid.");
                setLoading(false);
                return;
            }

            try {
                const response = await auth.verifyEmail({
                    user_id: Number(userId),
                    token,
                });

                if (active) {
                    setSuccess(true);
                    setMessage(
                        response.detail ||
                        "Your email has been verified successfully."
                    );
                }

            } catch (error) {
                if (active) {
                    setMessage(
                        error.response?.data?.detail ||
                        "This verification link is invalid or has expired."
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        verify();

        return () => {
            active = false;
        };

    }, [userId, token]);

    return (
        <main className="min-h-screen flex items-center justify-center bg-gray-50 p-4">

            <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full text-center">

                <h1 className="text-2xl font-bold text-blue-900 mb-5">
                    Email Verification
                </h1>

                {loading && (
                    <div className="animate-pulse text-blue-600 mb-4">
                        Please wait...
                    </div>
                )}

                <p className={success ? "text-green-600" : "text-gray-600"}>
                    {message}
                </p>

                {success && (
                    <Link
                        to="/login"
                        className="inline-block mt-6 bg-blue-900 text-white px-6 py-3 rounded-lg"
                    >
                        Continue to Login
                    </Link>
                )}

                {!success && !loading && (
                    <Link
                        to="/login"
                        className="inline-block mt-6 text-blue-600"
                    >
                        Return to Login
                    </Link>
                )}

            </div>

        </main>
    );
}