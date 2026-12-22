import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    teamA: { type: String, required: true },
    teamB: { type: String, required: true },
    status: { type: String, enum: ['live', 'completed', 'upcoming'], default: 'live' },
    currentInnings: { type: Number, default: 1 },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    legalBalls: { type: Number, default: 0 },
    lastSeq: { type: Number, default: 0 },
    inningsSummaries: [
      {
        innings: Number,
        highlights: [String],
        summaryText: String,
      },
    ],
  },
  { timestamps: true }
);

export const Match = mongoose.model('Match', matchSchema);
