import {
    Component,
    type ErrorInfo,
    type ReactNode,
} from "react";

interface Props {
    children: ReactNode;
}

interface State {
    failed: boolean;
}

export default class AppErrorBoundary extends Component<Props, State> {
    state: State = { failed: false };

    static getDerivedStateFromError(): State {
        return { failed: true };
    }

    componentDidCatch(_error: Error, _info: ErrorInfo): void {
        // Deliberately do not write the error object to the browser console:
        // it can contain API bodies or sensitive URL parameters.
    }

    render() {
        if (!this.state.failed) return this.props.children;
        const arabic = document.documentElement.lang === "ar";
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-center text-white">
                <section className="w-full max-w-md rounded-2xl border border-rose-400/25 bg-slate-900 p-6 shadow-2xl">
                    <h1 className="text-xl font-bold">
                        {arabic ? "حدث خطأ غير متوقع" : "Something unexpected happened"}
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                        {arabic
                            ? "لم يتم عرض أي بيانات حساسة. يمكنك إعادة تحميل الصفحة والمحاولة مرة أخرى."
                            : "No sensitive details are shown here. Reload the page and try again."}
                    </p>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="mt-5 min-h-11 rounded-xl bg-violet-600 px-4 py-2.5 font-semibold transition hover:bg-violet-500"
                    >
                        {arabic ? "إعادة تحميل الصفحة" : "Reload page"}
                    </button>
                </section>
            </main>
        );
    }
}
