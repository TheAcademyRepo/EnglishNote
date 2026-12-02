import { Link } from "react-router-dom";

import {
    BookOpen,
    Home,
    Mail,
    UserPlus,
    LogIn,
} from "lucide-react";

export default function Footer() {
    return (
        <footer className="bg-blue-950 text-white mt-16">

            <div className="max-w-7xl mx-auto px-6 py-12">

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">

                    <div>

                        <div className="flex items-center gap-3 mb-4">

                            <div className="bg-blue-700 p-3 rounded-xl">
                                <BookOpen size={25} />
                            </div>

                            <h2 className="text-2xl font-bold">
                                EnglishNote
                            </h2>

                        </div>

                        <p className="text-blue-200 leading-7">
                            A learning community where knowledge,
                            educational resources and meaningful
                            articles come together.
                        </p>

                    </div>

                    <div>

                        <h3 className="font-bold text-lg mb-5">
                            Explore
                        </h3>

                        <ul className="space-y-3 text-blue-200">

                            <li>
                                <Link to="/" className="hover:text-white">
                                    Home
                                </Link>
                            </li>

                            <li>
                                <Link to="/explore" className="hover:text-white">
                                    Explore Content
                                </Link>
                            </li>

                            <li>
                                <Link to="/search" className="hover:text-white">Search</Link>
                            </li>
                            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
                            <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>

                        </ul>

                    </div>

                    <div>

                        <h3 className="font-bold text-lg mb-5">
                            Account
                        </h3>

                        <ul className="space-y-3 text-blue-200">

                            <li>
                                <Link
                                    to="/login"
                                    className="flex items-center gap-2 hover:text-white"
                                >
                                    <LogIn size={17} />
                                    Login
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/register"
                                    className="flex items-center gap-2 hover:text-white"
                                >
                                    <UserPlus size={17} />
                                    Register
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/dashboard"
                                    className="flex items-center gap-2 hover:text-white"
                                >
                                    <Home size={17} />
                                    Dashboard
                                </Link>
                            </li>

                        </ul>

                    </div>

                    <div>

                        <h3 className="font-bold text-lg mb-5">
                            EnglishNote
                        </h3>

                        <p className="text-blue-200 leading-7">
                            Learn something new, develop your skills
                            and grow your knowledge every day.
                        </p>

                    </div>

                </div>

                <div className="border-t border-white/20 mt-10 pt-6 text-center text-blue-200 text-sm">

                    <p>
                        © {new Date().getFullYear()} EnglishNote.
                        All rights reserved.
                    </p>

                </div>

            </div>

        </footer>
    );
}