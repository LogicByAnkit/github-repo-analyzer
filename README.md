# GitHub Repo Analyzer CLI

A TypeScript CLI application that analyzes GitHub profiles
and repositories using the GitHub REST API.

## Features
- Analyze multiple GitHub users
- Concurrent API requests
- Repository pagination
- Language frequency analysis
- Total stars calculation
- Repository ranking
- JSON file output

## Tech Stack
- Node.js
- TypeScript
- GitHub REST API

## Installation

npm install

## Build

npx tsc

## Usage

node dist/index.js octocat torvalds

## Output

Results are saved to output.json.