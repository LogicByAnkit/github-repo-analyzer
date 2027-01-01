import { writeFile } from "node:fs/promises";

import { fetchJson, ApiError } from "./api.js";

import type {
    GitHubUser,
    GitHubRepo,
    RepoAnalysis,
    RepoSummary,
    UserSummary
} from "./types.js";


// Build GitHub profile URL
function getUserUrl(username: string): string {
    return `https://api.github.com/users/${encodeURIComponent(username)}`;
}


// Fetch all public repository pages
async function fetchAllRepos(
    username: string
): Promise<GitHubRepo[]> {

    const allRepos: GitHubRepo[] = [];

    const baseUrl = `${getUserUrl(username)}/repos`;

    let page = 1;

    while (true) {
        const url = `${baseUrl}?per_page=100&page=${page}`;

        const repos = await fetchJson<GitHubRepo[]>(url);

        allRepos.push(...repos);

        if (repos.length < 100) {
            break;
        }

        page++;
    }

    return allRepos;
}


// Analyze repositories
function analyzeRepo(
    repos: GitHubRepo[]
): RepoAnalysis {

    const originalRepos = repos.filter(
        repo => !repo.fork
    );

    const originalRepoCount = originalRepos.length;

    const totalStars = originalRepos.reduce(
        (total, repo) => total + repo.stargazers_count,
        0
    );

    const languages = originalRepos.reduce<
        Record<string, number>
    >((counts, repo) => {

        const language = repo.language ?? "Unknown";

        counts[language] = (counts[language] ?? 0) + 1;

        return counts;

    }, {});

    const sortedLanguages = Object.fromEntries(
        Object.entries(languages).sort(
            (a, b) => b[1] - a[1]
        )
    );

    const repositories: RepoSummary[] = originalRepos
        .map(repo => ({
            name: repo.name,
            stars: repo.stargazers_count,
            language: repo.language ?? "Unknown"
        }))
        .sort((a, b) => b.stars - a.stars);

    return {
        originalRepoCount,
        totalStars,
        languages: sortedLanguages,
        repositories
    };
}


// Analyze one GitHub user
async function analyzeUser(
    username: string
): Promise<UserSummary> {

    const userUrl = getUserUrl(username);

    const [user, repos] = await Promise.all([
        fetchJson<GitHubUser>(userUrl),
        fetchAllRepos(username)
    ]);

    const analysis = analyzeRepo(repos);

    return {
        username: user.login,
        followers: user.followers,
        analysis
    };
}


// Main CLI application
async function main(): Promise<void> {

    const usernames = process.argv.slice(2);

    if (usernames.length === 0) {
        console.error(
            "Usage: node dist/index.js <username1> <username2>"
        );

        process.exitCode = 1;
        return;
    }

    console.log("Analyzing GitHub profiles...\n");

    // Analyze users concurrently
    const results = await Promise.allSettled(
        usernames.map(username => analyzeUser(username))
    );

    const summaries: UserSummary[] = [];

    results.forEach((result, index) => {

        if (result.status === "fulfilled") {

            summaries.push(result.value);

        } else {

            const username = usernames[index] ?? "Unknown";

            const reason = result.reason;

            console.error(
                `Failed to analyze ${username}:`,
                reason instanceof Error
                    ? reason.message
                    : String(reason)
            );

            process.exitCode = 1;
        }
    });

    // Display successful results
    summaries.forEach(summary => {

        console.log(`\nUsername: ${summary.username}`);

        console.log(`Followers: ${summary.followers}`);

        console.log(
            `Original Repositories: ${summary.analysis.originalRepoCount}`
        );

        console.log(
            `Total Stars: ${summary.analysis.totalStars}`
        );

        console.log(
            "Languages:",
            summary.analysis.languages
        );

        console.log(
            "Top Repositories:",
            summary.analysis.repositories.slice(0, 5)
        );
    });

    // Save all successful results
    await writeFile(
        "output.json",
        JSON.stringify(summaries, null, 2),
        "utf-8"
    );

    console.log("\nAnalysis saved to output.json");

    if (summaries.length === 0) {
        process.exitCode = 1;
    }
}


// Start application
main().catch((error: unknown) => {

    if (error instanceof ApiError) {

        console.error(
            `API Error ${error.status}: ${error.message}`
        );

    } else if (error instanceof Error) {

        console.error(
            `Unexpected error: ${error.message}`
        );

    } else {

        console.error("Unknown error:", error);
    }

    process.exitCode = 1;
});