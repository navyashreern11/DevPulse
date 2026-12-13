# DevPulse – Intelligent Code Change Risk & Dependency Analyzer

## 1. Project Overview

DevPulse is a full-stack web application designed to help developers understand the potential impact of source-code changes.

When a developer modifies a JavaScript or TypeScript file, other files depending on it may also be affected. DevPulse analyzes these dependencies, identifies directly and indirectly impacted files, calculates an explainable risk score, and generates a testing checklist.

Analysis results are stored in MongoDB without storing the submitted source-code contents.

## 2. Problem Statement

In software development, changing one source file can affect multiple parts of an application.

Developers may not always know:
- Which files directly depend on the changed file.
- Which files are indirectly affected.
- How much testing may be required.
- Which areas should receive more attention before releasing changes.

DevPulse addresses this problem through dependency analysis and rule-based risk assessment.

## 3. Features

- **Dependency Detection:** Identifies relationships between JavaScript and TypeScript files.
- **Dependency Graph:** Displays relationships between source files.
- **Direct Impact Analysis:** Identifies files that directly depend on changed files.
- **Indirect Impact Analysis:** Identifies files affected through dependency chains.
- **Risk Assessment:** Calculates an explainable risk score from 0 to 100.
- **Risk Classification:** Categorizes results as Low, Medium, High, or Critical.
- **Testing Checklist:** Generates recommended testing activities based on the analysis.
- **Unresolved Import Detection:** Reports unresolved relative imports.
- **Analysis History:** Saves and retrieves previous analysis reports.
- **Pagination:** Supports browsing analysis history.

## 4. Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Node.js | Backend JavaScript runtime |
| Express.js | REST API development |
| MongoDB | Database |
| Mongoose | MongoDB object modeling |
| Vite | Frontend development and build tool |
| Babel Parser | JavaScript and TypeScript source parsing |
| Vitest | Frontend testing |
| Node.js Test Runner | Backend testing |
| CSS | Application styling |

## 5. Application Architecture

DevPulse follows a frontend-backend-database architecture.

### Frontend
The React application allows users to:
- Submit source files.
- Select changed files.
- View dependency graphs.
- View risk assessments.
- Access previous analysis reports.

### Backend
The Node.js and Express.js backend:
- Receives source files through REST APIs.
- Parses source-code dependencies.
- Resolves relative imports.
- Identifies direct and indirect impacts.
- Calculates risk scores.
- Generates testing recommendations.
- Saves analysis results.

### Database
MongoDB stores analysis reports and their associated results.

Submitted source-code contents are not stored in the analysis history.

### Application Workflow

1. User submits source files through the React interface.
2. React sends the analysis request to the Express API.
3. Babel Parser identifies imports and exports.
4. Dependency Resolver identifies file relationships.
5. Impact Analyzer identifies directly and indirectly affected files.
6. Risk Scoring Service calculates the risk score.
7. MongoDB stores the analysis result.
8. React displays the dependency graph, risk assessment, and testing checklist.

## 6. Risk Scoring Mechanism

DevPulse uses a rule-based scoring mechanism.

| Risk Factor | Scoring |
|---|---:|
| Direct impact | 20 points per file, maximum 40 |
| Indirect impact | 8 points per file, maximum 24 |
| Additional impact depth | 5 points per level, maximum 15 |
| Unresolved relative imports | 7 points per import, maximum 21 |

The total score is capped at 100.

### Risk Levels

| Score | Risk Level |
|---|---|
| 0–24 | Low |
| 25–49 | Medium |
| 50–74 | High |
| 75–100 | Critical |

The score estimates the potential impact of a change and helps prioritize testing. It does not predict actual software defects.

More details: `docs/risk-scoring.md`
## 7. Application Screenshots

### Dashboard
![DevPulse Dashboard](screenshots/01-dashboard.png)

### Analyze Change
![Analyze Impact](screenshots/02-analyze-impact.png)

### Dependency Graph
![Dependency Graph](screenshots/03-dependency-graph.png)

### Risk Assessment and Testing Checklist
![Risk Assessment](screenshots/04-risk-assessment.png)

### Analysis History
![Analysis History](screenshots/05-analysis-history.png)

## 8. Project Structure

```text
DevPulse/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── app.js
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   └── testing/
│   └── vite.config.js
│
├── docs/
│   ├── analysis-history.md
│   └── risk-scoring.md
│
├── .gitignore
├── package.json
└── README.md
```

## 9. Prerequisites

- Node.js 18 or later
- npm
- MongoDB running locally
- Visual Studio Code (recommended)

## 10. Installation and Setup

Clone the repository:

```bash
git clone https://github.com/navyashreern11/DevPulse.git
```

Navigate into the project:

```bash
cd DevPulse
```

Install backend dependencies:

```bash
npm install
```

Install frontend dependencies:

```bash
npm --prefix frontend install
```

Configure the backend environment.

Copy `backend/.env.example` to `backend/.env` and configure:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/devpulse
```

Ensure MongoDB is running before starting the backend.

## 11. Running the Application

### Start the Backend

Open the first terminal:

```bash
npm run dev
```

The backend runs on:

`http://localhost:5000`

### Start the Frontend

Open a second terminal:

```bash
npm --prefix frontend run dev
```

Open the Vite URL:

`http://localhost:5173`

For Windows PowerShell, use `npm.cmd` instead of `npm` if PowerShell blocks npm scripts.

## 12. Testing and Verification

Run backend tests:

```bash
npm test
```

Run frontend tests:

```bash
npm --prefix frontend test -- --run
```

Build the frontend:

```bash
npm --prefix frontend run build
```

The application was also manually verified through the browser.

The verification included:
- Submitting JavaScript and TypeScript source files.
- Checking dependency relationships.
- Verifying direct and indirect impacts.
- Checking risk score calculations.
- Saving analysis reports to MongoDB.
- Viewing analysis history and individual reports.

## 13. CodeZero AI Development Experience

The CodeZero VS Code extension was used during development to assist with implementation, debugging, testing, and code organization.

### Activity 1: Backend Setup and API Configuration

- **Task:** Establish the Node.js and Express.js backend.
- **CodeZero assistance:** Helped create the backend structure, Express middleware, database configuration, and error-handling components.
- **Independent verification:** Started the backend, checked the health endpoint, verified MongoDB connectivity, and tested an unknown API route.
- **Outcome:** Established a working backend foundation.

### Activity 2: Dependency Analysis

- **Task:** Implement dependency parsing and impact identification.
- **CodeZero assistance:** Helped develop the dependency parser, resolver, impact analyzer, and analysis API.
- **Independent verification:** Submitted sample source files and checked the dependency graph, direct impacts, indirect impacts, and impact paths.
- **Outcome:** Successfully identified potentially affected files.

### Activity 3: Risk Scoring

- **Task:** Implement explainable risk scoring.
- **CodeZero assistance:** Helped develop the risk-scoring service, scoring factors, risk classifications, and testing checklist.
- **Independent verification:** Checked a sample calculation of 20 direct-impact points, 8 indirect-impact points, and 5 additional-depth points.
- **Outcome:** Verified a risk score of 33/100 (Medium) for the sample analysis.

### Activity 4: MongoDB Integration

- **Task:** Implement analysis history and report retrieval.
- **CodeZero assistance:** Helped create the Mongoose model and APIs for saving, listing, and retrieving analysis reports.
- **Independent verification:** Checked saved reports in MongoDB Compass and verified history and report details in the application.
- **Outcome:** Successfully stored and retrieved analysis history without persisting submitted source contents.

### Activity 5: React Frontend and Integration

- **Task:** Develop the React interface and connect it with the backend.
- **CodeZero assistance:** Helped develop the dashboard, analysis form, dependency graph, history pages, reusable components, and API integration.
- **Independent verification:** Ran both applications locally, submitted sample files through the browser, checked analysis results, and verified saved reports.
- **Outcome:** Successfully verified the end-to-end application workflow.

## 14. Known Limitations

- Currently supports JavaScript and TypeScript source files.
- Analyzes static ES module imports and re-exports.
- Does not currently support CommonJS `require()` or dynamic imports.
- Does not automatically scan an entire Git repository.
- Does not analyze Git commit history.
- Risk scoring is rule-based and is not an AI/ML defect prediction model.
- Results indicate potential impact and testing priorities, not guaranteed defects.

## 15. Future Enhancements

- GitHub repository integration.
- Support for additional dependency patterns.
- More advanced dependency visualization.
- Historical risk trend analysis.
- Additional programming language support.

## 16. Author

**Navyashree R N**

MCA Student

Dayananda Sagar University, Bengaluru

## 17. GitHub Repository

https://github.com/navyashreern11/DevPulse