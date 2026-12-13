const mongoose = require('mongoose');

const { Schema } = mongoose;

const graphNodeSchema = new Schema(
  {
    path: { type: String, required: true },
  },
  { _id: false },
);

const graphEdgeSchema = new Schema(
  {
    from: { type: String, required: true },
    to: { type: String, required: true },
    specifier: { type: String, required: true },
    kind: { type: String, enum: ['import', 're-export'], required: true },
    line: { type: Number, required: true },
  },
  { _id: false },
);

const graphSchema = new Schema(
  {
    nodes: { type: [graphNodeSchema], required: true },
    edges: { type: [graphEdgeSchema], required: true },
  },
  { _id: false },
);

const impactReasonSchema = new Schema(
  {
    changedFile: { type: String, required: true },
    impactPath: { type: [String], required: true },
    reason: { type: String, required: true },
  },
  { _id: false },
);

const impactedFileSchema = new Schema(
  {
    path: { type: String, required: true },
    impact: { type: String, enum: ['direct', 'indirect'], required: true },
    impactPath: { type: [String], required: true },
    reason: { type: String, required: true },
    affectedBy: { type: [String], required: true },
    reasons: { type: [impactReasonSchema], required: true },
  },
  { _id: false },
);

const unresolvedImportSchema = new Schema(
  {
    from: { type: String, required: true },
    specifier: { type: String, required: true },
    kind: { type: String, enum: ['import', 're-export'], required: true },
    line: { type: Number, required: true },
  },
  { _id: false },
);

const riskFactorSchema = new Schema(
  {
    name: { type: String, required: true },
    count: Number,
    pointsPerFile: Number,
    pointsPerImport: Number,
    maximumDepth: Number,
    pointsPerAdditionalLevel: Number,
    cap: { type: Number, required: true },
    score: { type: Number, required: true },
    explanation: { type: String, required: true },
  },
  { _id: false },
);

const riskAssessmentSchema = new Schema(
  {
    score: { type: Number, required: true, min: 0, max: 100 },
    level: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      required: true,
    },
    range: { type: String, required: true },
    explanation: { type: String, required: true },
    factors: { type: [riskFactorSchema], required: true },
  },
  { _id: false },
);

const checklistItemSchema = new Schema(
  {
    title: { type: String, required: true },
    files: { type: [String], default: [] },
    imports: {
      type: [
        new Schema(
          {
            from: { type: String, required: true },
            specifier: { type: String, required: true },
            line: Number,
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { _id: false },
);

const analysisHistorySchema = new Schema(
  {
    changedFiles: { type: [String], required: true },
    graph: { type: graphSchema, required: true },
    impactedFiles: { type: [impactedFileSchema], required: true },
    unresolvedImports: { type: [unresolvedImportSchema], required: true },
    riskAssessment: { type: riskAssessmentSchema, required: true },
    testingChecklist: { type: [checklistItemSchema], required: true },
  },
  {
    collection: 'analysisHistory',
    strict: true,
    timestamps: true,
  },
);

analysisHistorySchema.index({ createdAt: -1 });

module.exports =
  mongoose.models.AnalysisHistory ||
  mongoose.model('AnalysisHistory', analysisHistorySchema);
