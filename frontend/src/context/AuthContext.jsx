import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
} from "react";

import auth from "../services/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const isAuthenticated = Boolean(user);

    // Restore the user's session when the application starts.
    const loadUser = useCallback(async () => {
        const accessToken = localStorage.getItem("access_token");

        if (!accessToken) {
            setUser(null);
            setLoading(false);
            return;
        }

        try {
            const currentUser = await auth.me();

            setUser(currentUser);

        } catch (error) {
            setUser(null);

            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");

        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUser();

        const handleLogout = () => {
            setUser(null);
        };

        window.addEventListener(
            "auth:logout",
            handleLogout
        );

        return () => {
            window.removeEventListener(
                "auth:logout",
                handleLogout
            );
        };
    }, [loadUser]);

    // Login and retrieve the authenticated user's information.
    const login = async (credentials) => {
        try {
            await auth.login(credentials);

            const currentUser = await auth.me();

            setUser(currentUser);

            return currentUser;

        } catch (error) {
            setUser(null);

            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");

            throw error;
        }
    };

    // Public registration.
    const register = async (data) => {
        return await auth.register(data);
    };

    // Logout.
    const logout = async () => {
        try {
            await auth.logout();

        } finally {
            setUser(null);
        }
    };

    // Refresh the current user's information.
    const refreshUser = async () => {
        const currentUser = await auth.me();

        setUser(currentUser);

        return currentUser;
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated,
                login,
                register,
                logout,
                refreshUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside an AuthProvider."
        );
    }

    return context;
}