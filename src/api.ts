export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number
    ) {
        super(message);
        this.name = "ApiError";
    }
}

export async function fetchJson<T>(
    url: string
): Promise<T> {

    const response = await fetch(url, {
        headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "github-repo-analyzer"
        }
    });

    if (!response.ok) {
        const body = await response.text();

        throw new ApiError(
            `HTTP ${response.status}: ${body}`,
            response.status
        );
    }

    return (await response.json()) as T;
}