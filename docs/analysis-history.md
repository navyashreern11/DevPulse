# DevPulse analysis history

The impact endpoint saves a history record after dependency analysis and risk
scoring both succeed. MongoDB connections explicitly select the `devpulse`
database. The history API only reads these records; it has no update or delete
endpoint.

## Stored fields

Each `analysisHistory` document stores:

- `changedFiles`: normalized paths supplied for analysis.
- `graph`: project file nodes and resolved dependency edges.
- `impactedFiles`: directly and indirectly affected paths, impact chains, and
  explanations.
- `unresolvedImports`: relative imports that could not be resolved.
- `riskAssessment`: score, level, range, factor contributions, and explanation.
- `testingChecklist`: suggested checks and the related paths/imports.
- `createdAt` and `updatedAt`: timestamps managed by Mongoose.

Submitted source file contents are used only while processing
`POST /api/analyze/impact`. The persistence code explicitly selects result
fields, and the strict Mongoose schema does not define a source-content field.

## Endpoints

`POST /api/analyze/impact` continues to return the existing dependency graph,
impact, risk, and checklist fields. A history record is saved before the
successful response is sent; if saving fails, the request returns a server
error rather than claiming success.

`GET /api/analyses?page=1&limit=20` returns newest records first:

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

The default page is 1 and default page size is 20. Page and limit must be
positive integers; page sizes above 100 are limited to 100.

`GET /api/analyses/:id` returns the complete history document. Malformed
MongoDB ObjectIds return 400, valid IDs without a record return 404, and
database errors return a generic 500 response while the underlying error is
logged server-side.

The model and API tests stub Mongoose operations, so running the test suite
does not connect to or change any real MongoDB database.
