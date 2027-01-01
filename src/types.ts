export interface GitHubUser {
    login: string;
    followers: number;
}

export interface GitHubRepo {
    name: string;
    stargazers_count: number;
    fork: boolean;
    language: string | null;
}

export interface RepoSummary {
    name: string;
    stars: number;
    language: string;
}

export interface RepoAnalysis {
    originalRepoCount: number;
    totalStars: number;
    languages: Record<string, number>;
    repositories: RepoSummary[];
}

export interface UserSummary {
    username: string;
    followers: number;
    analysis: RepoAnalysis;
}