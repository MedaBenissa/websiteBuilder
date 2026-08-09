import {
    UserButton,
    useAuth,
    useUser,
} from "@clerk/react";
import { Link } from "react-router";

import BackendUserSync from "./auth/SyncUser";

function App() {
    const { isLoaded, isSignedIn } = useAuth();
    const { user } = useUser();

    if (!isLoaded) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
                <p className="text-lg">Loading authentication...</p>
            </div>
        );
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
            {isSignedIn && <BackendUserSync />}

            <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
                <h1 className="text-3xl font-bold">
                    Platform
                </h1>

                <p className="mt-2 text-slate-400">
                    Authentication testing page
                </p>

                {!isSignedIn ? (
                  <div className="mt-8 space-y-3">
                      <Link
                          to="/sign-in"
                          className="block w-full rounded-lg bg-indigo-600 px-4 py-3 text-center font-semibold transition hover:bg-indigo-500"
                      >
                          Log in
                      </Link>

                      <Link
                          to="/sign-up"
                          className="block w-full rounded-lg border border-slate-700 px-4 py-3 text-center font-semibold transition hover:bg-slate-800"
                      >
                          Create account
                      </Link>
                  </div>
                ) : (
                    <div className="mt-8">
                        <div className="flex items-center justify-between rounded-xl bg-slate-800 p-4">
                            <div>
                                <p className="text-sm text-slate-400">
                                    Logged in as
                                </p>

                                <p className="mt-1 font-semibold">
                                    {user?.primaryEmailAddress?.emailAddress ??
                                        user?.fullName ??
                                        "Authenticated user"}
                                </p>
                            </div>

                            <UserButton />
                        </div>

                        <div className="mt-4 rounded-xl border border-slate-800 p-4 text-sm text-slate-300">
                            <p>
                                Name:{" "}
                                {user?.fullName ?? "Not provided"}
                            </p>

                            <p className="mt-1">
                                Phone:{" "}
                                {user?.primaryPhoneNumber?.phoneNumber ??
                                    "Not provided"}
                            </p>
                        </div>
                    </div>
                )}

            </section>
        </main>
    );
}

export default App;
