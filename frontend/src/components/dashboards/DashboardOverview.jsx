import { useEffect, useState } from "react";

import dashboard from "../../services/dashboard";


export default function DashboardOverview() {

    const [statistics, setStatistics] = useState({});

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    useEffect(() => {

        let active = true;

        const loadOverview = async () => {

            try {

                const data = await dashboard.overview();

                if (active) {

                    setStatistics(
                        data.statistics || {}
                    );

                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.detail ||
                        "Unable to load dashboard statistics."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadOverview();

        return () => {
            active = false;
        };

    }, []);


    if (loading) {

        return (
            <p className="py-5 text-gray-500">
                Loading dashboard statistics...
            </p>
        );

    }


    if (error) {

        return (
            <p className="rounded-lg bg-red-100 p-4 text-red-700">
                {error}
            </p>
        );

    }


    return (

        <section className="my-8">

            <h2 className="mb-5 text-xl font-bold">
                Your Overview
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {Object.entries(statistics).map(
                    ([key, value]) => (

                        <div
                            key={key}
                            className="rounded-xl border bg-white p-5 shadow-sm"
                        >

                            <p className="text-sm capitalize text-gray-500">
                                {key.replaceAll("_", " ")}
                            </p>

                            <h3 className="mt-2 text-3xl font-bold">
                                {value ?? 0}
                            </h3>

                        </div>

                    )
                )}

            </div>

        </section>

    );

}