export type GetTokenFunction =
    () => Promise<string | null>;

function localizeApiErrorMessage(message: string): string {
    if (typeof document === "undefined" || document.documentElement.lang !== "ar") {
        return message;
    }

    const knownMessages: Record<string, string> = {
        "Connect and verify Darb Assabil before publishing the storefront": "\u064a\u0631\u062c\u0649 \u0631\u0628\u0637 \u062f\u0631\u0628 \u0627\u0644\u0633\u0628\u064a\u0644 \u0648\u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646\u0647 \u0642\u0628\u0644 \u0646\u0634\u0631 \u0648\u0627\u062c\u0647\u0629 \u0627\u0644\u0645\u062a\u062c\u0631.",
        "Complete and save the Darb Assabil pickup details and delivery service before publishing the storefront": "\u064a\u0631\u062c\u0649 \u0625\u0643\u0645\u0627\u0644 \u0648\u062d\u0641\u0638 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0627\u0633\u062a\u0644\u0627\u0645 \u0648\u062e\u062f\u0645\u0629 \u0627\u0644\u062a\u0648\u0635\u064a\u0644 \u0641\u064a \u062f\u0631\u0628 \u0627\u0644\u0633\u0628\u064a\u0644 \u0642\u0628\u0644 \u0646\u0634\u0631 \u0648\u0627\u062c\u0647\u0629 \u0627\u0644\u0645\u062a\u062c\u0631.",
        "Renew the platform subscription before publishing the storefront": "\u064a\u0631\u062c\u0649 \u062a\u062c\u062f\u064a\u062f \u0627\u0634\u062a\u0631\u0627\u0643 \u0627\u0644\u0645\u0646\u0635\u0629 \u0642\u0628\u0644 \u0646\u0634\u0631 \u0648\u0627\u062c\u0647\u0629 \u0627\u0644\u0645\u062a\u062c\u0631.",
        "Could not connect to the backend server": "\u062a\u0639\u0630\u0631 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u062e\u0627\u062f\u0645 \u0627\u0644\u0645\u0646\u0635\u0629.",
        "Product details are required": "\u0623\u062f\u062e\u0644 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0646\u062a\u062c \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.",
        "Product name is required": "\u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u062a\u062c \u0645\u0637\u0644\u0648\u0628.",
        "Product description is required": "\u0648\u0635\u0641 \u0627\u0644\u0645\u0646\u062a\u062c \u0645\u0637\u0644\u0648\u0628.",
        "Product price is required": "\u0633\u0639\u0631 \u0627\u0644\u0645\u0646\u062a\u062c \u0645\u0637\u0644\u0648\u0628.",
        "Duplicate digital product code detected": "\u064a\u0648\u062c\u062f \u0643\u0648\u062f \u0631\u0642\u0645\u064a \u0645\u0643\u0631\u0631. \u0623\u062f\u062e\u0644 \u0643\u0648\u062f\u064b\u0627 \u0641\u0631\u064a\u062f\u064b\u0627 \u0644\u0643\u0644 \u0645\u0646\u062a\u062c.",
        "A digital product code is required": "\u0623\u0636\u0641 \u0643\u0648\u062f\u064b\u0627 \u0631\u0642\u0645\u064a\u064b\u0627 \u0648\u0627\u062d\u062f\u064b\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0644\u0644\u0645\u0646\u062a\u062c.",
        "Only code-based digital delivery is currently supported": "\u064a\u062a\u0648\u0641\u0631 \u0627\u0644\u062a\u0633\u0644\u064a\u0645 \u0627\u0644\u0631\u0642\u0645\u064a \u0639\u0628\u0631 \u0627\u0644\u0623\u0643\u0648\u0627\u062f \u0641\u0642\u0637 \u062d\u0627\u0644\u064a\u064b\u0627.",
        "Digital products cannot have color options": "\u0644\u0627 \u064a\u0645\u0643\u0646 \u0625\u0636\u0627\u0641\u0629 \u062e\u064a\u0627\u0631\u0627\u062a \u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0644\u0644\u0645\u0646\u062a\u062c\u0627\u062a \u0627\u0644\u0631\u0642\u0645\u064a\u0629.",
    };

    if (knownMessages[message]) {
        return knownMessages[message];
    }

    // These errors contain an environment-specific number (a size or limit),
    // so they are deliberately matched by their safe, stable prefix.
    if (message.startsWith("A digital product code cannot exceed")) {
        return "\u0643\u0648\u062f \u0627\u0644\u0645\u0646\u062a\u062c \u0627\u0644\u0631\u0642\u0645\u064a \u0623\u0637\u0648\u0644 \u0645\u0646 \u0627\u0644\u062d\u062f \u0627\u0644\u0645\u0633\u0645\u0648\u062d \u0628\u0647.";
    }

    if (
        message.startsWith("A digital product can contain at most") ||
        message.startsWith("You can add at most")
    ) {
        return "\u062a\u062c\u0627\u0648\u0632\u062a \u0627\u0644\u062d\u062f \u0627\u0644\u0645\u0633\u0645\u0648\u062d \u0644\u0639\u062f\u062f \u0627\u0644\u0623\u0643\u0648\u0627\u062f \u0627\u0644\u0631\u0642\u0645\u064a\u0629.";
    }

    if (message.startsWith("Product price must be")) {
        return "\u0623\u062f\u062e\u0644 \u0633\u0639\u0631\u064b\u0627 \u0635\u062d\u064a\u062d\u064b\u0627 \u0628\u0645\u0627 \u0644\u0627 \u064a\u0632\u064a\u062f \u0639\u0646 \u0645\u0646\u0632\u0644\u062a\u064a\u0646 \u0639\u0634\u0631\u064a\u062a\u064a\u0646.";
    }

    return "\u062a\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0637\u0644\u0628. \u064a\u0631\u062c\u0649 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.";
}

export class ApiError extends Error {
    readonly status: number;
    readonly responseBody?: unknown;

    constructor(
        status: number,
        message: string,
        responseBody?: unknown,
    ) {
        super(localizeApiErrorMessage(message));
        this.name = "ApiError";
        this.status = status;
        this.responseBody = responseBody;
    }
}

function feedbackForApiError(status: number, message: string): void {
    if (typeof window === "undefined") return;
    // Individual screens own 4xx validation/empty states. In particular, a
    // 404 can mean an optional integration or document has not been created.
    // A global toast here would turn a normal state into a false alarm.
    if (status > 0 && status < 500) return;
    const arabic = document.documentElement.lang === "ar";
    if (arabic) {
        const title = status === 0
            ? "\u062a\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u062e\u062f\u0645\u0629"
            : status >= 500
                ? "\u0627\u0644\u062e\u062f\u0645\u0629 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d\u0629 \u0645\u0624\u0642\u062a\u064b\u0627"
                : "\u062a\u0639\u0630\u0651\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0637\u0644\u0628";
        window.dispatchEvent(new CustomEvent("platform:feedback", {
            detail: { kind: "error", title, message },
        }));
        return;
    }
    const title = status === 0
        ? (arabic ? "تعذر الاتصال بالخدمة" : "Could not reach the service")
        : status >= 500
            ? (arabic ? "الخدمة غير متاحة مؤقتاً" : "Service temporarily unavailable")
            : (arabic ? "تعذر إكمال الطلب" : "Could not complete request");
    window.dispatchEvent(new CustomEvent("platform:feedback", {
        detail: { kind: "error", title, message },
    }));
}

const apiBaseUrl = (
    import.meta.env.VITE_API_BASE_URL as
        | string
        | undefined
)?.replace(/\/+$/, "");

if (!apiBaseUrl) {
    throw new Error(
        "Missing VITE_API_BASE_URL environment variable",
    );
}

interface ErrorResponse {
    message?: string;
    detail?: string;
    error?: string;
    title?: string;
    errors?: Array<{
        message?: string;
        long_message?: string;
    }>;
}

function extractErrorMessage(
    responseBody: string,
    status: number,
): {
    message: string;
    parsedBody?: unknown;
} {
    if (!responseBody) {
        return {
            message: `Request failed with status ${status}`,
        };
    }

    try {
        const parsed = JSON.parse(
            responseBody,
        ) as ErrorResponse;

        if (status >= 500) {
            return {
                message: "The service is temporarily unavailable. Please try again shortly.",
                parsedBody: parsed,
            };
        }

        const firstNestedError =
            parsed.errors?.[0];

        const message =
            parsed.message ??
            parsed.detail ??
            firstNestedError?.long_message ??
            firstNestedError?.message ??
            parsed.error ??
            parsed.title ??
            `Request failed with status ${status}`;

        return {
            message,
            parsedBody: parsed,
        };
    } catch {
        return {
            message: status >= 500
                ? "The service is temporarily unavailable. Please try again shortly."
                : responseBody,
        };
    }
}

async function parseResponse<T>(
    response: Response,
): Promise<T> {
    const responseBody =
        await response.text();

    if (!response.ok) {
        const extracted =
            extractErrorMessage(
                responseBody,
                response.status,
            );

        const error = new ApiError(
            response.status,
            extracted.message,
            extracted.parsedBody,
        );
        feedbackForApiError(error.status, error.message);
        throw error;
    }

    if (
        response.status === 204 ||
        !responseBody
    ) {
        return undefined as T;
    }

    try {
        return JSON.parse(
            responseBody,
        ) as T;
    } catch {
        throw new ApiError(
            response.status,
            "The backend returned an invalid JSON response",
            responseBody,
        );
    }
}

function buildUrl(path: string): string {
    const normalizedPath =
        path.startsWith("/")
            ? path
            : `/${path}`;

    return `${apiBaseUrl}${normalizedPath}`;
}

export async function requestWithToken<T>(
    token: string,
    path: string,
    options: RequestInit = {},
): Promise<T> {
    const headers = new Headers(
        options.headers,
    );

    headers.set(
        "Authorization",
        `Bearer ${token}`,
    );
    headers.set("Accept", "application/json");

    if (
        options.body &&
        !(options.body instanceof FormData) &&
        !headers.has("Content-Type")
    ) {
        headers.set(
            "Content-Type",
            "application/json",
        );
    }

    let response: Response;

    try {
        response = await fetch(
            buildUrl(path),
            {
                ...options,
                headers,
            },
        );
    } catch (exception) {
        const error = new ApiError(
            0,
            "Could not connect to the backend server",
            exception,
        );
        feedbackForApiError(error.status, error.message);
        throw error;
    }

    return parseResponse<T>(response);
}

export async function authenticatedRequest<T>(
    getToken: GetTokenFunction,
    path: string,
    options: RequestInit = {},
): Promise<T> {
    const token = await getToken();

    if (!token) {
        throw new ApiError(
            401,
            "Clerk did not return an authentication token",
        );
    }

    return requestWithToken<T>(
        token,
        path,
        options,
    );
}

export async function publicRequest<T>(
    path: string,
    options: RequestInit = {},
): Promise<T> {
    const headers = new Headers(
        options.headers,
    );

    headers.set("Accept", "application/json");

    if (
        options.body &&
        !(options.body instanceof FormData) &&
        !headers.has("Content-Type")
    ) {
        headers.set(
            "Content-Type",
            "application/json",
        );
    }

    let response: Response;

    try {
        response = await fetch(
            buildUrl(path),
            {
                ...options,
                headers,
            },
        );
    } catch (exception) {
        const error = new ApiError(
            0,
            "Could not connect to the backend server",
            exception,
        );
        feedbackForApiError(error.status, error.message);
        throw error;
    }

    return parseResponse<T>(response);
}


export async function authenticatedBlobRequest(
    getToken: GetTokenFunction,
    path: string,
): Promise<Blob> {
    const token = await getToken();

    if (!token) {
        throw new ApiError(
            401,
            "Clerk did not return an authentication token",
        );
    }

    let response: Response;

    try {
        response = await fetch(buildUrl(path), {
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "image/jpeg, image/png",
            },
        });
    } catch (exception) {
        throw new ApiError(
            0,
            "Could not connect to the backend server",
            exception,
        );
    }

    if (!response.ok) {
        const responseBody = await response.text();
        const extracted = extractErrorMessage(
            responseBody,
            response.status,
        );
        throw new ApiError(
            response.status,
            extracted.message,
            extracted.parsedBody,
        );
    }

    return response.blob();
}
