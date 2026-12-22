import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, index: true },
    seq: { type: Number, required: true },
    innings: { type: Number, required: true, default: 1 },
    over: { type: Number, required: true },
    ballInOver: { type: Number, required: true },
    runs: { type: Number, required: true, default: 0 },
    extras: { type: Number, required: true, default: 0 },
    extraType: { type: String, enum: ['none', 'wide', 'noball', 'bye', 'legbye'], default: 'none' },
    isLegal: { type: Boolean, required: true, default: true },
    isWicket: { type: Boolean, required: true, default: false },
    wicketType: { type: String, default: '' },
    batsman: { type: String, required: true },
    nonStriker: { type: String, default: '' },
    bowler: { type: String, required: true },
    commentary: { type: String, default: '' },
    totalRuns: { type: Number, required: true, default: 0 },
    totalWickets: { type: Number, required: true, default: 0 },
    oversText: { type: String, required: true, default: '0.0' },
    runRate: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export const Ball = mongoose.model('Ball', ballSchema);
